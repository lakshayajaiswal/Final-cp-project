# GramKalyan — System Architecture & Technical Design

**Project:** GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ)
**Version:** 2.2.1 (Phase 0 specification revision)
**Status:** Specification only — implementation, security tests, source verification, and operational choices remain pending
**Frontend Framework:** Zero-Build Vanilla HTML5, CSS3, Vanilla ES Modules
**Backend & Database:** Supabase (PostgreSQL 15+, PostgREST, Edge Functions, Auth)
**Edge Network:** Cloudflare Pages (provider-routed global CDN; actual routing/performance must be measured)
**AI Integration:** Google Gemini 3.8 Flash (`gemini-3.8-flash`), server-proxied; verify availability and terms again before deployment

---

## 1. Architectural Philosophy & Dual-Mode Privacy Contract

GramKalyan is built to balance the accessibility and privacy needs of rural Karnataka with modern cloud conveniences:
1. **Zero-Build Vanilla Frontend:** No npm build pipelines, no Webpack/Vite/Rollup bundling, no framework churn. Pure browser-native HTML5, CSS custom properties, and modular ES JavaScript. This is intended to keep the app suitable for low-end smartphones; the initial payload budget is < 105 KB and performance must be measured on target devices before claiming it is met.
2. **Local-First, Cloud-Optional Model:**
   - **Anonymous Guest Mode (Default):** Scheme browsing, local eligibility calculations, checklists, and cached directory lookup run on-device. Language and locally saved state remain in browser storage. If a citizen chooses Gemini chat, the entered query and language are sent to GramKalyan’s backend; the relevant published scheme snippets are then sent to Google for grounding. The UI must warn users not to include personal or sensitive details. Network providers may process connection metadata.
   - **Cloud Profile Mode (Voluntary Opt-In):** For citizens seeking cross-device sync and reminders. Backed by Supabase Auth with data minimization as a design target; do not claim legal compliance until current legal/privacy review and operational controls are completed. Cloud records include preferences, bookmarks, checklist states, notification records, push subscriptions, and limited security/delivery metadata.
3. **Decoupled Static-Data Resilience:** The client loads from a static pre-compiled JSON bundle (`/data/schemes.json`) hosted on Cloudflare Pages. Even if the Supabase database experiences a network timeout or inactivity pause, the public catalog remains fully readable.
4. **Backend-Proxied Gemini AI Engine:** The Gemini API is accessible exclusively through a rate-limited Supabase Edge Function (`chat-gemini`) configured with a server-side model ID (`gemini-3.8-flash` at the time of this revision). The frontend never holds the API key. The function sends only the user’s explicit query, interface language, and the minimum relevant published scheme excerpts required for grounding. The model is advisory and must not determine eligibility independently.
5. **Four-Eyes Publication (required but not yet implemented/tested):** Publication must use server-side RPC functions, derive reviewer identity from the authenticated session, block reviewer-ID spoofing/self-approval, and revoke approval after any relevant content edit. No status label alone is proof that these controls are active.
6. **Protected Ingestion & Persistent Rate Limiting:** Anonymous user feedback cannot bypass rate limiters because direct REST table insertion is revoked from `anon` and `authenticated`; submissions are brokered exclusively by the `submit-feedback` Edge Function backed by a persistent PostgreSQL rate-limit bucket.

---

## 2. End-to-End System Topology

```mermaid
graph TD
    subgraph ClientLayer ["Client Layer (Rural Browser / Device)"]
        Browser["Citizen Browser (Mobile / Desktop)"]
        SW["Service Worker (sw.js - Cache Storage)"]
        LS["localStorage (Guest State & Language)"]
        WebSpeech["Web Speech API (kn-IN & en-IN)"]
        Browser --> SW
        Browser --> LS
        Browser --> WebSpeech
    end

    subgraph EdgeCDN ["Edge CDN & Static Hosting (Cloudflare Pages)"]
        CFEdge["Cloudflare Edge CDN (provider-routed; no city-specific guarantee)"]
        AppShell["Static App Shell (HTML, CSS, JS, SVGs)"]
        StaticCatalog["Static Scheme Catalog (/data/schemes.json)"]
        CFEdge --> AppShell
        CFEdge --> StaticCatalog
    end

    subgraph EdgeFunctions ["Supabase Edge Functions (Deno / TS)"]
        ChatFn["chat-gemini (Grounded AI Proxy + Persistent Rate Limiter)"]
        FeedbackFn["submit-feedback (Sanitization + Persistent Rate Limiter)"]
        MonitorFn["monitor-official-sources (Scheduled Scraper + SSRF Guard)"]
        ReminderFn["process-reminders (Daily Scheduled Notification Engine)"]
        DeleteFn["delete-user-account (DPDP Right to Erasure)"]
    end

    subgraph BaaSLayer ["Backend Storage & Auth (Supabase)"]
        SupaAuth["Supabase Auth (Citizen & Admin Accounts)"]
        Postgres[("PostgreSQL 15 (RLS Enforced + Triggers)")]
        RateLimitTable[("rate_limit_entries Table")]
        GeminiAPI["Google Gemini 3.8 Flash API (`gemini-3.8-flash`) (Vault Secret)"]
      
        ChatFn --> Postgres
        ChatFn --> RateLimitTable
        ChatFn --> GeminiAPI
        FeedbackFn --> Postgres
        FeedbackFn --> RateLimitTable
        MonitorFn --> Postgres
        ReminderFn --> Postgres
        DeleteFn --> SupaAuth
        SupaAuth --> Postgres
    end

    subgraph GovtPortals ["External Official Infrastructure"]
        StatePortals["Official Karnataka Portals (*.gov.in / *.nic.in)"]
    end

    Browser -- "1. Fast Static Load (<105 KB)" --> CFEdge
    Browser -- "2. Authenticated Sync (Saved Schemes, Checklists)" --> SupaAuth
    Browser -- "3. Protected Feedback Submission" --> FeedbackFn
    Browser -- "4. Grounded Chat Query" --> ChatFn
    MonitorFn -- "5. Periodic Change Monitoring (SSRF Guarded)" --> StatePortals
    Browser -. "6. Interstitial Security Modal Deeplink" .-> StatePortals
```

---

## 3. Backend Database Schema (PostgreSQL 15+ & Supabase)

### 3.1 Schema Definition & Data Models

```sql
-- Enable Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Departments Table
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name_en TEXT NOT NULL,
    name_kn TEXT NOT NULL,
    portal_url TEXT,
    helpline TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Schemes Table (Hardened with Four-Eyes Publication Controls)
CREATE TABLE schemes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(100) UNIQUE NOT NULL,
    version VARCHAR(20) NOT NULL DEFAULT '1.0.0',
    department_id UUID NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    sponsoring_government VARCHAR(30) NOT NULL CHECK (sponsoring_government IN ('karnataka_state', 'central_government', 'centrally_sponsored')),
    title_en TEXT NOT NULL,
    title_kn TEXT NOT NULL,
    summary_en TEXT NOT NULL,
    summary_kn TEXT NOT NULL,
    benefits_en TEXT NOT NULL,
    benefits_kn TEXT NOT NULL,
    benefit_verification_status VARCHAR(20) NOT NULL DEFAULT 'unverified' CHECK (benefit_verification_status IN ('unverified', 'verified')),
    benefit_type VARCHAR(40) NOT NULL CHECK (benefit_type IN ('direct_cash_transfer', 'subsidy', 'in_kind', 'pension', 'insurance', 'service')),
    benefit_amount_inr NUMERIC(10, 2),
    frequency VARCHAR(20) DEFAULT 'one_time' CHECK (frequency IN ('one_time', 'monthly', 'quarterly', 'annual', 'as_needed')),
    official_portal_url TEXT, -- nullable while draft; publication requires a verified route/source
    statutory_fee_inr NUMERIC(6, 2), -- NULL means not yet verified; never assume free
    statutory_fee_status VARCHAR(20) NOT NULL DEFAULT 'unknown' CHECK (statutory_fee_status IN ('verified', 'unknown', 'not_applicable')),
    statutory_fee_notes_en TEXT,
    statutory_fee_notes_kn TEXT,
    processing_sla_days INTEGER,
    application_mode VARCHAR(30) NOT NULL DEFAULT 'unknown' CHECK (application_mode IN ('online_portal', 'grama_one_csc', 'bapuji_seva_kendra', 'department_office', 'hybrid', 'unknown')),
    application_steps_en TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    application_steps_kn TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    escalation_helpline TEXT,
    content_revision INTEGER NOT NULL DEFAULT 1 CHECK (content_revision > 0),
    approved_revision INTEGER,
    approved_at TIMESTAMPTZ,
    status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'published', 'archived')),
    verification_date DATE,
    created_by_officer_id UUID NOT NULL REFERENCES auth.users(id),
    approved_by_reviewer_id UUID REFERENCES auth.users(id),
    gazette_notification_no TEXT,
    order_date DATE,
    source_citation_url TEXT,
    next_review_due DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Scheme Criteria (Eligibility Rules Engine)
CREATE TABLE scheme_criteria (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_id UUID NOT NULL REFERENCES schemes(id) ON DELETE CASCADE,
    verification_status VARCHAR(20) NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'verified')),
    min_age INTEGER CHECK (min_age >= 0),
    max_age INTEGER CHECK (max_age <= 120),
    gender_allowed VARCHAR(20) NOT NULL DEFAULT 'unknown' CHECK (gender_allowed IN ('all', 'female_only', 'male_only', 'transgender_inclusive', 'unknown')),
    caste_categories TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    max_annual_income_inr NUMERIC(10, 2),
    family_ration_card_types TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    land_holding_type VARCHAR(30) NOT NULL DEFAULT 'unknown' CHECK (land_holding_type IN ('any', 'landless_only', 'dry_land_only', 'wet_land_only', 'unknown')),
    max_land_acres NUMERIC(5, 2),
    disability_required BOOLEAN,
    disability_min_percentage INTEGER CHECK (disability_min_percentage BETWEEN 0 AND 100),
    requires_rural_resident BOOLEAN,
    special_criteria_en TEXT[],
    special_criteria_kn TEXT[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (scheme_id) -- one JSON eligibility object maps to one criteria row
);

-- 4. Scheme Documents (Checklist Items)
CREATE TABLE scheme_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_id UUID NOT NULL REFERENCES schemes(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    name_en TEXT NOT NULL,
    name_kn TEXT NOT NULL,
    issuing_authority_en TEXT NOT NULL,
    issuing_authority_kn TEXT NOT NULL,
    is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
    verification_status VARCHAR(20) NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'verified')),
    acceptable_alternatives_en TEXT,
    acceptable_alternatives_kn TEXT,
    display_order INTEGER DEFAULT 1
);

-- 5. Seva Centers Directory
CREATE TABLE seva_centers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    center_type VARCHAR(40) NOT NULL CHECK (center_type IN ('grama_one', 'seva_sindhu', 'bapuji_seva_kendra', 'karnataka_one', 'csc')),
    district VARCHAR(60) NOT NULL,
    taluk VARCHAR(60) NOT NULL,
    panchayat VARCHAR(80),
    center_name TEXT NOT NULL,
    address_en TEXT NOT NULL,
    address_kn TEXT NOT NULL,
    phone VARCHAR(20),
    latitude NUMERIC(9, 6),
    longitude NUMERIC(9, 6),
    working_hours TEXT DEFAULT '9:00 AM - 6:00 PM',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. User Profiles (Voluntary Citizen Cloud Accounts - DPDP Act Compliant)
CREATE TABLE user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    preferred_language VARCHAR(5) DEFAULT 'kn' CHECK (preferred_language IN ('kn', 'en')),
    notify_email_deadlines BOOLEAN NOT NULL DEFAULT FALSE,
    notify_email_renewals BOOLEAN NOT NULL DEFAULT FALSE,
    notify_push_deadlines BOOLEAN NOT NULL DEFAULT FALSE,
    notify_push_renewals BOOLEAN NOT NULL DEFAULT FALSE,
    notify_in_site BOOLEAN NOT NULL DEFAULT TRUE,
    timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    email_opted_in_at TIMESTAMPTZ,
    push_opted_in_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. User Saved Schemes (Cross-Device Bookmarks)
CREATE TABLE saved_schemes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    scheme_id UUID NOT NULL REFERENCES schemes(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(user_id, scheme_id)
);

-- 8. User Checklists (Cross-Device Document State)
CREATE TABLE user_checklists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    scheme_id UUID NOT NULL REFERENCES schemes(id) ON DELETE CASCADE,
    document_code VARCHAR(50) NOT NULL,
    is_checked BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(user_id, scheme_id, document_code)
);

-- 9. User Reminders (Multi-Channel Notifications)
CREATE TABLE user_reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    scheme_id UUID NOT NULL REFERENCES schemes(id) ON DELETE CASCADE,
    reminder_title TEXT NOT NULL,
    reminder_type VARCHAR(30) NOT NULL CHECK (reminder_type IN ('deadline', 'annual_renewal', 'scheme_update')),
    target_date DATE NOT NULL,
    is_sent BOOLEAN NOT NULL DEFAULT FALSE,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_by_scheduler_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Per-channel delivery attempts (deduplication, retry, and observability)
CREATE TABLE notification_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reminder_id UUID NOT NULL REFERENCES user_reminders(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    channel VARCHAR(20) NOT NULL CHECK (channel IN ('in_site', 'email', 'push')),
    scheduled_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'sent', 'retry', 'failed', 'cancelled')),
    attempt_count INTEGER NOT NULL DEFAULT 0,
    provider_message_id TEXT,
    last_error_code TEXT,
    sent_at TIMESTAMPTZ,
    idempotency_key TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Web Push Subscriptions
CREATE TABLE push_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL UNIQUE,
    p256dh TEXT NOT NULL,
    auth_key TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. Monitored Official Sources (Automated Crawler Targets)
CREATE TABLE monitored_sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_id UUID REFERENCES schemes(id) ON DELETE CASCADE,
    department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
    source_name TEXT NOT NULL,
    monitoring_url TEXT NOT NULL,
    check_interval_hours INTEGER NOT NULL DEFAULT 24 CHECK (check_interval_hours >= 1),
    monitored_selector TEXT,
    last_checked_at TIMESTAMPTZ,
    last_hash TEXT CHECK (last_hash IS NULL OR last_hash ~ '^[0-9a-f]{64}$'), -- SHA-256 hex
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. Source Change Alerts (Admin Review Queue)
CREATE TABLE source_change_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    monitored_source_id UUID NOT NULL REFERENCES monitored_sources(id) ON DELETE CASCADE,
    scheme_id UUID REFERENCES schemes(id) ON DELETE SET NULL,
    change_type VARCHAR(40) NOT NULL CHECK (change_type IN ('content_modified', 'broken_url', 'new_circular_detected')),
    detected_diff TEXT,
    review_status VARCHAR(20) DEFAULT 'pending' CHECK (review_status IN ('pending', 'approved', 'rejected')),
    reviewed_by UUID REFERENCES auth.users(id),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 14. Scheme Audit Log (Immutable Verification Trail)
CREATE TABLE scheme_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_id UUID NOT NULL, -- historical identifier intentionally retained if scheme is deleted
    action VARCHAR(30) NOT NULL CHECK (action IN ('created', 'updated', 'status_changed', 'reviewed', 'published', 'reverted_to_review')),
    performed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    actor_type VARCHAR(20) NOT NULL DEFAULT 'human' CHECK (actor_type IN ('human', 'system')),
    previous_state JSONB,
    new_state JSONB,
    change_summary TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 15. Persistent Server-Side Rate Limit Entries
CREATE TABLE rate_limit_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ip_hash TEXT NOT NULL,
    endpoint VARCHAR(50) NOT NULL,
    window_start TIMESTAMPTZ NOT NULL,
    request_count INTEGER NOT NULL DEFAULT 1,
    UNIQUE(ip_hash, endpoint, window_start)
);

-- 16. Anonymous Feedback Reports (Protected Ingestion Gateway)
CREATE TABLE feedback_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_type VARCHAR(40) NOT NULL CHECK (report_type IN ('outdated_info', 'broken_link', 'scheme_suggestion', 'general')),
    scheme_id UUID REFERENCES schemes(id) ON DELETE SET NULL,
    message TEXT NOT NULL,
    reporter_phone VARCHAR(20),
    ip_hash TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'discarded')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

### 3.2 User Signup Profile Creation Trigger

This is a design reference, not a migration to run without review. Supabase Auth may create an account before email confirmation; the app must respect the Auth confirmation state. The profile trigger creates a minimal row, defaults email and push delivery to **off**, and never copies sensitive eligibility answers.

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.user_profiles (
    id, email, preferred_language, notify_email_deadlines,
    notify_email_renewals, notify_push_deadlines,
    notify_push_renewals, notify_in_site, timezone
  ) VALUES (
    NEW.id, COALESCE(NEW.email, ''), 'kn', FALSE, FALSE, FALSE,
    FALSE, TRUE, 'Asia/Kolkata'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

Add and test an Auth email-change synchronization path, but keep `user_profiles.id` immutable to the user. Account deletion must first verify the authenticated caller from the JWT and require a confirmation step; the Edge Function may use the service-role secret only server-side to delete the actual caller, never a caller-supplied arbitrary user ID.

### 3.3 Hardened Four-Eyes Publication & Audit Contract

**Do not permit direct REST writes to scheme tables.** The broad policy `FOR ALL` for curators/reviewers is not acceptable: it lets a client attempt changes to publication status and approval fields. In the deployed design, scheme writes go through narrow `SECURITY DEFINER` database functions with a fixed `search_path`, explicit role checks, and server-derived actor identity. Only the publish function may set `status = 'published'`.

Required invariants:

1. On draft creation, set `created_by_officer_id := auth.uid()`; reject unauthenticated callers or roles not permitted to create drafts. Never accept creator identity from the request body.
2. Content edits (including rows in `scheme_criteria` and `scheme_documents`) increment `content_revision`. A change to any content of a published scheme demotes it to `in_review`, clears `approved_by_reviewer_id` / `approved_at` / `approved_revision`, and records an audit event. Child-table triggers must invalidate the parent scheme approval too.
3. Review is a separate action after content changes. `publish_scheme(scheme_id, expected_revision)` locks the row, requires `status = 'in_review'`, requires the expected revision to equal the current `content_revision`, verifies the authenticated caller has a trusted `app_metadata.role` of `reviewer` or `admin`, and rejects the original creator. It derives reviewer identity from `auth.uid()` and writes `approved_revision = content_revision`; the caller cannot pass a reviewer UUID.
4. Role claims must be written only by a trusted administrative process, never from user-editable `user_metadata`. A missing actor, unexpected role, or mismatched revision fails closed.
5. `scheme_audit_log` is append-only to application roles and stores actor (human or system), timestamp, action, and before/after state. Retain audit records when a scheme is deleted; do not cascade-delete the history.
6. Apply equivalent invalidation to all source-backed fields. Changes to department URLs, fee details, eligibility criteria, documents, or application steps must be treated as scheme content changes.

Illustrative shape of the only publication entry point (the implementation migration and companion edit functions are **not** created by this document):

```sql
CREATE OR REPLACE FUNCTION public.publish_scheme(
  p_scheme_id uuid,
  p_expected_revision integer
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  actor uuid := auth.uid();
  actor_role text := COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '');
  item public.schemes%ROWTYPE;
BEGIN
  IF actor IS NULL OR actor_role NOT IN ('reviewer', 'admin') THEN
    RAISE EXCEPTION 'Authenticated reviewer role required';
  END IF;
  SELECT * INTO item FROM public.schemes
    WHERE id = p_scheme_id FOR UPDATE;
  IF NOT FOUND OR item.status <> 'in_review' THEN
    RAISE EXCEPTION 'Scheme must be in review';
  END IF;
  IF item.created_by_officer_id = actor THEN
    RAISE EXCEPTION 'Creator cannot approve own scheme';
  END IF;
  IF item.content_revision <> p_expected_revision THEN
    RAISE EXCEPTION 'Scheme changed after review; reload and review again';
  END IF;
  IF item.benefit_verification_status <> 'verified'
     OR item.gazette_notification_no IS NULL
     OR item.order_date IS NULL
     OR item.source_citation_url IS NULL
     OR item.official_portal_url IS NULL
     OR item.statutory_fee_status NOT IN ('verified', 'not_applicable')
     OR (item.statutory_fee_status = 'verified' AND item.statutory_fee_inr IS NULL) THEN
    RAISE EXCEPTION 'Required benefit, governance, route, or fee verification is incomplete';
  END IF;
  IF NOT EXISTS (
      SELECT 1 FROM public.scheme_criteria c
      WHERE c.scheme_id = item.id AND c.verification_status = 'verified'
  ) OR EXISTS (
      SELECT 1 FROM public.scheme_criteria c
      WHERE c.scheme_id = item.id AND c.verification_status <> 'verified'
  ) THEN
    RAISE EXCEPTION 'Eligibility criteria are absent or unverified';
  END IF;
  IF NOT EXISTS (
      SELECT 1 FROM public.scheme_documents d
      WHERE d.scheme_id = item.id
  ) OR EXISTS (
      SELECT 1 FROM public.scheme_documents d
      WHERE d.scheme_id = item.id AND d.verification_status <> 'verified'
  ) THEN
    RAISE EXCEPTION 'Required documents are absent or unverified';
  END IF;
  -- The separate publication function writes no scheme content fields.
  UPDATE public.schemes SET status = 'published',
    approved_by_reviewer_id = actor,
    approved_revision = item.content_revision,
    approved_at = now(), verification_date = CURRENT_DATE,
    updated_at = now()
  WHERE id = p_scheme_id;
END;
$$;
REVOKE ALL ON FUNCTION public.publish_scheme(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.publish_scheme(uuid, integer) TO authenticated;
```

The trigger must reject publication unless `auth.uid()` is non-null, the role is valid, `approved_by_reviewer_id = auth.uid()`, creator and reviewer differ, and `approved_revision = content_revision`. Direct table writes remain revoked, so clients cannot set approval columns. Implement and test the content-invalidation and audit triggers before allowing any real publication.

### 3.4 Row-Level Security (RLS) & SQL Grants

RLS policies do not grant SQL privileges by themselves. This is a policy/design reference, **not a ready-to-run migration**. Review and execute it only after verifying every table/function in a disposable Supabase project. Table grants, RLS enablement, policies, RPC grants, and service-role behavior must be tested separately.

```sql
-- Ensure the API roles can resolve the application schema (confirm project defaults first).
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Remove implicit/direct table access first; add back only the privileges listed below.
REVOKE ALL ON TABLE
  departments, schemes, scheme_criteria, scheme_documents, seva_centers,
  user_profiles, saved_schemes, user_checklists, user_reminders,
  notification_deliveries, push_subscriptions, monitored_sources,
  source_change_alerts, scheme_audit_log, rate_limit_entries, feedback_reports
FROM PUBLIC, anon, authenticated;

-- RLS must be enabled on every table exposed through the Data API, including tables
-- that intentionally have no client policies/grants.
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheme_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheme_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE seva_centers ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitored_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE source_change_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheme_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limit_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback_reports ENABLE ROW LEVEL SECURITY;

-- Public catalog: SELECT permission AND row policies are both needed.
GRANT SELECT ON departments, seva_centers, schemes, scheme_criteria, scheme_documents TO anon, authenticated;
CREATE POLICY "Public read departments" ON departments
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read active service centres" ON seva_centers
  FOR SELECT TO anon, authenticated USING (is_active IS TRUE);
CREATE POLICY "Public read published schemes" ON schemes
  FOR SELECT TO anon, authenticated USING (status = 'published');
CREATE POLICY "Authorized staff read all schemes" ON schemes
  FOR SELECT TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') IN ('curator', 'reviewer', 'admin'));
CREATE POLICY "Public read criteria for published schemes" ON scheme_criteria
  FOR SELECT TO anon, authenticated USING (
    EXISTS (SELECT 1 FROM public.schemes s
            WHERE s.id = scheme_criteria.scheme_id AND s.status = 'published')
  );
CREATE POLICY "Authorized staff read all scheme criteria" ON scheme_criteria
  FOR SELECT TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') IN ('curator', 'reviewer', 'admin'));
CREATE POLICY "Public read documents for published schemes" ON scheme_documents
  FOR SELECT TO anon, authenticated USING (
    EXISTS (SELECT 1 FROM public.schemes s
            WHERE s.id = scheme_documents.scheme_id AND s.status = 'published')
  );
CREATE POLICY "Authorized staff read all scheme documents" ON scheme_documents
  FOR SELECT TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') IN ('curator', 'reviewer', 'admin'));

-- No direct client write to scheme rows or child content. Narrow, reviewed RPC functions only.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON TABLE schemes, scheme_criteria, scheme_documents
  FROM PUBLIC, anon, authenticated;

-- Citizen-private profile, bookmarks, checklist, reminder and push access.
GRANT SELECT ON user_profiles TO authenticated;
GRANT UPDATE (preferred_language, timezone) ON user_profiles TO authenticated;
GRANT SELECT, INSERT, DELETE ON saved_schemes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON user_checklists TO authenticated;
GRANT SELECT ON user_reminders, notification_deliveries TO authenticated;
GRANT UPDATE (is_read) ON user_reminders TO authenticated;
GRANT SELECT, DELETE ON push_subscriptions TO authenticated;

CREATE POLICY "Users read own profile" ON user_profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users update safe own preferences" ON user_profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Users manage own saved schemes" ON saved_schemes
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own checklist states" ON user_checklists
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users read own reminders" ON user_reminders
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users mark own reminders read" ON user_reminders
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users read own delivery status" ON notification_deliveries
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users read own push subscriptions" ON push_subscriptions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users delete own push subscriptions" ON push_subscriptions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Feedback: authenticated reviewer/admin may SELECT; public and normal users cannot write/read.
-- submit-feedback alone receives service-role capability for validated inserts.
REVOKE ALL ON TABLE feedback_reports FROM PUBLIC, anon, authenticated;
GRANT SELECT ON feedback_reports TO authenticated;
CREATE POLICY "Reviewers and admins read feedback" ON feedback_reports
  FOR SELECT TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') IN ('reviewer', 'admin'));

-- Review queues/audit history: read access is granted explicitly and constrained by RLS.
-- No direct client UPDATE to review decisions: implement a narrow RPC deriving actor from auth.uid().
GRANT SELECT ON source_change_alerts, scheme_audit_log TO authenticated;
CREATE POLICY "Reviewers read source change alerts" ON source_change_alerts
  FOR SELECT TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') IN ('reviewer', 'admin'));
CREATE POLICY "Reviewers read scheme audit log" ON scheme_audit_log
  FOR SELECT TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') IN ('reviewer', 'admin'));

-- Curators/reviewers may inspect source targets; all mutations go through a reviewed RPC.
GRANT SELECT ON monitored_sources TO authenticated;
CREATE POLICY "Authorized staff read monitored sources" ON monitored_sources
  FOR SELECT TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') IN ('curator', 'reviewer', 'admin'));

-- No client grants for rate_limit_entries. Inserts/updates/deletes for audit logs, sources,
-- rate limits, delivery attempts, feedback, reminders, and push subscriptions are performed
-- only by scoped trusted functions.
-- A separate resolve_source_change_alert RPC must derive reviewed_by := auth.uid(), verify role,
-- validate the decision, and append an audit record; do not grant clients table UPDATE.
```

**Feedback gateway:** `submit-feedback` is the only public submission path. It validates and bounds payload size, strips markup/control characters, rejects unexpected fields, and uses the service-role key from Supabase secrets (never client code). The Edge Function must not rely on RLS alone for rate limits; rate-limit updates use an atomic SQL upsert/transaction. Public callers receive no SQL `INSERT` permission. The service-role bypass is powerful and must remain limited to this function's narrowly validated insert path.

**Signup/profile consistency:** The signup trigger creates a minimal profile; email changes must sync safely, deletion must cascade through profile-owned records, and integration tests must cover unconfirmed and confirmed accounts. Keep a static catalog fallback if the backend pauses or is unavailable.

## 4. Edge Functions Architecture (Deno & TypeScript)

### 4.1 `chat-gemini` (Grounded AI Proxy)
- **Model:** `GEMINI_MODEL=gemini-3.8-flash` via the current Gemini API. Google lists this as a stable model as checked 2026-10-26: https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash. Keep the ID configurable and revalidate support, SDK parameters, prices, quotas and data terms immediately before deployment.
- **Persistent Rate Limiting:** Enforce configurable limits via atomic PostgreSQL upsert/transaction (initial engineering defaults: chat 20/hour and feedback 3/hour per HMAC of client IP). These are local abuse-control settings, not service quota guarantees; monitor and tune them. Trust only platform-provided client-IP metadata; never trust arbitrary `X-Forwarded-For`. Keep raw IPs out of application logs and expire buckets with scheduled cleanup.
- **Grounding Protocol:**
  1. Receives citizen query string.
  2. Queries PostgreSQL for verified published schemes.
  3. Builds strict XML-bounded context prompt.
  4. Returns grounded response with citations only where the database contains verified source references.
  5. Privacy Boundary: Google receives the user-entered query, interface language, and the minimum retrieved published scheme excerpts used for grounding. Do not send eligibility form answers, saved checklists, account IDs, or tokens. Warn users not to type personal details; inspect/redact likely sensitive patterns before forwarding. Do not log raw prompts. Supabase and network infrastructure still process connection metadata.

### 4.2 `submit-feedback` (Protected Ingestion Gateway)
- **Persistent Rate Limiting:** Enforces a configurable abuse limit (initial default 3 submissions/hour per server-generated HMAC of the client IP), updated atomically in PostgreSQL. Do not store raw IP addresses; add retention/cleanup for rate buckets.
- **Sanitization:** Strips HTML and control characters.
- **Write Mechanism:** Uses `SUPABASE_SERVICE_ROLE_KEY` to insert into `feedback_reports`. Direct client REST insertion remains blocked.

### 4.3 `monitor-official-sources` (Crawler with SSRF Protections)
- **Schedule:** Runs every 24 hours via a configured scheduler (e.g., Supabase Cron/pg_cron); verify the selected plan supports the chosen scheduler before deployment.
- **URL Protection Policy:**
  - Accept only pre-approved source URLs created by trusted curators; public users cannot supply crawler targets.
  - Parse the URL structurally and allow HTTPS only; require an exact hostname in a maintained allowlist of verified official hosts (a suffix regex alone is insufficient). Reject credentials, unusual ports, non-public DNS results, redirects outside the allowlist, and every private/reserved/loopback/link-local/multicast/unspecified IPv4 and IPv6 range (including IPv4-mapped IPv6).
  - Re-resolve and revalidate every redirect target; disable automatic redirects or handle at most 3 manually. Block metadata addresses and DNS rebinding. Set connect/read timeouts, maximum response size (e.g. 2 MB), content-type allowlist, and accepted status codes. Never execute fetched HTML/JS; parse defensively. Keep SSRF test cases as release blockers.
- **Execution:** Compares SHA-256 hash of content at `monitored_selector`. Queues diff in `source_change_alerts` for human inspection; never auto-publishes.

### 4.4 `process-reminders` (Scheduled Delivery Engine)
- **Schedule:** Once daily at the selected UTC time; convert target dates using each user’s stored timezone (default `Asia/Kolkata`). Record the actual schedule in deployment configuration and verify delivery timing before release.
- **Execution:**
  1. Uses a scheduled SQL claim step to select due work idempotently, applying each user’s Asia/Kolkata timezone and explicit channel preferences.
  2. Email is sent only when the user has verified email and explicitly opted in; push is sent only when permission/subscription and explicit opt-in are present. In-site notifications use an inbox record.
  3. Configure a provider adapter before launch: `EMAIL_PROVIDER`, `EMAIL_FROM`, `EMAIL_API_KEY` (secret), `EMAIL_API_BASE_URL` only if provider requires it, and verified sender domain. Never commit secrets. Set up SPF, DKIM, DMARC, bounce/complaint handling, unsubscribe behavior where required, and a sandbox/test recipient. Provider selection and pricing are deployment decisions, not completed setup.
  4. Write a unique `notification_deliveries.idempotency_key` before send, record status/attempts/provider message ID, retry transient failures with capped exponential backoff, and send permanent failures to a review/dead-letter queue. Mark delivered only after provider success.

### 4.5 Static Catalog Publishing Pipeline

1. A trusted publish event queues a deployment; it does not expose database credentials to the browser.
2. A protected GitHub Actions workflow retrieves **published-only** rows through a narrowly scoped read-only export function or a restricted server-side role. Store the required secret in GitHub Actions secrets; never in git, static assets, or workflow logs.
3. Serialize using the explicit mapping in `SCHEME_DATA_STANDARD.md`, validate every record against the JSON Schema, assert every published record has verified governance/source metadata, and fail the build on any draft, invalid URL, missing translation, or unverified fee/eligibility field.
4. Produce `/data/schemes.json` as a build artifact and deploy atomically to Cloudflare Pages. Do not commit citizen profiles, feedback, private source diffs, or secrets to the public bundle.
5. Keep the previous known-good catalog for rollback; report deployment failures and include catalog schema version, generated timestamp, and content hash. The service worker must handle stale data transparently and never cache private/account API responses as public catalog data.


### 4.6 Operational Readiness Gates (not yet completed)
- Run reviewed SQL migrations in a disposable Supabase project and verify grants, RLS, triggers, signup, deletion, and all RPC execution roles before any real data is entered.
- Confirm current Gemini model availability, pricing, quotas, privacy/data-use terms, and the official API contract. Configure model ID as a server secret/environment value and keep a no-AI fallback.
- Choose the transactional email provider and complete domain verification, deliverability, bounce/unsubscribe, and secret rotation setup before enabling email reminders.
- Use actual daily database activity and Supabase owner notifications to understand Free-plan pausing; do not assume a health ping prevents inactivity pause. Public static content must work if Supabase is paused.
- No scheme, source host, fee, or eligibility rule is approved by this architecture document alone.
