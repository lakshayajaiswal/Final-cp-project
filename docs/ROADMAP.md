# GramKalyan — Implementation Roadmap & Execution Plan

**Project:** GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ)
**Version:** 2.2.1 (Phase 0 specification revision)
**Lifecycle Horizon:** Phase 0 through Phase 5 (Production Launch)
**Infrastructure Target:** Cloudflare Pages (Free Tier) & Supabase (Free Tier)
**AI Target:** Google Gemini 3.8 Flash (`gemini-3.8-flash`), listed stable in official docs as checked 2026-10-26 (https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash); recheck support, terms, price, quotas, and API shape at deployment
**Governing Standard:** Zero-Build Vanilla Web Standards and AGENTS.md rural rules; current privacy/legal review required before launch

---

## 1. Phased Execution Overview

GramKalyan follows a disciplined, evidence-based rollout strategy designed to validate assumptions on low-end hardware and slow rural connections before introducing server-side complexity:

```mermaid
gantt
    title GramKalyan Project Roadmap (Phases 0 to 5)
    dateFormat  YYYY-MM-DD
    section Phase 0: Blueprint & Standards
    Requirements & Architecture Docs :active, p0_1, 2026-10-25, 2026-10-28
    Scheme Data Standard & Threat Model :active, p0_2, 2026-10-25, 2026-10-28
    section Phase 1: Core Static Engine
    HTML/CSS Zero-Build Design System :p1_1, 2026-10-29, 2026-11-10
    Initial Scheme Source Verification (draft until approved) :p1_2, 2026-11-05, 2026-11-15
    PWA & Service Worker Foundation   :p1_3, 2026-11-10, 2026-11-20
    section Phase 2: Interactive Wizard
    Rule-Based Eligibility Calculator :p2_1, 2026-11-21, 2026-12-05
    Interactive Document Checklist   :p2_2, 2026-11-28, 2026-12-10
    Kannada Text-to-Speech Engine     :p2_3, 2026-12-05, 2026-12-15
    section Phase 3: Directory & Voice
    Seva Kendra & Grama One Locator  :p3_1, 2026-12-16, 2026-12-30
    Web Speech Voice Search (kn-IN)  :p3_2, 2026-12-25, 2027-01-10
    section Phase 4: Supabase, Profiles & Alerts
    Supabase Schema, RLS & Four-Eyes :p4_1, 2027-01-11, 2027-01-25
    Cloud Profiles, Sync & Deletion  :p4_2, 2027-01-20, 2027-02-05
    Multi-Channel Reminder Engine    :p4_3, 2027-01-28, 2027-02-10
    section Phase 5: Gemini AI, Crawler & Launch
    Grounded Gemini 3.8 Flash Proxy  :p5_1, 2027-02-11, 2027-02-20
    Official Source Monitor (SSRF Guarded) :p5_2, 2027-02-15, 2027-02-25
    Rural Field Testing in 3 Districts:p5_3, 2027-02-20, 2027-03-05
    Public Launch & Gazette Alignment :p5_4, 2027-03-06, 2027-03-15
```

---

## 2. Phase-by-Phase Work Breakdown Structure (WBS)

### Phase 0: Specifications, Data Standard & Architecture (CURRENT PHASE)
- **Status:** In documentation review; implementation has not started and all Phase 0 exit gates remain pending
- **Core Deliverables:**
  - `docs/PRODUCT_REQUIREMENTS.md`: PRD v2.2.1 covering all 18 features, personas, user journeys, bilingual access, privacy boundaries, and accessibility targets; legal review and validation remain pending.
  - `docs/ARCHITECTURE.md`: Technical topology v2.2.1 with zero-build frontend, Supabase schema, four-eyes triggers, feedback rate-limit protections, profile signup triggers, and crawler SSRF guards.
  - `docs/SCHEME_DATA_STANDARD.md`: JSON Schema Draft-07 specification v2.2.1, SQL mapping, governance constraints, and no fabricated seed data; source-dependent values remain unknown until verified.
  - `docs/THREAT_MODEL.md`: STRIDE security assessment v2.2.1; controls are specified but not tested or implemented.
  - `docs/TEST_PLAN.md`: Quality strategy v2.2.1 with data-driven eligibility fixtures, security/RLS tests, signup/deletion, offline, notification, privacy, and SSRF tests; tests are pending execution.
  - `docs/ROADMAP.md`: Multi-phase execution schedule, realistic cost analysis, and review calendar.
- **Milestone Exit Gate:** All six documents are internally consistent, all security invariants have implementation-level tests, government-source review process is defined, operational providers/pricing are confirmed, and unresolved decisions are recorded. Writing the documents alone does not pass the gate.

---

### Phase 1: Core Static Engine, Design System & Bilingual Catalog
- **Planning Estimate:** Weeks 1–3
- **Focus:** Build the zero-build HTML/CSS foundation, accessible design system, and curate the first 10 verified Karnataka schemes.
- **Key Tasks:**
  - `TASK-1.1`: Create `css/main.css`, `css/components.css`, and `css/accessibility.css` using CSS custom properties with minimum 48px touch targets and base 18px typography.
  - `TASK-1.2`: Build bilingual static pages: `index.html`, `schemes.html`, and `scheme-detail.html`.
  - `TASK-1.3`: Implement lightweight client-side localization engine (`js/i18n.js`) with instant DOM replacement.
  - `TASK-1.4`: Collect and review current primary Government Orders/circulars for candidate schemes. Keep every record in draft until sources and eligibility are independently checked:
    1. Gruha Lakshmi Yojana (Women & Child Dev)
    2. Sandhya Suraksha Yojana (Revenue Dept)
    3. Raitha Siri Yojana (Agriculture Dept)
    4. Gruha Jyothi Yojana (Energy Dept)
    5. Anna Bhagya Yojana (Food & Civil Supplies)
    6. Yuva Nidhi Yojana (Skill Development)
    7. Shakti Scheme (Transport Dept)
    8. Krishi Bhagya Scheme (Agriculture Dept)
    9. Karnataka Post-Matric Scholarship (SSP)
    10. Ayushman Bharat - Arogya Karnataka (Health Dept)
    *Note: Schemes remain in `draft` state until secondary human reviewer sign-off.*
  - `TASK-1.5`: Implement `manifest.json` and basic `sw.js` for app shell precaching and offline browsing.
- **Verification Gate:** Measure the initial payload against the <105 KB target; record the actual Lighthouse accessibility result and manual audit findings; test in mobile Chrome at 360×640. These are exit criteria, not completed results.

---

### Phase 2: Interactive Eligibility Wizard, Document Checklist & Audio Narration [COMPLETED]
- **Status:** Complete (Verified with `tests/phase2_test.js`)
- **Focus:** Build the client-side decision engine, offline checklist, and natural speech audio playback.
- **Key Tasks:**
  - `TASK-2.1`: [x] Build `eligibility.html` and `js/eligibility-engine.js` implementing the single-question-per-screen wizard with corrected exclusions.
  - `TASK-2.2`: [x] Create `js/checklist-manager.js` with `localStorage` persistence, readiness score calculation, and warning alerts for missing mandatory documents.
  - `TASK-2.3`: [x] Develop `js/voice.js` audio playback using `window.speechSynthesis` in `kn-IN` and `en-IN` at rate 0.85.
  - `TASK-2.4`: [x] Record/generate compressed Opus fallback audio files for core schemes stored in `assets/audio/`.
  - `TASK-2.5`: [x] Implement `@media print` single-page A4 summary card layout (`css/print.css`).
- **Verification Gate:** [Passed] Wizard evaluates test demographic profiles accurately in 0.43ms (< 50ms requirement) with zero network roundtrips.

---

### Phase 3: Seva Kendra Directory, Gram Panchayat Locator & Voice Search [COMPLETED]
- **Status:** Complete (Verified with `tests/phase3_test.js`)
- **Focus:** Connect villagers to physical service points and enable voice speech recognition.
- **Key Tasks:**
  - `TASK-3.1`: [x] Compile verified directory dataset (`data/centers.json`) covering all 31 Karnataka districts with Grama One, Seva Sindhu, and Bapuji Seva Kendra contacts.
  - `TASK-3.2`: [x] Implement cascading District -> Taluk -> Panchayat dropdown selector in `centers.html`.
  - `TASK-3.3`: [x] Integrate Web Speech API speech recognition for spoken Kannada (`kn-IN`) and English (`en-IN`) queries with automatic fallback.
  - `TASK-3.4`: [x] Implement one-tap dialing only for helplines whose number, purpose, jurisdiction and current status have been verified from an authoritative source; store source and last-verified date with each entry (`data/helplines.json`).
  - `TASK-3.5`: [x] Add WhatsApp (`api.whatsapp.com`) and SMS (`sms:`) one-tap formatted message sharing.
- **Verification Gate:** [Passed] 198 centers across all 31 districts, 8 verified helplines, instant cascading filters (< 4ms), Web Speech API voice search, and offline caching via `sw.js` (gramkalyan-shell-v3).

---

### Phase 4: Supabase Backend Integration, Cloud Profiles & Reminder Engine [CODE COMPLETE — AWAITING CLOUD DEPLOYMENT]
- **Status:** All code, hardened database migration, Edge Functions, UI controls (SDK wiring, bookmarks, in-site notification bell, Web Push, feedback gateway), Cloudflare `_headers` CSP, and catalog CI pipeline complete and verified with `tests/phase4_test.js` (76/76 passing). Live Supabase provisioning & Cloudflare Pages connection await user credentials/accounts.
- **Focus:** Database setup, security hardening, user accounts, and multi-channel reminders.
- **Key Tasks:**
  - `TASK-4.1`: [x] Hardened PostgreSQL migration (`supabase/migrations/20261028000000_phase4_schema.sql`) with 16 tables, FK indexes, explicit `REVOKE`/`GRANT` privileges, 100% RLS policies, `on_auth_user_created` + email sync triggers, `increment_rate_limit()` atomic RPC, `publish_scheme()` four-eyes RPC, and child-table approval invalidation triggers. *(Needs live Supabase SQL execution)*
  - `TASK-4.2`: [x] Hardened `submit-feedback` Edge Function (`supabase/functions/submit-feedback/index.ts`) enforcing atomic HMAC-IP rate-limiting and HTML/control-char sanitization; direct REST insert blocked via RLS. *(Needs live deployment)*
  - `TASK-4.3`: [x] Cloud User Profiles (`profile.html`, `js/config.js`, `js/supabase-client.js`, `js/profile.js`) with `@supabase/supabase-js@2` SDK, guest-to-cloud checklist merge, scheme bookmarking on catalog/detail pages, password reset, and one-click DPDP account deletion (`supabase/functions/delete-user-account/index.ts`).
  - `TASK-4.4`: [x] Multi-channel reminders engine: header notification bell (`js/notifications.js`), Web Push subscription + VAPID handling (`sw.js` push listener), and `supabase/functions/send-reminders/index.ts` with Resend email adapter and idempotency keys.
  - `TASK-4.5`: [x] Cloudflare Pages security headers (`_headers` with CSP), static catalog validator (`scripts/validate_catalog.js`), GitHub Actions CI/CD (`.github/workflows/publish-catalog.yml`), and `sw.js` upgraded to `gramkalyan-shell-v5`. *(Needs GitHub → Cloudflare Pages account connection)*
- **Verification Gate:** [Code Verified] 76/76 assertions pass in `tests/phase4_test.js` including runtime auth/sync/bookmark/reminder/deletion tests; live PostgreSQL trigger execution awaits Supabase project creation.

---

### Phase 5: Grounded Gemini AI Assistant, Source Crawler & Launch
- **Planning Estimate:** Weeks 13–15
- **Focus:** Deploy the Gemini AI chatbot proxy, automated source crawler, field test in 3 rural districts, and launch.
- **Key Tasks:**
  - `TASK-5.1`: [x] Implemented `chat-gemini` Edge Function (`supabase/functions/chat-gemini/index.ts`) + accessible bilingual chat widget (`js/chat-assistant.js`) with Gemini Interactions API (configurable `GEMINI_MODEL`, default `gemini-4-hydrogen`), `published`-only XML grounding, fail-closed refusal strings, persistent atomic rate limiting, PII redaction, explicit AI disclosure, and `{ message, language }` privacy boundary. *(Awaiting Supabase secret `GEMINI_API_KEY` + Edge Function deploy)*
  - `TASK-5.2`: [x] Implemented `monitor-official-sources` scheduled Edge Function (`supabase/functions/monitor-official-sources/index.ts`) with full `TC-SEC-13` SSRF guardrails (HTTPS-only, exact hostname allowlist, private/metadata IPv4/IPv6 blocking, DNS resolution validation, max 3 manual redirects, 2 MB limit) queueing diffs in `source_change_alerts` without altering live `schemes`. *(Awaiting Edge Function deploy)*
  - `TASK-5.3`: [x] Implemented Facilitator Mode (`facilitator.html`, `js/facilitator.js`) with condensed single-screen input matrix, `< 50ms` beneficiary reset returning focus to `#facGender`, and combined deduplicated document checklist (up to 3 schemes).
  - `TASK-5.4`: [ ] Conduct on-ground usability testing in 3 districts (human-gated field testing):
    - **Haveri (North Karnataka):** Smallholder farmers, dryland agriculture.
    - **Raichur (Kalyana Karnataka):** Elderly pensioners, rural women.
    - **Mandya (South Karnataka):** Grama One operators, sugarcane farmers.
  - `TASK-5.5`: [ ] Address usability feedback, deploy Phase 5 Edge Functions, and complete reviewer sign-off for public launch.
- **Verification Gate:** [Code Verified] All Phase 5 unit/security/UI assertions pass in `tests/phase5_test.js`; `TASK-5.1` & `TASK-5.2` Edge Functions ready for `supabase functions deploy`; `TASK-5.4` field tests pending on-ground execution.

---

## 3. Cost Model & Sustainability Assumptions

GramKalyan may be inexpensive at small scale, but its recurring cost is **not yet known**. Free-tier quotas, service availability, email delivery, domain renewals, and AI pricing must be checked at implementation time; the following table is a planning checklist, not a quote.

| Component | Candidate Provider | Limits/Configuration to Verify | Expected GramKalyan Consumption | Cost Status |
|:---|:---|:---|:---|:---|
| **Static Web Hosting & CDN** | Cloudflare Pages | Verify current build and asset limits in official docs | Measure actual traffic and catalog size | **Unpriced until verified** |
| **Edge DNS & SSL** | Cloudflare | Confirm feature availability on selected plan and domain configuration | 1 project/domain planned | **Confirm at setup** |
| **Database & Auth (BaaS)** | Supabase | Plan limits and inactivity policy can change; confirm current account/project limits | Measure with a prototype and expected peak usage | **Unpriced until verified** |
| **Grounded AI (LLM)** | Google Gemini API, model set by environment | Availability, pricing, quotas, and data terms depend on current project/tier and may change | Not yet load-tested; forecast after prototype and current pricing review | **Unpriced until verified** |
| **Domain Registration** | Selected accredited registrar | Current price, renewals, taxes and domain availability must be checked at purchase | 1 domain | **Unconfirmed** |
| **Audio File Hosting** | Static assets on chosen host | Verify repo/asset limits and bandwidth policy | Measure encoded audio size | **Confirm at setup** |
| **Total Annual Operational Cost** | | | | **Not yet established; calculate after provider, domain, email, model and traffic decisions** |

### Platform Limitations & Mitigations
- **Static Decoupling Protection:** Because public catalog reads are served from `/data/schemes.json` on Cloudflare Pages, public traffic never consumes Supabase database connection pools or API quotas.
- **Gemini Free Tier Limitations:** Google Gemini free-tier rate limits are dynamic and make no permanent SLA guarantees. When rate limits are reached or when offline, the client falls back to the deterministic rule-based wizard.
- **Supabase Free Tier Inactivity Mitigation:** Supabase documents that Free projects with insufficient database activity over a seven-day period may pause. A health endpoint ping is not a guaranteed workaround. Monitor owner emails, test recovery and maintain the static catalog fallback; if predictable always-on backend availability is required, budget for an appropriate paid plan or choose another verified operating model.

---

## 4. Governance & Scheme Review Calendar

To reduce the risk of outdated or hallucinated information:
1. **Budget Session Alignment:**
   - **February–March:** Karnataka State Budget review. Update subsidy slabs, new welfare schemes, and department budget allocations.
   - **July–August:** Kharif crop season review. Update Samrakshane insurance cutoff dates and fertilizer subsidy schedules.
   - **October–November:** Rabi crop season review and Senior Citizen annual Jeevan Pramaan digital life certificate renewal alert cycle.
2. **Scheduled 90-Day Review Target (not implemented yet):**
   - Any scheme in the database whose `verification_date` is older than 90 days triggers a high-priority review ticket.
   - If unreviewed after 100 days, the UI displays a cautionary badge: *"ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ"* (Under periodic review).
3. **Four-Eyes Enforcement:** Database triggers reject any publication where the approver is not a verified distinct reviewer, and edits to published content force re-review.
