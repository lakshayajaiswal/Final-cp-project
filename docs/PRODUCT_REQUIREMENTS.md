# GramKalyan — Product Requirements Document (PRD)

**Project:** GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ)
**Version:** 2.2.1 (Phase 0 specification revision)
**Status:** Phase 0 specification — not yet implemented or field-validated
**Target Region:** Rural Karnataka, India
**Languages:** Kannada (ಕನ್ನಡ) & English (Bilingual Parity)
**Primary Users:** Villagers, Rural Farmers, Elderly Citizens, Women SHG Members, Grama Kayaka Mitras / CSC Village Operators
**Privacy/Legal Review:** Design intent only; obtain a current legal/privacy review before launch. Do not imply certification or legal compliance merely from this specification.

---

## 1. Executive Summary & Problem Statement

### 1.1 The Rural Digital Divide in Karnataka
The Governments of Karnataka and India operate many welfare schemes offering assistance, agricultural subsidies, pensions, healthcare, and educational scholarships. Each count, eligibility rule, deadline, fee, and benefit shown in GramKalyan must be supported by a current official source before publication. However, rural citizens face persistent friction in discovering and accessing these benefits:
1. **Linguistic and Bureaucratic Complexity:** Official portals (e.g., Seva Sindhu, Bhoomi, Samrakshane, Kutumba) often use dense English or archaic administrative Kannada that elderly villagers and first-generation digital users find difficult to interpret.
2. **Heavy, Fragile Web Architectures:** Existing state portals frequently rely on heavy enterprise JavaScript frameworks, complex DOM trees, uncompressed assets, and server-side session cookies that repeatedly time out on rural 2G/3G mobile connections (100–300 kbps).
3. **Forced Mandatory Logins for Basic Information:** Citizens are typically forced to register, enter mobile OTPs, and solve CAPTCHAs before they can even read basic eligibility rules or document checklists.
4. **Information Asymmetry & Middlemen Exploitation:** Citizens may face misleading fees, fake deadlines, and unofficial intermediaries. GramKalyan will show a fee only when verified against the current official service-specific schedule; it must not assume a service is free or state a universal Grama One charge.
5. **Hardware & Accessibility Constraints:** Many elderly and rural citizens use low-cost Android smartphones (1GB–2GB RAM, Android Go) with small displays, cracked glass, or poor touch sensitivity, and suffer from presbyopia or cataracts, making standard modern web interfaces unusable.

### 1.2 The GramKalyan Mission
GramKalyan is a lightweight, zero-build, bilingual civic-tech web application built to eliminate these barriers. It operates on a **Local-First, Cloud-Optional** model:
- Any citizen can browse, search, review published eligibility rules, listen to available audio, and build document checklists **without logging in**. Eligibility evaluation must return “not enough verified information” when the rules for a scheme have not passed review.
- Citizens who desire cross-device synchronization and automated deadline alerts can voluntarily create a **Cloud Profile** protected by DPDP Act 2023 privacy guarantees.
- Citizens can ask questions in conversational Kannada to a **Grounded Gemini AI Assistant** constrained strictly to verified government data, with explicit privacy boundaries.
- Automated **official-source monitoring** detects external government order modifications, queuing them for mandatory human four-eyes administrative review before publication.

---

## 2. Core Personas & User Demographics

### Persona 1: Basappa (Rural Smallholder Farmer)
- **Age:** 54 | **Location:** Haveri District (Rural)
- **Education:** Primary school (reads basic Kannada; no English)
- **Device:** Sub-₹7,000 Android smartphone (2GB RAM, Android 11 Go)
- **Connectivity:** Unstable 2G/3G network; frequent packet loss
- **Goal:** Wants to know if he qualifies for millet incentives or PM-Kisan top-up, and which documents he needs to take to the Grama One centre.
- **Pain Points:** Cannot navigate English dropdowns; gets frustrated when pages reload and wipe out entered data. Needs offline access.

### Persona 2: Gangamma (Elderly Rural Widow)
- **Age:** 68 | **Location:** Raichur District (Rural)
- **Education:** Non-literate; understands spoken Kannada
- **Device:** Accesses platform via her grandson's phone or Village Volunteer's tablet
- **Connectivity:** Intermittent broadband at Gram Panchayat office
- **Goal:** Wants to apply for Sandhya Suraksha pension after her husband's demise.
- **Pain Points:** Cannot read small text; unable to type; needs audio explanations, high contrast, and voice interaction.

### Persona 3: Lakshmi (Rural Woman & Stree Shakti SHG Member)
- **Age:** 36 | **Location:** Tumakuru District (Semi-rural)
- **Education:** 8th standard pass; functional Kannada literacy
- **Device:** 4G smartphone (Redmi 9A, shared with family)
- **Goal:** Wants to verify Gruha Lakshmi entitlement, save her application checklist, and receive deadline alerts when new subsidy windows open.
- **Pain Points:** Misled by fake WhatsApp forwards. Needs cross-device synchronization between her phone and her daughter's school tablet.

### Persona 4: Manjunath (Grama Kayaka Mitra / CSC Village Operator)
- **Age:** 26 | **Location:** Mandya District (Rural)
- **Education:** Diploma graduate; proficient in Kannada and English
- **Device:** Low-spec Windows laptop (Core i3, 4GB RAM) and Android phone
- **Goal:** Assists 25–40 villagers daily to check eligibility across multiple schemes, generate document checklists, print summary slips, and guide citizens to appropriate government counters.
- **Pain Points:** Official portals are slow, crash during peak hours, and lack a rapid facilitator entry mode.

---

## 3. Privacy Architecture: Resolving Cloud Profiles vs. Zero-PII

A foundational design requirement of GramKalyan is resolving the tension between **user privacy (Zero-PII)** and **cloud features (cross-device sync, profiles, reminders)**:

```mermaid
graph TD
    subgraph ModeA ["1. Anonymous / Guest Mode (Default - Zero-PII)"]
        GuestUser["Unauthenticated Villager"]
        ClientMemory["Browser Memory & localStorage"]
        LocalEngine["Local Eligibility Engine & Checklists"]
        GuestUser --> ClientMemory
        ClientMemory --> LocalEngine
        NoteA["Core browsing and local eligibility/checklist calculations stay on-device.<br/>AI chat, account, feedback, or sync requests need a connection and transmit the requested data."]
    end

    subgraph ModeB ["2. Cloud Profile Mode (Voluntary Opt-In)"]
        AuthUser["Authenticated Citizen"]
        SupaAuth["Supabase Auth (Email + Hashed Password)"]
        CloudStore["Supabase PostgreSQL (RLS Protected)"]
        AuthUser --> SupaAuth
        SupaAuth --> CloudStore
        NoteB["Stores ONLY:<br/>- user_id (UUID)<br/>- email (for auth & alerts)<br/>- notification_preferences<br/>- saved_scheme_ids (Array)<br/>- checklist_item_states (Booleans)<br/>STRICTLY NO Aadhaar, caste, or bank data."]
    end

    subgraph ModeC ["3. Grounded Gemini AI Privacy Boundary"]
        ChatQuery["Citizen Chat Query"]
        EdgeProxy["Supabase Edge Function (chat-gemini)"]
        GeminiAPI["Google Gemini 3.8 Flash API"]
        ChatQuery --> EdgeProxy
        EdgeProxy --> GeminiAPI
        NoteC["Query + interface language + minimum published scheme context are sent to the backend and then Google for grounding.<br/>Do not send eligibility answers, checklists, account IDs, or secrets."]
    end

    subgraph Lifecycle ["Account Lifecycle & Deletion Workflow (legal review pending)"]
        Reset["Password Self-Recovery via Email"]
        Delete["One-Click Account Deletion (Right to Erasure)"]
        Sync["Seamless Merge: LocalStorage -> Cloud on Login"]
    end

    ModeA -. "Optional Login / Sign Up" .-> ModeB
    ModeB --> Lifecycle
```

### 3.1 Local-First Data Contract & Data Minimization
1. **Guest Mode (Default):**
   - Scheme discovery, search, local eligibility calculations, document checklists, and cached centre lookup can be used anonymously. Gemini chat also permits guest use but is **not offline** and transmits the entered query and language to GramKalyan; relevant published scheme excerpts are sent to Google for grounded generation.
   - Eligibility answers and checklist tick-marks stay in local storage during local-only journeys. They are not attached to ordinary catalog requests. If users type personal details into AI chat or send feedback, that text is transmitted with the request; the interface must warn against it. Browser/network/server infrastructure may process connection metadata.
2. **Cloud Profile Mode (Voluntary Opt-In):**
   - Intended *only* for citizens wanting cross-device sync and opt-in reminders.
   - **Data Minimization:** Cloud features store account/profile identifiers, email required for authentication/reminders, channel preferences, saved scheme IDs, checklist codes/states, push subscription secrets, and security/delivery metadata. Never store Aadhaar numbers, bank account numbers, biometric data, or certificate scans. Avoid collecting unnecessary profile details.
   - **Automatic Profile Creation Trigger:** A PostgreSQL `auth.users` trigger creates a minimal `user_profiles` row on account creation; Auth email-confirmation state remains authoritative. Email and push reminders default off until the citizen opts in. Test confirmed/unconfirmed signup and email changes.
   - **Prohibited Data:** The system strictly prohibits storing 12-digit Aadhaar numbers, biometric data, bank account numbers, physical property RTC documents, or scanned caste/income certificates.
   - **Account Deletion:** Provide a clearly labeled self-service delete flow with confirmation and a server-side function that derives the target user from the authenticated JWT, deletes the Auth account and all linked profile, bookmark, checklist, reminder, push-subscription and delivery records, and reports success only after confirmed completion. Document any legally required retention exceptions and avoid promising a fixed seconds-level completion time.

### 3.2 Gemini AI Request Privacy Boundary
- **What Leaves the Device:** The entered chat text and interface language (`kn` / `en`) are sent over HTTPS to `chat-gemini`. The Edge Function then sends that text, language, instructions, and only the minimum retrieved published scheme excerpts necessary to Google Gemini to create a grounded response.
- **What Is Not Intentionally Forwarded to Google:** Local eligibility form answers, checklist state, account ID, auth tokens, or raw client IP. The browser, hosting, Supabase, and network providers may process connection/security metadata, and anything a person manually types into chat becomes part of the message. Show a clear pre-chat warning: do not enter Aadhaar, bank details, OTPs, phone numbers, certificate data, or other sensitive personal information. Where practical, detect/redact obvious sensitive patterns before forwarding.
- **Logging & Retention:** Do not log raw prompts or responses in application logs. Keep abuse logs to minimal metadata with a retention period. Before launch, review the then-current Google Gemini API terms, data-use/retention settings, and regional/legal requirements; make no blanket promise that Google or hosting providers retain no data.
- **Model & Quotas:** Default model ID for this revision is `gemini-3.8-flash`; Google lists it as stable as checked 2026-10-26 (https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash). Keep the ID configurable server-side and recheck availability, API requirements, prices, quotas, and terms at deployment. No free-tier quota or uptime is guaranteed. When unavailable, offer the local rule-based wizard and source links.

---

## 4. The 18 Requested Features Specification

### Feature 1: Bilingual Scheme Discovery & Directory (ದ್ವಿಭಾಷಾ ಯೋಜನೆಗಳ ಕೋಶ)
- **Feature ID:** `FEAT-01`
- **Description:** Fast, searchable catalog of all active Karnataka state and central welfare schemes categorized by sector (Agriculture, Pensions, Women & Child Development, Health, Education, Housing, Social Welfare).
- **Functional Requirements:**
  - Instant text search across scheme titles, keywords, and department names in both English and Kannada.
  - Sector filter chips (ಕೃಷಿ, ಪಿಂಚಣಿ, ಮಹಿಳಾ ಕಲ್ಯಾಣ, ಆರೋಗ್ಯ, ಶಿಕ್ಷಣ, ವಸತಿ).
  - Department filter dropdown (e.g., Revenue Dept, Agriculture Dept, Social Welfare).
  - Scheme cards showing: Bilingual title, sponsoring government badge (Karnataka / Central), key benefit summary, application deadline status, and last-verified date badge.
- **Acceptance Criteria:**
  - *Given* a user typing a search query in Kannada or English, *When* 2 or more characters are entered, *Then* matching schemes are displayed in < 100ms without page reload.
  - *Given* any scheme card rendered, *Then* it displays an official verification date badge (e.g., "ಪರಿಶೀಲಿಸಲಾಗಿದೆ: 15-Oct-2026").

---

### Feature 2: Step-by-Step Rule-Based Eligibility Calculator (ಅರ್ಹತಾ ಪರಿಶೀಲಕ)
- **Feature ID:** `FEAT-02`
- **Description:** Guided decision wizard assessing citizen eligibility across all cataloged schemes through a sequence of single-question screens.
- **Functional Requirements:**
  - Single-question-per-screen layout (Age, Gender, Social Category, Annual Income & Ration Card Type, Land Holding, Existing Pensions/Benefits, Special Conditions).
  - Runs client-side and does not transmit answers as part of eligibility evaluation. AI chat, feedback, account, and cloud-sync journeys have separate explicit data-transfer notices.
  - Outputs 3 buckets: "ಖಚಿತವಾಗಿ ಅರ್ಹರು" (Eligible), "ಷರತ್ತುಬದ್ಧ ಅರ್ಹರು" (Conditionally Eligible), and "ಅನರ್ಹರು" (Ineligible) with plain-language explanations.
- **Acceptance Criteria (source-gated; no unverified scheme thresholds):**
  - *Given* a scheme has not passed independent source review or `eligibility.verification_status != verified`, *Then* the calculator shows “not enough verified information” and does not label the citizen eligible/ineligible.
  - *Given* a scheme has a reviewed rule set, *When* the citizen answers each criterion, *Then* the deterministic local evaluator applies only that scheme's current approved data revision and can explain the rule/source used.
  - *Given* a rule has an unknown value or contradictory source, *Then* the result is inconclusive and the scheme is excluded from AI grounding until resolved.
  - Sandhya Suraksha and Gruha Lakshmi test thresholds must be added only after current primary orders and eligibility rules have been collected and independently reviewed.

---

### Feature 3: Voice Search & Speech Navigation with Typing Fallback (ಧ್ವನಿ ಹುಡುಕಾಟ)
- **Feature ID:** `FEAT-03`
- **Description:** Web Speech API integration allowing citizens to speak search queries or navigate using spoken Kannada or English.
- **Functional Requirements:**
  - Prominent microphone button (>= 48×48px) on search bar.
  - Dynamically configures recognition language to `kn-IN` or `en-IN`.
  - Visual pulsating recording indicator with Kannada prompt ("ದಯವಿಟ್ಟು ಮಾತನಾಡಿ...").
  - Graceful fallback: If Web Speech API is missing, hides microphone and highlights the text input without throwing script errors.
- **Acceptance Criteria:**
  - *Given* a supported browser, *When* user speaks "ರೈತರ ಯೋಜನೆಗಳು", *Then* recognition confidence > 0.6 populates the input and filters results within 1.5s of speech termination.

---

### Feature 4: Bilingual Audio Narrator / Text-to-Speech (ಯೋಜನೆ ವಿವರಣೆ ಆಡಿಯೋ)
- **Feature ID:** `FEAT-04`
- **Description:** On-demand audio playback reading aloud scheme summaries, benefits, eligibility requirements, and application procedures in natural Kannada.
- **Functional Requirements:**
  - "ಆಡಿಯೋ ಕೇಳಿ" (Listen) button on scheme detail pages.
  - Leverages Web Speech Synthesis API (`window.speechSynthesis`) at 0.85x speed for elderly comprehension.
  - Fallback to pre-rendered compressed Opus audio files (`assets/audio/<scheme-slug>-kn.opus`) when operating systems lack native Kannada synthesis voices.
- **Acceptance Criteria:**
  - *Given* user taps Listen, *When* audio plays, *Then* button toggles to "ವಿರಾಮ" (Pause) and audio playback is clearly audible without stuttering.

---

### Feature 5: Interactive Document Checklist & Readiness Guide (ದಾಖಲೆಗಳ ಪರಿಶೀಲನಾ ಪಟ್ಟಿ)
- **Feature ID:** `FEAT-05`
- **Description:** Scheme-specific checklist of official documents specifying issuing authorities, validity rules, and readiness tracking.
- **Functional Requirements:**
  - Displays bilingual document names, issuing authority, and mandatory vs optional badges.
  - Interactive checkboxes ("ನನ್ನಲ್ಲಿದೆ") and readiness meter (e.g., "75% ಸಿದ್ಧವಾಗಿದೆ").
  - Anonymous users: state saved in `localStorage`. Authenticated users: state synced to Supabase `user_checklists`.
- **Acceptance Criteria:**
  - *Given* user checks 3 out of 4 documents, *When* browser is closed and reopened offline, *Then* the 3 checked states remain preserved.

---

### Feature 6: Gram Panchayat & Seva Kendra Locator (ಗ್ರಾಮ ಪಂಚಾಯತಿ / ಸೇವಾ ಕೇಂದ್ರ ಶೋಧಕ)
- **Feature ID:** `FEAT-06`
- **Description:** Offline-capable directory of official service access points across Karnataka's 31 districts, covering Grama One, Seva Sindhu Kendras, Bapuji Seva Kendras, and Karnataka One centres.
- **Functional Requirements:**
  - Cascading dropdowns: District -> Taluk -> Gram Panchayat.
  - Displays: Centre Name, Operator Phone (`tel:` link), Full Address in Kannada/English, Working Hours, and Centre Type.
  - Optional "ನನ್ನ ಹತ್ತಿರದ ಕೇಂದ್ರ" (Near Me) geolocation sorting using HTML5 Geolocation API.
- **Acceptance Criteria:**
  - *Given* District and Taluk selection, *Then* matching centres display in < 50ms using cached lookup tables.

---

### Feature 7: Offline-First PWA & Low-Bandwidth Mode (ಆಫ್‌ಲೈನ್ ಮತ್ತು ಕಡಿಮೆ ಇಂಟರ್ನೆಟ್ ಸೌಲಭ್ಯ)
- **Feature ID:** `FEAT-07`
- **Description:** Progressive Web App with Service Worker caching ensuring that once opened, core schemes, checklists, and guides function completely without an internet connection.
- **Functional Requirements:**
  - Web App Manifest (`manifest.json`) for "Add to Home Screen".
  - Service Worker (`sw.js`) implementing Cache-First for app shell and Stale-While-Revalidate for `/data/schemes.json`.
  - Top offline indicator banner: "ನೀವು ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ - ಉಳಿಸಿದ ಮಾಹಿತಿ ಲಭ್ಯವಿದೆ".
  - Initial uncompressed bundle strictly < 105 KB.
- **Acceptance Criteria:**
  - *Given* device in airplane mode, *When* user navigates between home, catalog, and eligibility wizard, *Then* all views render without browser errors.

---

### Feature 8: Direct Official Application Portal Links & Deeplinking (ಅಧಿಕೃತ ಅರ್ಜಿ ಲಿಂಕ್‌ಗಳು)
- **Feature ID:** `FEAT-08`
- **Description:** Verified direct links to official government application portals (Seva Sindhu, Bhoomi, Samrakshane, Kutumba, SSP) with explicit security modals.
- **Functional Requirements:**
  - Prominent "ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ" (Apply on Official Portal) button.
  - Interstitial Security Modal warning citizens they are navigating to an external `.gov.in` domain and reminding them never to disclose bank passwords.
  - Outbound link opens in new tab with `target="_blank"` and `rel="noopener noreferrer"`.
- **Acceptance Criteria:**
  - *Given* any outbound link, *When* inspected, *Then* domain must match approved government domains (`.gov.in`, `.nic.in`, or verified state domains).

---

### Feature 9: Visual & Iconographic Application Roadmap (ಹಂತ-ಹಂತದ ಅರ್ಜಿ ಮಾರ್ಗದರ್ಶಿ)
- **Feature ID:** `FEAT-09`
- **Description:** Visual process flowchart depicting the lifecycle of an application from preparation to cash transfer, setting realistic timeline expectations.
- **Functional Requirements:**
  - Render the exact application steps for the selected scheme from its reviewed record. Do not assume every scheme uses Grama One, a Village Accountant, Tahsildar approval, or DBT; omit unsupported steps.
  - High-contrast visual icons for each milestone.
  - Shows a statutory processing timeframe only when the specific service is covered and the applicable official schedule has been reviewed; otherwise displays “Timeframe not verified”.
- **Acceptance Criteria:**
  - *Given* a scheme detail view, *Then* the roadmap displays the verified service-specific statutory timeframe and its source, or states that the timeframe is not verified.

---

### Feature 10: Emergency Helplines & Grievance Directory (ತುರ್ತು ಸಹಾಯವಾಣಿ ಮತ್ತು ದೂರು ಪರಿಹಾರ)
- **Feature ID:** `FEAT-10`
- **Description:** One-tap dialable official toll-free helpline numbers and grievance filing instructions for Karnataka welfare services.
- **Functional Requirements:**
  - One-tap `tel:` links only for helplines whose number, service name, jurisdiction, and current status have been verified against an authoritative source. Record source and verification date for every number; unverified candidates must not be shown as verified contacts.
  - Plain-language guide on filing grievances via the Karnataka Janaspandana (IPGRS) portal.
- **Acceptance Criteria:**
  - *Given* user taps any helpline card on mobile, *Then* native phone dialer opens with number pre-filled.

---

### Feature 11: Downloadable / Printable Visual Scheme Summary Cards (ಮುದ್ರಿಸಬಹುದಾದ ಯೋಜನೆ ಕಾರ್ಡ್‌ಗಳು)
- **Feature ID:** `FEAT-11`
- **Description:** High-contrast one-page printable summaries designed for black-and-white thermal or laser printing at rural cyber kiosks and village offices.
- **Functional Requirements:**
  - "ಪ್ರಿಂಟ್ / ಪಿಡಿಎಫ್ ಡೌನ್‌ಲೋಡ್" button.
  - Dedicated `@media print` CSS: Strips navigation, buttons, and backgrounds; formats content onto exactly 1 physical A4 page.
- **Acceptance Criteria:**
  - *Given* print dialog opened, *Then* page count is exactly 1, margins are 10mm, and text size is >= 12pt.

---

### Feature 12: Community Facilitator / CSC Operator Assist Mode (ಗ್ರಾಮ ಮಿತ್ರ ಮೋಡ್)
- **Feature ID:** `FEAT-12`
- **Description:** Rapid evaluation mode for village youth, Anganwadi workers, and CSC operators assisting multiple villagers in succession.
- **Functional Requirements:**
  - Condensed single-screen eligibility input matrix.
  - One-tap "ಹೊಸ ಫಲಾನುಭವಿ" (Next Beneficiary) reset button that clears form state in < 50ms without asset reloading.
  - Combined checklist generator for up to 3 schemes simultaneously.
- **Acceptance Criteria:**
  - *Given* Facilitator Mode active, *When* Next Beneficiary is tapped, *Then* all fields clear and focus resets to first field.

---

### Feature 13: Scheme Deadline & Renewal Alerts / Timeline Tracker (ಅರ್ಜಿ ಸಲ್ಲಿಕೆ ಗಡುವು ಮಾಹಿತಿ)
- **Feature ID:** `FEAT-13`
- **Description:** Transparent timeline of seasonal application windows, ongoing deadlines, and periodic renewal obligations.
- **Functional Requirements:**
  - Urgency badges: "ಯಾವಾಗಲೂ ಲಭ್ಯ" (Ongoing), "ಗಡುವು ಸಮೀಪಿಸಿದೆ" (Closing Soon with date), "ನವೀಕರಣ ಅವಶ್ಯಕ" (Renewal Required - e.g., Jeevan Pramaan in November).
  - Expired schemes display disabled apply button with explanatory note.
- **Acceptance Criteria:**
  - *Given* an expired scheme deadline, *Then* card is badged "ಅರ್ಜಿ ಸಲ್ಲಿಕೆ ಮುಕ್ತಾಯಗೊಂಡಿದೆ" and apply button is disabled.

---

### Feature 14: Scam Prevention & Anti-Bribery Safety Advisories (ವಂಚನೆ ತಡೆ ಮತ್ತು ಜಾಗೃತಿ ಎಚ್ಚರಿಕೆಗಳು)
- **Feature ID:** `FEAT-14`
- **Description:** High-visibility anti-fraud warnings educating rural citizens about unverified fee claims, fake links, and pressure tactics. GramKalyan is an independent civic-tech information service, not a government website; never describe it as an official government portal or imply government affiliation.
- **Functional Requirements:**
  - Prominent fee panel shows the verified current fee for the specific scheme and route with a source/date, or states “Fee not verified”. Do not make universal free-online or ₹20–₹40 Grama One claims.
  - Anti-scam advisory: never share OTPs with callers, agents, or another person; enter an OTP only on a verified official portal during an expected authentication flow. Verify helplines from official sources before publishing.
- **Acceptance Criteria:**
  - *Given* any scheme detail page, *Then* the fee panel is visible without scrolling on standard mobile screens and either cites a current verified fee source or clearly states that the fee is not verified.

---

### Feature 15: WhatsApp / SMS Friendly Shareable Summaries (ಸುಲಭ ಹಂಚಿಕೆ)
- **Feature ID:** `FEAT-15`
- **Description:** Generates cleanly formatted Kannada text messages ready to share via WhatsApp or SMS to family members or village groups.
- **Functional Requirements:**
  - WhatsApp share button using `https://api.whatsapp.com/send?text=...`.
  - SMS share button using `sms:?body=...`.
  - Structured text under 500 characters including scheme title, benefits, checklist, and Grama One advice.
- **Acceptance Criteria:**
  - *Given* user taps WhatsApp share, *When* messaging app opens, *Then* text body contains properly encoded Kannada bullet points without broken characters.

---

### Feature 16: Cloud User Profiles, Cross-Device Sync & Account Deletion (ಕ್ಲೌಡ್ ಪ್ರೊಫೈಲ್ ಮತ್ತು ಡೇಟಾ ಸಿಂಕ್)
- **Feature ID:** `FEAT-16`
- **Description:** Voluntary cloud user account system providing cross-device synchronization of saved schemes and checklists, self-service password recovery, and permanent account deletion under the DPDP Act 2023.
- **Functional Requirements:**
  - **Voluntary Registration & Sign-In:** Email + password authentication powered by Supabase Auth. Core browsing, local eligibility evaluation, and checklists are available without an account; features requiring network services must explain their connectivity and data-transfer needs.
  - **Automatic Profile Trigger:** PostgreSQL trigger automatically inserts into `user_profiles` upon `auth.users` creation with default notification settings.
  - **Cross-Device Sync:** Syncs bookmarks (`saved_schemes`) and checklist tick marks (`user_checklists`) across mobile and desktop.
  - **Guest-to-Cloud Merge:** If a user checks documents anonymously and subsequently signs in, local checklist states are merged automatically into their cloud account.
  - **Password Self-Recovery:** "ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿರಾ?" (Forgot password) flow sends a secure, time-limited single-use reset link to the user's registered email via Supabase Auth.
  - **Self-Service Account Deletion (Right to Erasure):** "ನನ್ನ ಖಾತೆ ಅಳಿಸಿ" (Delete Account) button with secondary confirmation. Immediately invokes `delete-user-account` Edge Function, cascading deletion of user profile, saved schemes, checklist states, and push subscriptions.
- **Acceptance Criteria:**
  - *Given* an anonymous user with 3 saved checklists, *When* they log into their account, *Then* local checklist items merge with cloud checklist items without data loss.
  - *Given* a valid confirmed deletion request, *When* the server-side deletion operation completes, *Then* the Auth account and all user-linked records including reminders, push subscriptions, and notification delivery records are deleted or explicitly documented as retained under an applicable exception. No fixed sub-second completion promise is made.

---

### Feature 17: Opt-In Multi-Channel Reminders [In-Site, Email, Browser Push] (ಜ್ಞಾಪನೆಗಳು ಮತ್ತು ಎಚ್ಚರಿಕೆಗಳು)
- **Feature ID:** `FEAT-17`
- **Description:** Multi-channel notification engine alerting citizens to approaching deadlines, seasonal agricultural application windows, and annual pension life certificate renewals.
- **Functional Requirements:**
  - **Granular Notification Preferences:**
    - `notify_email_deadlines` / `notify_email_renewals` (default **false**, require explicit email opt-in and verified email)
    - `notify_push_deadlines` / `notify_push_renewals` (default **false**, require explicit opt-in, browser permission, and valid subscription)
    - `notify_in_site` (in-site notification bell; may be enabled by default)
  - **Delivery Channels:**
    - In-Site: Notification badge on header showing pending reminders for saved schemes. Works for both guests (via `localStorage`) and signed-in users.
    - Scheduler: `process-reminders` runs at a documented server schedule, computes due windows in Asia/Kolkata, and uses idempotency keys plus per-channel delivery status/retries. A run at 04:00 UTC is a starting target, not a verified deployment.
    - Transactional Email: Provider-agnostic adapter requiring `EMAIL_PROVIDER`, `EMAIL_FROM`, secret `EMAIL_API_KEY`, verified sending domain, SPF/DKIM/DMARC, bounce/complaint handling, and unsubscribe behavior where applicable. Choose the vendor and confirm current pricing before enablement.
    - Browser Web Push: W3C Push API / Notification API with server-side VAPID keys and user-owned `push_subscriptions`; keys must never be exposed in client JavaScript except the public VAPID key.
- **Acceptance Criteria:**
  - *Given* user opts into Browser Push, *When* notification permission is granted, *Then* subscription endpoint and keys are saved in `push_subscriptions`.
  - *Given* an unauthenticated guest, *Then* in-site reminders function via client-side date checks against local saved schemes.

---

### Feature 18: Grounded Gemini AI Scheme Assistant & Source Monitor with Four-Eyes Review (ಜೆಮಿನಿ ಎಐ ಸಹಾಯಕ ಮತ್ತು ಅಧಿಕೃತ ಮೂಲಗಳ ನಿಗಾ)
- **Feature ID:** `FEAT-18`
- **Description:** Conversational bilingual AI assistant (Grama Mitra AI) grounded strictly in reviewed scheme database facts, paired with an automated official-source crawler and hardened four-eyes administrative review queue.
- **Functional Requirements:**
  - **Grounded Conversational AI (Google Gemini 3.8 Flash via backend proxy, configurable):**
    - Citizens ask questions in conversational Kannada or English.
    - Client calls Supabase Edge Function `chat-gemini`, which pulls verified scheme context from the database and constructs an XML-bounded grounding prompt.
    - Zero Hallucination Guardrail: If query information is not in the verified database, the assistant explicitly replies: *"ಕ್ಷಮಿಸಿ, ಈ ಬಗ್ಗೆ ಅಧಿಕೃತ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹತ್ತಿರದ ಗ್ರಾಮ ಒನ್ ಕೇಂದ್ರಕ್ಕೆ ಭೇಟಿ ನೀಡಿ"* (Sorry, verified information is not available for this; please visit Grama One).
    - Assistant provides source citations and any relevant Government Order/circular identifiers present in the verified record; it must never fabricate a citation or reference number.
    - Gemini API key is strictly stored in backend Supabase secrets; never exposed to frontend.
    - Persistent Rate Limiting: Backed by `rate_limit_entries` table in PostgreSQL to prevent bypass across Edge Function restarts.
  - **Automated Official-Source Monitor with URL Protections:**
    - Scheduled Edge Function `monitor-official-sources` checks state portal endpoints (Seva Sindhu, NadaKacheri, SSP) for changes or broken links.
    - Crawler URL Protection: Only curated, pre-approved exact hosts are permitted over HTTPS. Validate DNS results and every redirect; reject private, reserved, loopback, link-local, multicast, and IPv4-mapped IPv6 addresses; cap redirects, timeouts, response bytes and content types. A wildcard or suffix check alone is insufficient.
    - Detected changes or new circulars are logged in `source_change_alerts` with diffs and queued for human review. External web changes **never** go live automatically.
  - **Hardened Four-Eyes Publication Review Queue:**
    - Scheme publication requires secondary reviewer sign-off.
    - Trigger verifies the actual authenticated reviewer and role (`reviewer` / `admin`).
    - Reviewer ID spoofing is prevented: `approved_by_reviewer_id` is derived from `auth.uid()`, not client input.
    - Fresh Review Requirement: Any edit to published scheme content automatically reverts its status to `in_review` and clears `approved_by_reviewer_id`, requiring fresh independent review before re-publication.
  - **Static Catalog Publishing Pipeline:**
    - When a scheme transitions to `published`, an automated webhook/workflow exports verified schemes to `/data/schemes.json` on Cloudflare Pages.
- **Acceptance Criteria:**
  - *Given* a query asking for an un-cataloged benefit, *Then* Gemini assistant explicitly refuses to speculate and directs user to official helplines.
  - *Given* an attempt by a creator to self-approve, or an attempt to modify published scheme content without fresh review, *Then* the database trigger blocks the transaction with an error.

---

## 5. Bilingual System & Karnataka Administrative Terms

All UI strings and administrative terminology adhere strictly to reviewed natural Kannada phrasing:

| English Administrative Term | Recommended Natural Kannada | Prohibited Mechanical Translation |
|:---|:---|:---|
| Welfare Scheme | ಸರ್ಕಾರಿ ಕಲ್ಯಾಣ ಯೋಜನೆ | ಕ್ಷೇಮಾಭಿವೃದ್ಧಿ ಯೋಜನೆ |
| Eligibility Check | ಅರ್ಹತಾ ಪರಿಶೀಲನೆ | ಯೋಗ್ಯತಾ ತಪಾಸಣೆ |
| Document Checklist | ಬೇಕಾಗುವ ದಾಖಲೆಗಳ ಪಟ್ಟಿ | ಕಾಗದಪತ್ರ ಪರಿಶೀಲನಾ ಪಟ್ಟಿ |
| Cloud Profile | ಬಳಕೆದಾರರ ಪ್ರೊಫೈಲ್ | ಮೋಡದ ಪ್ರೊಫೈಲ್ |
| Delete Account | ನನ್ನ ಖಾತೆ ಮತ್ತು ಡೇಟಾ ಅಳಿಸಿ | ಖಾತೆ ರದ್ದು |
| Reminder Alerts | ಜ್ಞಾಪನೆಗಳು ಮತ್ತು ಎಚ್ಚರಿಕೆಗಳು | ಸ್ಮಾರಕಗಳು |
| AI Assistant | ಗ್ರಾಮ ಮಿತ್ರ ಎಐ ಸಹಾಯಕ | ಕೃತಕ ಬುದ್ಧಿಮತ್ತೆ ರೋಬೋಟ್ |
| Grama One Centre | ಗ್ರಾಮ ಒನ್ ಸೇವಾ ಕೇಂದ್ರ | ಹಳ್ಳಿ ಒಂದು ಆಫೀಸ್ |
| Verified Government Source | ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಆದೇಶದಿಂದ ದೃಢೀಕರಿಸಲಾಗಿದೆ | ಸರಕಾರಿ ಪುರಾವೆ |
| Statutory Fee | ಸರ್ಕಾರಿ ನಿಗದಿತ ಶುಲ್ಕ (ಸಕಾಲ) | ಕಡ್ಡಾಯ ಲಂಚ |

---

## 6. Accessibility & Performance Benchmarks

1. **Touch Targets:** Minimum 48×48 CSS pixels with at least 8px spacing between targets.
2. **Typography Hierarchy:**
   - Body text: >= 18px (>= 1.125rem), line-height 1.6 (prevents clipped Kannada diacritics).
   - Headings (H1): 28px–34px bold.
   - High Contrast Mode: Contrast ratio strictly >= 7.0:1 (black `#000000` with yellow `#FFD700`).
3. **Performance Budget:**
   - Total uncompressed initial page weight: < 105 KB (HTML + CSS + modular JS + vector SVGs).
   - Core page load time on simulated slow 2G (150 kbps, 800ms RTT): < 2.8 seconds.
   - PWA cache footprint: < 4 MB total storage.
