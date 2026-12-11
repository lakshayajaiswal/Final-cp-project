-- =============================================================================
-- GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Phase 4 PostgreSQL Database Schema & Security
-- Migration: 20261028000000_phase4_schema.sql
-- Implements:
--   1. 16 relational tables with strict type checks and referential integrity
--   2. Performance indexes on all Foreign Keys and query filters
--   3. Row Level Security (RLS) on 100% of tables
--   4. handle_new_user() Auth Trigger (minimal voluntary DPDP-compliant profiles)
--   5. publish_scheme() Hardened Four-Eyes Review & Publication Function
--   6. Content revision invalidation triggers
--   7. Rate limit entries & protected feedback ingestion gateway
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Departments Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name_en TEXT NOT NULL,
    name_kn TEXT NOT NULL,
    portal_url TEXT,
    helpline TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2. Schemes Table (Hardened with Four-Eyes Publication Controls)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.schemes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(100) UNIQUE NOT NULL,
    version VARCHAR(20) NOT NULL DEFAULT '1.0.0',
    department_id UUID NOT NULL REFERENCES public.departments(id) ON DELETE RESTRICT,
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
    official_portal_url TEXT,
    statutory_fee_inr NUMERIC(6, 2),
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

-- -----------------------------------------------------------------------------
-- 3. Scheme Criteria (Eligibility Rules Engine)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.scheme_criteria (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_id UUID NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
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
    UNIQUE (scheme_id)
);

-- -----------------------------------------------------------------------------
-- 4. Scheme Documents (Checklist Items)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.scheme_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_id UUID NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    name_en TEXT NOT NULL,
    name_kn TEXT NOT NULL,
    issuing_authority_en TEXT NOT NULL,
    issuing_authority_kn TEXT NOT NULL,
    is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
    verification_status VARCHAR(20) NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'verified')),
    acceptable_alternatives_en TEXT,
    acceptable_alternatives_kn TEXT,
    display_order INTEGER DEFAULT 1,
    UNIQUE(scheme_id, code)
);

-- -----------------------------------------------------------------------------
-- 5. Seva Centers Directory
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seva_centers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    center_type VARCHAR(40) NOT NULL CHECK (center_type IN ('grama_one', 'seva_sindhu', 'bapuji_seva_kendra', 'karnataka_one', 'csc')),
    district VARCHAR(60) NOT NULL,
    taluk VARCHAR(60) NOT NULL,
    panchayat VARCHAR(80),
    center_name TEXT NOT NULL,
    address_en TEXT NOT NULL,
    address_kn TEXT NOT NULL,
    phone VARCHAR(20),
    pincode VARCHAR(10),
    working_hours TEXT DEFAULT '9:00 AM - 6:00 PM',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 6. User Profiles (Voluntary Citizen Cloud Accounts - DPDP Act Compliant)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_profiles (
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

-- -----------------------------------------------------------------------------
-- 7. User Saved Schemes (Bookmarks)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.saved_schemes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    scheme_id UUID NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(user_id, scheme_id)
);

-- -----------------------------------------------------------------------------
-- 8. User Checklists (Cross-Device Document State)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_checklists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    scheme_id UUID NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
    document_code VARCHAR(50) NOT NULL,
    is_checked BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(user_id, scheme_id, document_code)
);

-- -----------------------------------------------------------------------------
-- 9. User Reminders (Multi-Channel Notifications)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    scheme_id UUID NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
    reminder_title TEXT NOT NULL,
    reminder_type VARCHAR(30) NOT NULL CHECK (reminder_type IN ('deadline', 'annual_renewal', 'scheme_update')),
    target_date DATE NOT NULL,
    is_sent BOOLEAN NOT NULL DEFAULT FALSE,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_by_scheduler_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 10. Notification Deliveries
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notification_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reminder_id UUID NOT NULL REFERENCES public.user_reminders(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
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

-- -----------------------------------------------------------------------------
-- 11. Web Push Subscriptions
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL UNIQUE,
    p256dh TEXT NOT NULL,
    auth_key TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 12. Monitored Official Sources
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.monitored_sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_id UUID REFERENCES public.schemes(id) ON DELETE CASCADE,
    department_id UUID REFERENCES public.departments(id) ON DELETE CASCADE,
    source_name TEXT NOT NULL,
    monitoring_url TEXT NOT NULL,
    check_interval_hours INTEGER NOT NULL DEFAULT 24 CHECK (check_interval_hours >= 1),
    monitored_selector TEXT,
    last_checked_at TIMESTAMPTZ,
    last_hash TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 13. Source Change Alerts
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.source_change_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    monitored_source_id UUID NOT NULL REFERENCES public.monitored_sources(id) ON DELETE CASCADE,
    scheme_id UUID REFERENCES public.schemes(id) ON DELETE SET NULL,
    change_type VARCHAR(40) NOT NULL CHECK (change_type IN ('content_modified', 'broken_url', 'new_circular_detected')),
    detected_diff TEXT,
    review_status VARCHAR(20) DEFAULT 'pending' CHECK (review_status IN ('pending', 'approved', 'rejected')),
    reviewed_by UUID REFERENCES auth.users(id),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 14. Scheme Audit Log (Immutable Verification Trail)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.scheme_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_id UUID NOT NULL,
    action VARCHAR(30) NOT NULL CHECK (action IN ('created', 'updated', 'status_changed', 'reviewed', 'published', 'reverted_to_review')),
    performed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    actor_type VARCHAR(20) NOT NULL DEFAULT 'human' CHECK (actor_type IN ('human', 'system')),
    previous_state JSONB,
    new_state JSONB,
    change_summary TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 15. Persistent Rate Limit Entries
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rate_limit_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ip_hash TEXT NOT NULL,
    endpoint VARCHAR(50) NOT NULL,
    window_start TIMESTAMPTZ NOT NULL,
    request_count INTEGER NOT NULL DEFAULT 1,
    UNIQUE(ip_hash, endpoint, window_start)
);

-- -----------------------------------------------------------------------------
-- 16. Anonymous Feedback Reports (Ingestion Gateway)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.feedback_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_type VARCHAR(40) NOT NULL CHECK (report_type IN ('outdated_info', 'broken_link', 'scheme_suggestion', 'general')),
    scheme_id UUID REFERENCES public.schemes(id) ON DELETE SET NULL,
    message TEXT NOT NULL,
    reporter_phone VARCHAR(20),
    ip_hash TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'discarded')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================================================
-- INDEXES (Covering All Foreign Keys & Search Patterns)
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_schemes_department_id ON public.schemes(department_id);
CREATE INDEX IF NOT EXISTS idx_schemes_status ON public.schemes(status);
CREATE INDEX IF NOT EXISTS idx_schemes_created_by ON public.schemes(created_by_officer_id);
CREATE INDEX IF NOT EXISTS idx_schemes_approved_by ON public.schemes(approved_by_reviewer_id);

CREATE INDEX IF NOT EXISTS idx_scheme_criteria_scheme_id ON public.scheme_criteria(scheme_id);
CREATE INDEX IF NOT EXISTS idx_scheme_docs_scheme_id ON public.scheme_documents(scheme_id);

CREATE INDEX IF NOT EXISTS idx_seva_centers_district_taluk ON public.seva_centers(district, taluk);
CREATE INDEX IF NOT EXISTS idx_seva_centers_type ON public.seva_centers(center_type);

CREATE INDEX IF NOT EXISTS idx_saved_schemes_user_id ON public.saved_schemes(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_schemes_scheme_id ON public.saved_schemes(scheme_id);

CREATE INDEX IF NOT EXISTS idx_user_checklists_user_scheme ON public.user_checklists(user_id, scheme_id);
CREATE INDEX IF NOT EXISTS idx_user_checklists_scheme_id ON public.user_checklists(scheme_id);
CREATE INDEX IF NOT EXISTS idx_user_reminders_user_id ON public.user_reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_user_reminders_scheme_id ON public.user_reminders(scheme_id);
CREATE INDEX IF NOT EXISTS idx_user_reminders_target_date ON public.user_reminders(target_date, is_sent);

CREATE INDEX IF NOT EXISTS idx_notif_deliveries_user_id ON public.notification_deliveries(user_id);
CREATE INDEX IF NOT EXISTS idx_notif_deliveries_reminder_id ON public.notification_deliveries(reminder_id);
CREATE INDEX IF NOT EXISTS idx_notif_deliveries_status ON public.notification_deliveries(status);

CREATE INDEX IF NOT EXISTS idx_push_subs_user_id ON public.push_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_monitored_sources_scheme_id ON public.monitored_sources(scheme_id);
CREATE INDEX IF NOT EXISTS idx_monitored_sources_dept_id ON public.monitored_sources(department_id);
CREATE INDEX IF NOT EXISTS idx_source_change_alerts_source_id ON public.source_change_alerts(monitored_source_id);
CREATE INDEX IF NOT EXISTS idx_source_change_alerts_scheme_id ON public.source_change_alerts(scheme_id);
CREATE INDEX IF NOT EXISTS idx_rate_limit_lookup ON public.rate_limit_entries(ip_hash, endpoint, window_start);
CREATE INDEX IF NOT EXISTS idx_feedback_status ON public.feedback_reports(status);
CREATE INDEX IF NOT EXISTS idx_feedback_scheme_id ON public.feedback_reports(scheme_id);
CREATE INDEX IF NOT EXISTS idx_audit_scheme_id ON public.scheme_audit_log(scheme_id);

-- =============================================================================
-- SQL PRIVILEGES & ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;

REVOKE ALL ON TABLE
  public.departments, public.schemes, public.scheme_criteria, public.scheme_documents,
  public.seva_centers, public.user_profiles, public.saved_schemes, public.user_checklists,
  public.user_reminders, public.notification_deliveries, public.push_subscriptions,
  public.monitored_sources, public.source_change_alerts, public.scheme_audit_log,
  public.rate_limit_entries, public.feedback_reports
FROM PUBLIC, anon, authenticated;

ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seva_centers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitored_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.source_change_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limit_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback_reports ENABLE ROW LEVEL SECURITY;

-- 1. Public Read Policies & Grants for Catalog Data
GRANT SELECT ON public.departments, public.seva_centers, public.schemes, public.scheme_criteria, public.scheme_documents TO anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.schemes, public.scheme_criteria, public.scheme_documents FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "Public read published schemes" ON public.schemes;
CREATE POLICY "Public read published schemes"
ON public.schemes FOR SELECT
TO anon, authenticated
USING (status = 'published');

DROP POLICY IF EXISTS "Authorized staff read all schemes" ON public.schemes;
CREATE POLICY "Authorized staff read all schemes"
ON public.schemes FOR SELECT
TO authenticated
USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') IN ('curator', 'reviewer', 'admin'));

DROP POLICY IF EXISTS "Public read departments" ON public.departments;
CREATE POLICY "Public read departments"
ON public.departments FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Public read criteria of published schemes" ON public.scheme_criteria;
CREATE POLICY "Public read criteria of published schemes"
ON public.scheme_criteria FOR SELECT
TO anon, authenticated
USING (EXISTS (
    SELECT 1 FROM public.schemes s
    WHERE s.id = scheme_id AND s.status = 'published'
));

DROP POLICY IF EXISTS "Authorized staff read all scheme criteria" ON public.scheme_criteria;
CREATE POLICY "Authorized staff read all scheme criteria"
ON public.scheme_criteria FOR SELECT
TO authenticated
USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') IN ('curator', 'reviewer', 'admin'));

DROP POLICY IF EXISTS "Public read documents of published schemes" ON public.scheme_documents;
CREATE POLICY "Public read documents of published schemes"
ON public.scheme_documents FOR SELECT
TO anon, authenticated
USING (EXISTS (
    SELECT 1 FROM public.schemes s
    WHERE s.id = scheme_id AND s.status = 'published'
));

DROP POLICY IF EXISTS "Authorized staff read all scheme documents" ON public.scheme_documents;
CREATE POLICY "Authorized staff read all scheme documents"
ON public.scheme_documents FOR SELECT
TO authenticated
USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') IN ('curator', 'reviewer', 'admin'));

DROP POLICY IF EXISTS "Public read active seva centers" ON public.seva_centers;
CREATE POLICY "Public read active seva centers"
ON public.seva_centers FOR SELECT
TO anon, authenticated
USING (is_active IS TRUE);

-- 2. Citizen-Private Grants & Policies (Authenticated users manage only own data)
GRANT SELECT, UPDATE ON public.user_profiles TO authenticated;

GRANT SELECT, INSERT, DELETE ON public.saved_schemes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_checklists TO authenticated;
GRANT SELECT, UPDATE ON public.user_reminders TO authenticated;
GRANT SELECT ON public.notification_deliveries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;

DROP POLICY IF EXISTS "Users can read own profile" ON public.user_profiles;
CREATE POLICY "Users can read own profile"
ON public.user_profiles FOR SELECT
TO authenticated
USING ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;
CREATE POLICY "Users can update own profile"
ON public.user_profiles FOR UPDATE
TO authenticated
USING ((select auth.uid()) = id)
WITH CHECK ((select auth.uid()) = id);

-- Saved Schemes Policies
DROP POLICY IF EXISTS "Users can read own saved schemes" ON public.saved_schemes;
CREATE POLICY "Users can read own saved schemes"
ON public.saved_schemes FOR SELECT
TO authenticated
USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own saved schemes" ON public.saved_schemes;
CREATE POLICY "Users can insert own saved schemes"
ON public.saved_schemes FOR INSERT
TO authenticated
WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own saved schemes" ON public.saved_schemes;
CREATE POLICY "Users can delete own saved schemes"
ON public.saved_schemes FOR DELETE
TO authenticated
USING ((select auth.uid()) = user_id);

-- User Checklists Policies
DROP POLICY IF EXISTS "Users can read own checklist state" ON public.user_checklists;
CREATE POLICY "Users can read own checklist state"
ON public.user_checklists FOR SELECT
TO authenticated
USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own checklist state" ON public.user_checklists;
CREATE POLICY "Users can insert own checklist state"
ON public.user_checklists FOR INSERT
TO authenticated
WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own checklist state" ON public.user_checklists;
CREATE POLICY "Users can update own checklist state"
ON public.user_checklists FOR UPDATE
TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own checklist state" ON public.user_checklists;
CREATE POLICY "Users can delete own checklist state"
ON public.user_checklists FOR DELETE
TO authenticated
USING ((select auth.uid()) = user_id);

-- User Reminders & In-Site Notifications Policies
DROP POLICY IF EXISTS "Users can read own reminders" ON public.user_reminders;
CREATE POLICY "Users can read own reminders"
ON public.user_reminders FOR SELECT
TO authenticated
USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can mark own reminders as read" ON public.user_reminders;
CREATE POLICY "Users can mark own reminders as read"
ON public.user_reminders FOR UPDATE
TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can read own delivery status" ON public.notification_deliveries;
CREATE POLICY "Users can read own delivery status"
ON public.notification_deliveries FOR SELECT
TO authenticated
USING ((select auth.uid()) = user_id);

-- Push Subscriptions Policies
DROP POLICY IF EXISTS "Users can manage own push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Users can manage own push subscriptions"
ON public.push_subscriptions FOR ALL
TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK ((select auth.uid()) = user_id);

-- 3. Staff Read & Protected Feedback / Audit / Rate Limiting Policies
GRANT SELECT ON public.feedback_reports, public.source_change_alerts, public.scheme_audit_log, public.monitored_sources TO authenticated;

DROP POLICY IF EXISTS "Reviewers and admins read feedback" ON public.feedback_reports;
CREATE POLICY "Reviewers and admins read feedback"
ON public.feedback_reports FOR SELECT
TO authenticated
USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') IN ('reviewer', 'admin'));

DROP POLICY IF EXISTS "Deny direct anon/auth insert on feedback_reports" ON public.feedback_reports;
CREATE POLICY "Deny direct anon/auth insert on feedback_reports"
ON public.feedback_reports FOR INSERT
TO anon, authenticated
WITH CHECK (false);

DROP POLICY IF EXISTS "Deny direct anon/auth update on feedback_reports" ON public.feedback_reports;
CREATE POLICY "Deny direct anon/auth update on feedback_reports"
ON public.feedback_reports FOR UPDATE
TO anon, authenticated
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "Deny direct anon/auth delete on feedback_reports" ON public.feedback_reports;
CREATE POLICY "Deny direct anon/auth delete on feedback_reports"
ON public.feedback_reports FOR DELETE
TO anon, authenticated
USING (false);

DROP POLICY IF EXISTS "Reviewers read source change alerts" ON public.source_change_alerts;
CREATE POLICY "Reviewers read source change alerts"
ON public.source_change_alerts FOR SELECT
TO authenticated
USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') IN ('reviewer', 'admin'));

DROP POLICY IF EXISTS "Reviewers read scheme audit log" ON public.scheme_audit_log;
CREATE POLICY "Reviewers read scheme audit log"
ON public.scheme_audit_log FOR SELECT
TO authenticated
USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') IN ('reviewer', 'admin'));

DROP POLICY IF EXISTS "Authorized staff read monitored sources" ON public.monitored_sources;
CREATE POLICY "Authorized staff read monitored sources"
ON public.monitored_sources FOR SELECT
TO authenticated
USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') IN ('curator', 'reviewer', 'admin'));

DROP POLICY IF EXISTS "Deny direct anon/auth on rate_limit_entries" ON public.rate_limit_entries;
CREATE POLICY "Deny direct anon/auth on rate_limit_entries"
ON public.rate_limit_entries FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- =============================================================================
-- FUNCTIONS & TRIGGERS
-- =============================================================================

-- 1. Automatic User Profile Creation & Email Sync on auth.users (DPDP Act)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.handle_user_email_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF NEW.email IS DISTINCT FROM OLD.email THEN
    UPDATE public.user_profiles
    SET email = COALESCE(NEW.email, ''),
        updated_at = now()
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_email_updated ON auth.users;
CREATE TRIGGER on_auth_user_email_updated
AFTER UPDATE OF email ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_user_email_sync();

-- Prevent direct client tampering with immutable user_profiles columns (id, email, created_at)
CREATE OR REPLACE FUNCTION public.protect_user_profile_immutable_cols()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF current_setting('role', true) = 'authenticated' THEN
    NEW.id := OLD.id;
    NEW.email := OLD.email;
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_user_profile_immutable_cols ON public.user_profiles;
CREATE TRIGGER trg_protect_user_profile_immutable_cols
BEFORE UPDATE ON public.user_profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_user_profile_immutable_cols();

-- 2. Hardened Four-Eyes Scheme Publication Function
CREATE OR REPLACE FUNCTION public.publish_scheme(
  p_scheme_id UUID,
  p_expected_revision INTEGER
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  actor UUID := auth.uid();
  actor_role TEXT := COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '');
  item public.schemes%ROWTYPE;
BEGIN
  -- Invariant 1: Reviewer role check (sourced strictly from app_metadata)
  IF actor IS NULL OR actor_role NOT IN ('reviewer', 'admin') THEN
    RAISE EXCEPTION 'Authenticated reviewer role required';
  END IF;

  SELECT * INTO item FROM public.schemes
    WHERE id = p_scheme_id FOR UPDATE;

  IF NOT FOUND OR item.status <> 'in_review' THEN
    RAISE EXCEPTION 'Scheme must be in status in_review';
  END IF;

  -- Invariant 2: Four-eyes check: Creator cannot approve own scheme
  IF item.created_by_officer_id = actor THEN
    RAISE EXCEPTION 'Four-eyes violation: Creator cannot approve own scheme';
  END IF;

  -- Invariant 3: Content revision concurrency lock
  IF item.content_revision <> p_expected_revision THEN
    RAISE EXCEPTION 'Scheme content changed after review; reload and review again';
  END IF;

  -- Invariant 4: Verification completeness
  IF item.benefit_verification_status <> 'verified'
     OR item.gazette_notification_no IS NULL
     OR item.order_date IS NULL
     OR item.source_citation_url IS NULL
     OR item.official_portal_url IS NULL
     OR item.statutory_fee_status NOT IN ('verified', 'not_applicable')
     OR (item.statutory_fee_status = 'verified' AND item.statutory_fee_inr IS NULL) THEN
    RAISE EXCEPTION 'Required benefit, governance, source citation, or fee verification is incomplete';
  END IF;

  -- Invariant 5: Criteria verification
  IF NOT EXISTS (
      SELECT 1 FROM public.scheme_criteria c
      WHERE c.scheme_id = item.id AND c.verification_status = 'verified'
  ) OR EXISTS (
      SELECT 1 FROM public.scheme_criteria c
      WHERE c.scheme_id = item.id AND c.verification_status <> 'verified'
  ) THEN
    RAISE EXCEPTION 'Eligibility criteria are absent or unverified';
  END IF;

  -- Invariant 6: Document checklist verification
  IF NOT EXISTS (
      SELECT 1 FROM public.scheme_documents d
      WHERE d.scheme_id = item.id
  ) OR EXISTS (
      SELECT 1 FROM public.scheme_documents d
      WHERE d.scheme_id = item.id AND d.verification_status <> 'verified'
  ) THEN
    RAISE EXCEPTION 'Required document checklist items are absent or unverified';
  END IF;

  -- Signal trusted publication path for BEFORE UPDATE trigger
  PERFORM set_config('app.publishing_via_rpc', 'true', true);

  UPDATE public.schemes
  SET status = 'published',
      approved_by_reviewer_id = actor,
      approved_at = now(),
      approved_revision = item.content_revision,
      verification_date = CURRENT_DATE,
      updated_at = now()
  WHERE id = item.id;

  -- Append to immutable audit log
  INSERT INTO public.scheme_audit_log (
    scheme_id, action, performed_by, actor_type,
    previous_state, new_state, change_summary
  ) VALUES (
    item.id, 'published', actor, 'human',
    to_jsonb(item),
    to_jsonb((SELECT s FROM public.schemes s WHERE s.id = item.id)),
    'Scheme verified and published under Four-Eyes Review protocol.'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.publish_scheme(UUID, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.publish_scheme(UUID, INTEGER) TO authenticated;

-- 3. Content Edit & Four-Eyes Publication Guard Trigger (Sneak-edit protection)
CREATE OR REPLACE FUNCTION public.handle_scheme_content_edit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  is_rpc_publish BOOLEAN := COALESCE(current_setting('app.publishing_via_rpc', true), '') = 'true';
BEGIN
  -- Block creator identity tampering
  IF NEW.created_by_officer_id IS DISTINCT FROM OLD.created_by_officer_id THEN
    RAISE EXCEPTION 'created_by_officer_id is immutable';
  END IF;

  -- Block direct publication or approval field spoofing outside publish_scheme()
  IF NOT is_rpc_publish THEN
    IF NEW.status = 'published' AND OLD.status <> 'published' THEN
      RAISE EXCEPTION 'Direct publication is forbidden; use publish_scheme() RPC';
    END IF;

    IF NEW.approved_by_reviewer_id IS DISTINCT FROM OLD.approved_by_reviewer_id
       OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
       OR NEW.approved_revision IS DISTINCT FROM OLD.approved_revision THEN
      RAISE EXCEPTION 'Approval metadata cannot be modified directly';
    END IF;

    -- Sneak-edit protection: any edit to a published scheme demotes it back to in_review
    IF OLD.status = 'published' THEN
      NEW.status := 'in_review';
      NEW.approved_by_reviewer_id := NULL;
      NEW.approved_at := NULL;
      NEW.approved_revision := NULL;
      NEW.content_revision := OLD.content_revision + 1;
    ELSIF NEW.status = OLD.status THEN
      NEW.content_revision := OLD.content_revision + 1;
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_scheme_content_edit ON public.schemes;
CREATE TRIGGER trg_scheme_content_edit
BEFORE UPDATE ON public.schemes
FOR EACH ROW
WHEN (OLD.* IS DISTINCT FROM NEW.*)
EXECUTE FUNCTION public.handle_scheme_content_edit();

-- 4. Child-Table Invalidation Trigger (Criteria & Documents edits invalidate parent approval)
CREATE OR REPLACE FUNCTION public.invalidate_parent_scheme_on_child_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  target_scheme_id UUID := COALESCE(NEW.scheme_id, OLD.scheme_id);
  prev_scheme public.schemes%ROWTYPE;
BEGIN
  SELECT * INTO prev_scheme FROM public.schemes WHERE id = target_scheme_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  UPDATE public.schemes
  SET content_revision = prev_scheme.content_revision + 1,
      status = CASE WHEN prev_scheme.status = 'published' THEN 'in_review' ELSE prev_scheme.status END,
      approved_by_reviewer_id = CASE WHEN prev_scheme.status = 'published' THEN NULL ELSE prev_scheme.approved_by_reviewer_id END,
      approved_at = CASE WHEN prev_scheme.status = 'published' THEN NULL ELSE prev_scheme.approved_at END,
      approved_revision = CASE WHEN prev_scheme.status = 'published' THEN NULL ELSE prev_scheme.approved_revision END,
      updated_at = now()
  WHERE id = target_scheme_id;

  IF prev_scheme.status = 'published' THEN
    INSERT INTO public.scheme_audit_log (
      scheme_id, action, performed_by, actor_type,
      previous_state, new_state, change_summary
    ) VALUES (
      target_scheme_id, 'reverted_to_review', auth.uid(), 'system',
      to_jsonb(prev_scheme),
      to_jsonb((SELECT s FROM public.schemes s WHERE s.id = target_scheme_id)),
      format('Child table %s modified; scheme demoted to in_review for re-verification.', TG_TABLE_NAME)
    );
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_invalidate_scheme_on_criteria_edit ON public.scheme_criteria;
CREATE TRIGGER trg_invalidate_scheme_on_criteria_edit
AFTER INSERT OR UPDATE OR DELETE ON public.scheme_criteria
FOR EACH ROW EXECUTE FUNCTION public.invalidate_parent_scheme_on_child_change();

DROP TRIGGER IF EXISTS trg_invalidate_scheme_on_document_edit ON public.scheme_documents;
CREATE TRIGGER trg_invalidate_scheme_on_document_edit
AFTER INSERT OR UPDATE OR DELETE ON public.scheme_documents
FOR EACH ROW EXECUTE FUNCTION public.invalidate_parent_scheme_on_child_change();

-- 5. Atomic Rate-Limit Upsert & Cleanup Utilities (Service-Role Only)
CREATE OR REPLACE FUNCTION public.increment_rate_limit(
  p_ip_hash TEXT,
  p_endpoint VARCHAR,
  p_window_start TIMESTAMPTZ
) RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  new_count INTEGER;
BEGIN
  INSERT INTO public.rate_limit_entries (ip_hash, endpoint, window_start, request_count)
  VALUES (p_ip_hash, p_endpoint, p_window_start, 1)
  ON CONFLICT (ip_hash, endpoint, window_start)
  DO UPDATE SET request_count = public.rate_limit_entries.request_count + 1
  RETURNING request_count INTO new_count;

  RETURN new_count;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_rate_limit(TEXT, VARCHAR, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_rate_limit(TEXT, VARCHAR, TIMESTAMPTZ) TO service_role;

CREATE OR REPLACE FUNCTION public.cleanup_expired_rate_limits()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  DELETE FROM public.rate_limit_entries
  WHERE window_start < now() - INTERVAL '1 hour';
END;
$$;

REVOKE ALL ON FUNCTION public.cleanup_expired_rate_limits() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_rate_limits() TO service_role;
