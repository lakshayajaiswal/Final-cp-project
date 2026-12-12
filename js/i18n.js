/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Localization Engine (i18n)
 * Ultra-lightweight, zero-build, client-side translation engine.
 * Supports Kannada (kn) and English (en) with instant DOM updates.
 */

const translations = {
  kn: {
    // Top banner & branding
    "top.disclaimer": "ಗ್ರಾಮ ಕಲ್ಯಾಣವು ನಾಗರಿಕರ ಮಾಹಿತಿ ಸೇವಾ ಪೋರ್ಟಲ್ ಆಗಿದ್ದು, ಯಾವುದೇ ಅಧಿಕೃತ ಸರ್ಕಾರಿ ವೆಬ್‌ಸೈಟ್ ಅಲ್ಲ. ಅಧಿಕೃತ ಮಾಹಿತಿ ಪೋರ್ಟಲ್‌ಗಳಿಗೆ ಮಾತ್ರ ಸಂಪರ್ಕಿಸುತ್ತದೆ.",
    "brand.title": "ಗ್ರಾಮ ಕಲ್ಯಾಣ",
    "brand.subtitle": "ಕರ್ನಾಟಕ ಸರ್ಕಾರದ ಯೋಜನೆಗಳ ಮಾಹಿತಿ ಕೋಶ",
    "skip.link": "ಮುಖ್ಯ ವಿಷಯಕ್ಕೆ ತೆರಳಿ",

    // Navigation
    "nav.home": "ಮುಖಪುಟ",
    "nav.schemes": "ಎಲ್ಲಾ ಯೋಜನೆಗಳು",
    "nav.eligibility": "ಅರ್ಹತಾ ಪರಿಶೀಲಕ",
    "nav.facilitator": "ಗ್ರಾಮ ಮಿತ್ರ ಮೋಡ್",
    "nav.centers": "ಸೇವಾ ಕೇಂದ್ರಗಳು",
    "nav.helplines": "ಸಹಾಯವಾಣಿಗಳು",
    "nav.profile": "ನನ್ನ ಖಾತೆ",

    // Language toggle
    "lang.toggle": "English",
    "lang.label": "ಭಾಷೆ ಬದಲಾಯಿಸಿ",

    // Accessibility
    "a11y.contrast": "ಹೆಚ್ಚಿನ ಕಾಂಟ್ರಾಸ್ಟ್",
    "a11y.font_size": "ದೊಡ್ಡ ಅಕ್ಷರಗಳು",

    // Offline banner
    "offline.notice": "⚠️ ನೀವು ಪ್ರಸ್ತುತ ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ. ಉಳಿಸಲಾದ ಮಾಹಿತಿ ಮತ್ತು ಯೋಜನೆಗಳು ಲಭ್ಯವಿವೆ.",

    // Hero section
    "hero.title": "ಗ್ರಾಮೀಣ ಕರ್ನಾಟಕದ ಕಲ್ಯಾಣ ಯೋಜನೆಗಳು",
    "hero.subtitle": "ರೈತರು, ಹಿರಿಯ ನಾಗರಿಕರು ಮತ್ತು ಗ್ರಾಮೀಣ ಕುಟುಂಬಗಳಿಗೆ ಸರ್ಕಾರದ ಯೋಜನೆಗಳು, ಅರ್ಹತೆ ಮತ್ತು ಅರ್ಜಿ ಮಾಹಿತಿಯನ್ನು ಸುಲಭ ಕನ್ನಡದಲ್ಲಿ ತಿಳಿಯಿರಿ.",
    "hero.badge_updated": "ಕರ್ನಾಟಕ ರಾಜ್ಯ ಮತ್ತು ಕೇಂದ್ರ ಸರ್ಕಾರದ ಯೋಜನೆಗಳು",
    "hero.cta_wizard": "ಅರ್ಹತಾ ಪರಿಶೀಲಕ ಪ್ರಾರಂಭಿಸಿ →",
    "hero.cta_meta": "೨ ನಿಮಿಷ · ಲಾಗಿನ್ ಅಗತ್ಯವಿಲ್ಲ",
    "hero.coverage_title": "ಕರ್ನಾಟಕ ನಾಗರಿಕ ವ್ಯಾಪ್ತಿ",
    "hero.official_badge": "✓ ಅಧಿಕೃತ ಮೂಲಗಳು",
    "hero.stat_schemes_label": "ಪರಿಶೀಲಿಸಿದ ಯೋಜನೆಗಳು",
    "hero.stat_districts_label": "ಜಿಲ್ಲೆಗಳ ವ್ಯಾಪ್ತಿ",
    "hero.stat_centers_label": "ಸೇವಾ ಕೇಂದ್ರಗಳು",
    "hero.stat_helplines_label": "ಉಚಿತ ಸಹಾಯವಾಣಿಗಳು",
    "hero.coverage_note": "ಎಲ್ಲಾ ಯೋಜನಾ ವಿವರಗಳನ್ನು ಸೇವಾ ಸಿಂಧು, ಕರ್ನಾಟಕ ಗೆಜೆಟ್ ಮತ್ತು ಅಧಿಕೃತ ಇಲಾಖಾ ಸುತ್ತೋಲೆಗಳಿಂದ ಪರಿಶೀಲಿಸಲಾಗಿದೆ.",
    
    // Search & Filters
    "search.placeholder": "ಯೋಜನೆಯ ಹೆಸರು ಅಥವಾ ಇಲಾಖೆ ಹುಡುಕಿ...",
    "search.voice_prompt": "ದಯವಿಟ್ಟು ಮಾತನಾಡಿ...",
    "search.clear": "ಅಳಿಸಿ",
    "search.submit": "ಹುಡುಕಿ",
    "search.voice_aria": "ಧ್ವನಿ ಹುಡುಕಾಟ",
    "filter.all": "ಎಲ್ಲಾ ಯೋಜನೆಗಳು",
    "filter.agri": "ಕೃಷಿ & ರೈತರು",
    "filter.pension": "ಪಿಂಚಣಿ & ವೃದ್ಧಾಪ್ಯ",
    "filter.women": "ಮಹಿಳಾ & ಮಕ್ಕಳ ಕಲ್ಯಾಣ",
    "filter.housing": "ವಸತಿ & ನೈರ್ಮಲ್ಯ",
    "filter.employment": "ಉದ್ಯೋಗ, ಕುಶಲಕರ್ಮಿ & ಸಾಲ",
    "filter.social": "ಸಮಾಜ ಕಲ್ಯಾಣ & ದಿವ್ಯಾಂಗ",
    "filter.energy": "ವಿದ್ಯುತ್ & ಅನಿಲ",
    "filter.food": "ಆಹಾರ & ಪಡಿತರ",
    "filter.youth": "ಯುವಜನ & ಶಿಕ್ಷಣ",
    "filter.transport": "ಸಾರಿಗೆ",
    "filter.health": "ಆರೋಗ್ಯ & ವಿಮೆ",
    "filter.dept_all": "ಎಲ್ಲಾ ಇಲಾಖೆಗಳು",
    "filter.dept_label": "ಇಲಾಖೆಯ ಪ್ರಕಾರ ಫಿಲ್ಟರ್ ಮಾಡಿ:",
    "filter.category_heading": "ವರ್ಗ ಮತ್ತು ಇಲಾಖೆಯ ಪ್ರಕಾರ ಹುಡುಕಿ",
    "filter.dept_short": "ಇಲಾಖೆ:",
    "filter.govt_all": "ಎಲ್ಲಾ ಸರ್ಕಾರಗಳು",
    "filter.govt_central": "ಕೇಂದ್ರ ಸರ್ಕಾರ",
    "filter.govt_state": "ಕರ್ನಾಟಕ ರಾಜ್ಯ",
    "filter.who_label": "ನೀವು ಯಾರು?",
    "persona.all": "ಎಲ್ಲಾ ನಾಗರಿಕರು",
    "persona.farmers": "🌾 ರೈತರು",
    "persona.women": "👩 ಮಹಿಳೆಯರು",
    "persona.students": "🎓 ವಿದ್ಯಾರ್ಥಿಗಳು",
    "persona.seniors": "👴 ಹಿರಿಯ ನಾಗರಿಕರು",
    "persona.workers": "🛠️ ಕಾರ್ಮಿಕರು",
    "persona.disability": "♿ ದಿವ್ಯಾಂಗರು",
    "persona.entrepreneurs": "💼 ಉದ್ಯಮಿಗಳು",

    // Badges & Statuses
    "badge.karnataka": "ಕರ್ನಾಟಕ ರಾಜ್ಯ",
    "badge.central": "ಕೇಂದ್ರ ಸರ್ಕಾರ",
    "badge.centrally_sponsored": "ಕೇಂದ್ರ ಪ್ರಾಯೋಜಿತ",
    "badge.verified": "ಪರಿಶೀಲಿಸಲಾಗಿದೆ",
    "badge.draft": "ಕರಡು ಮಾಹಿತಿ (ಪರಿಶೀಲನೆ ಬಾಕಿ)",
    "badge.mandatory": "ಕಡ್ಡಾಯ ದಾಖಲೆ",
    "badge.optional": "ಐಚ್ಛಿಕ ದಾಖಲೆ",

    // Scheme Card Labels
    "card.benefit_label": "ಪ್ರಮುಖ ಸೌಲಭ್ಯ:",
    "card.view_detail": "ಸಂಪೂರ್ಣ ವಿವರ ನೋಡಿ",
    "card.apply_portal": "ಅಧಿಕೃತ ಅರ್ಜಿ ಲಿಂಕ್",
    "card.verified_on": "ಪರಿಶೀಲಿಸಿದ ದಿನಾಂಕ:",
    "card.not_found": "ಯಾವುದೇ ಯೋಜನೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ಬೇರೆ ಪದವನ್ನು ಹುಡುಕಿ.",

    // Detail Page
    "detail.back": "← ಎಲ್ಲಾ ಯೋಜನೆಗಳಿಗೆ ಹಿಂತಿರುಗಿ",
    "detail.department": "ಸಂಬಂಧಪಟ್ಟ ಇಲಾಖೆ:",
    "detail.about": "ಯೋಜನೆಯ ಸಂಕ್ಷಿಪ್ತ ವಿವರ",
    "detail.benefits": "ದೊರೆಯುವ ಸೌಲಭ್ಯಗಳು",
    "detail.eligibility": "ಅರ್ಹತಾ ಮಾನದಂಡಗಳು",
    "detail.conditions": "ಅಗತ್ಯ ಷರತ್ತುಗಳು:",
    "detail.exclusions": "ಯಾರು ಅರ್ಹರಲ್ಲ (ಹೊರತುಪಡಿಸುವಿಕೆ):",
    "detail.documents": "ಅಗತ್ಯವಿರುವ ದಾಖಲೆಗಳ ಪಟ್ಟಿ",
    "detail.process": "ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಹಂತ-ಹಂತದ ವಿಧಾನ",
    "detail.fee_safety": "ಶುಲ್ಕ ಮತ್ತು ವಂಚನೆ ತಡೆ ಜಾಗೃತಿ",
    "detail.listen_audio": "🔊 ಆಡಿಯೋ ವಿವರಣೆ ಕೇಳಿ",
    "detail.pause_audio": "⏸️ ಆಡಿಯೋ ನಿಲ್ಲಿಸಿ",
    "detail.share_whatsapp": "📱 ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಹಂಚಿಕೊಳ್ಳಿ",
    "detail.share_sms": "✉️ ಎಸ್‌ಎಂಎಸ್‌ನಲ್ಲಿ ಕಳುಹಿಸಿ",
    "detail.print": "🖨️ ಪ್ರಿಂಟ್ / ಮುದ್ರಿಸಿ",

    // Safety and Scam warning
    "safety.heading": "ನಾಗರಿಕ ಜಾಗೃತಿ ಮತ್ತು ಭದ್ರತಾ ಮಾಹಿತಿ:",
    "safety.fee_unknown": "ಶುಲ್ಕ ಪರಿಶೀಲಿಸಲಾಗಿಲ್ಲ. ಅಧಿಕೃತ ಕೌಂಟರ್‌ನಲ್ಲಿ ಮಾತ್ರ ಶುಲ್ಕ ಪಾವತಿಸಿ ರಸೀದಿ ಪಡೆಯಿರಿ.",
    "safety.fee_verified": "ನಿಗದಿತ ಅಧಿಕೃತ ಶುಲ್ಕ: ₹",
    "safety.scam_warning": "ಯಾವುದೇ ವ್ಯಕ್ತಿ ಅಥವಾ ಬ್ರೋಕರ್ ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಖಾತೆ ಪಾಸ್‌ವರ್ಡ್ ಅಥವಾ ಓಟಿಪಿ ಕೇಳಿದರೆ ನೀಡಬೇಡಿ! ಗ್ರಾಮ ಕಲ್ಯಾಣ ಯಾವುದೇ ಗೌಪ್ಯ ದಾಖಲೆಗಳನ್ನು ಕೇಳುವುದಿಲ್ಲ.",

    // Interstitial Modal
    "modal.title": "ಬಾಹ್ಯ ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್‌ಗೆ ತೆರಳುತ್ತಿದ್ದೀರಿ",
    "modal.body": "ನೀವು ಈಗ ಕರ್ನಾಟಕ ಸರ್ಕಾರದ ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್‌ಗೆ ತೆರಳುತ್ತಿದ್ದೀರಿ. ಅಲ್ಲಿ ಮಾತ್ರ ನಿಮ್ಮ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ. ಯಾವುದೇ ಖಾಸಗಿ ವ್ಯಕ್ತಿಗಳಿಗೆ ಒಟಿಪಿ ನೀಡಬೇಡಿ.",
    "modal.proceed": "ಸರಿ, ಮುಂದುವರಿಯಿರಿ",
    "modal.cancel": "ರದ್ದುಮಾಡಿ",

    // Quick Action Cards on Home
    "quick.eligibility_title": "ಅರ್ಹತಾ ಪರಿಶೀಲಕ",
    "quick.eligibility_desc": "ನಿಮ್ಮ ವಯಸ್ಸು, ಕೃಷಿ ಭೂಮಿ, ಪಡಿತರ ಚೀಟಿ ನಮೂದಿಸಿ ನಿಮಗೆ ಸಿಗುವ ಯೋಜನೆಗಳನ್ನು ತಕ್ಷಣ ತಿಳಿಯಿರಿ.",
    "quick.eligibility_btn": "ಅರ್ಹತೆ ಪರೀಕ್ಷಿಸಿ",

    "quick.centers_title": "ಸೇವಾ ಕೇಂದ್ರ ಶೋಧಕ",
    "quick.centers_desc": "ನಿಮ್ಮ ಗ್ರಾಮ ಪಂಚಾಯತಿ ವ್ಯಾಪ್ತಿಯ ಗ್ರಾಮ ಒನ್, ಬಾಪೂಜಿ ಕೇಂದ್ರ ಮತ್ತು ಕರ್ನಾಟಕ ಒನ್ ಕೇಂದ್ರಗಳನ್ನು ಹುಡುಕಿ.",
    "quick.centers_btn": "ಕೇಂದ್ರ ಹುಡುಕಿ",

    "quick.helplines_title": "ತುರ್ತು ಸಹಾಯವಾಣಿ",
    "quick.helplines_desc": "ಸರ್ಕಾರಿ ಇಲಾಖೆಗಳು ಹಾಗೂ ಕುಂದುಕೊರತೆ ನಿವಾರಣಾ ಉಚಿತ ಸಹಾಯವಾಣಿ ಸಂಖ್ಯೆಗಳು.",
    "quick.helplines_btn": "ಸಹಾಯವಾಣಿ ಸಂಪರ್ಕಿಸಿ",

    // Eligibility Wizard (Phase 2)
    "wizard.title": "🎯 ಅರ್ಹತಾ ಪರಿಶೀಲಕ",
    "wizard.subtitle": "ಕೆಲವು ಸರಳ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ — ನಿಮಗೆ ಯಾವ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಸಿಗಬಹುದು ಎಂದು ತಿಳಿಯಿರಿ.",
    "wizard.privacy_note": "ನಿಮ್ಮ ಉತ್ತರಗಳು ನಿಮ್ಮ ಮೊಬೈಲ್‌ನಲ್ಲೇ ಉಳಿಯುತ್ತವೆ. ಯಾವುದೇ ಮಾಹಿತಿ ಇಂಟರ್ನೆಟ್‌ಗೆ ಕಳುಹಿಸಲಾಗುವುದಿಲ್ಲ.",
    "wizard.next": "ಮುಂದೆ →",
    "wizard.back": "← ಹಿಂದೆ",
    "wizard.see_results": "ಫಲಿತಾಂಶ ನೋಡಿ →",
    "wizard.loading": "ಲೋಡ್ ಆಗುತ್ತಿದೆ...",
    "wizard.step_initial": "ಹಂತ 1 / 9",
    "wizard.listen_aria": "ಪ್ರಶ್ನೆ ಕೇಳಿ",
    "wizard.restart": "🔄 ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
    "wizard.validate": "ದಯವಿಟ್ಟು ಒಂದು ಆಯ್ಕೆ ಮಾಡಿ ಮುಂದುವರಿಯಿರಿ.",
    "wizard.results_eligible": "ಖಚಿತವಾಗಿ ಅರ್ಹ ಯೋಜನೆಗಳು",
    "wizard.results_conditional": "ಷರತ್ತುಬದ್ಧ ಅರ್ಹ ಯೋಜನೆಗಳು",
    "wizard.results_ineligible": "ಅನರ್ಹ ಯೋಜನೆಗಳು",
    "wizard.results_unverified": "ಪರಿಶೀಲನೆ ಬಾಕಿ ಇರುವ ಯೋಜನೆಗಳು",
    "wizard.results_verify_note": "ಈ ಫಲಿತಾಂಶ ನಿಮ್ಮ ಉತ್ತರಗಳ ಆಧಾರದ ಮೇಲೆ ಮಾತ್ರ. ಅಧಿಕೃತ ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಮೊದಲು ಗ್ರಾಮ ಒನ್ ಕೇಂದ್ರದಲ್ಲಿ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.",

    // Checklist (Phase 2)
    "checklist.title": "ದಾಖಲೆಗಳ ಪರಿಶೀಲನಾ ಪಟ್ಟಿ",
    "checklist.hint": "ನಿಮ್ಮಲ್ಲಿರುವ ದಾಖಲೆಗಳನ್ನು ಗುರುತು ಮಾಡಿ. ಇದು ನಿಮ್ಮ ಮೊಬೈಲ್‌ನಲ್ಲೇ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಯುತ್ತದೆ.",
    "checklist.mandatory_warning": "ಕೆಳಗಿನ ಕಡ್ಡಾಯ ದಾಖಲೆಗಳು ಇನ್ನೂ ಗುರುತಾಗಿಲ್ಲ:",
    "checklist.score_label": "ಸಿದ್ಧತಾ ಸ್ಕೋರ್:",
    "checklist.ready": "ಸಿದ್ಧವಾಗಿದೆ",
    // Centers & Helplines (Phase 3)
    "centers.title": "ಸೇವಾ ಕೇಂದ್ರ ಶೋಧಕ",
    "centers.subtitle": "ನಿಮ್ಮ ಹತ್ತಿರದ ಗ್ರಾಮ ಒನ್, ಬಾಪೂಜಿ ಸೇವಾ ಕೇಂದ್ರ ಮತ್ತು ಸೇವಾ ಸಿಂಧು ಕೇಂದ್ರಗಳನ್ನು ಹುಡುಕಿ.",
    "centers.search_label": "ಕೇಂದ್ರ ಹುಡುಕಿ:",
    "centers.search_placeholder": "ಕೇಂದ್ರ, ಊರು, ಗ್ರಾಮ ಅಥವಾ ಪಿನ್‌ಕೋಡ್ ಹುಡುಕಿ...",
    "centers.filter_district": "ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ",
    "centers.filter_taluk": "ತಾಲೂಕು ಆಯ್ಕೆಮಾಡಿ",
    "centers.filter_panchayat": "ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಆಯ್ಕೆಮಾಡಿ",
    "centers.select_district_all": "-- ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು --",
    "centers.select_taluk_all": "-- ಎಲ್ಲಾ ತಾಲೂಕುಗಳು --",
    "centers.select_panchayat_all": "-- ಎಲ್ಲಾ ಪಂಚಾಯಿತಿಗಳು --",
    "centers.all_types": "ಎಲ್ಲಾ ಪ್ರಕಾರಗಳು",
    "centers.type_grama_one": "ಗ್ರಾಮ ಒನ್",
    "centers.type_bapuji": "ಬಾಪೂಜಿ ಸೇವಾ ಕೇಂದ್ರ",
    "centers.type_seva_sindhu": "ಸೇವಾ ಸಿಂಧು",
    "centers.type_karnataka_one": "ಕರ್ನಾಟಕ ಒನ್",
    "centers.found_count": "ಕೇಂದ್ರಗಳು ಲಭ್ಯವಿವೆ",
    "centers.no_results": "ಆಯ್ಕೆಮಾಡಿದ ಮಾನದಂಡಗಳಿಗೆ ಯಾವುದೇ ಕೇಂದ್ರಗಳು ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ಬೇರೆ ತಾಲೂಕು ಅಥವಾ ಶೋಧ ಪದ ಬಳಸಿ.",
    "centers.call_btn": "📞 ಕರೆ ಮಾಡಿ",
    "centers.directions_btn": "📍 ನಕ್ಷೆಯಲ್ಲಿ ನೋಡಿ",
    "centers.share_whatsapp": "📱 ವಾಟ್ಸಾಪ್",
    "centers.share_sms": "✉️ ಎಸ್‌ಎಂಎಸ್",
    "centers.hours": "ಕಾರ್ಯಾಚರಣೆ ಸಮಯ:",
    "centers.services_offered": "ಲಭ್ಯವಿರುವ ಸೇವೆಗಳು:",
    "centers.pincode": "ಪಿನ್‌ಕೋಡ್:",
    "centers.operator": "ಆಪರೇಟರ್:",
    "centers.reset_filters": "ಫಿಲ್ಟರ್ ತೆರವುಗೊಳಿಸಿ",

    "helplines.title": "ಅಧಿಕೃತ ತುರ್ತು & ಸಹಾಯವಾಣಿಗಳು",
    "helplines.subtitle": "ಕರ್ನಾಟಕ ಸರ್ಕಾರದ ಪರಿಶೀಲಿಸಿದ ಉಚಿತ ಟೋಲ್-ಫ್ರೀ ಸಂಖ್ಯೆಗಳು. ಒಂದು ಸ್ಪರ್ಶದಲ್ಲಿ ನೇರ ಕರೆ ಮಾಡಿ.",
    "helplines.call_now": "📞 ಉಚಿತ ಕರೆ ಮಾಡಿ",
    "helplines.verified_date": "ಪರಿಶೀಲಿಸಿದ ದಿನಾಂಕ:",
    "helplines.operating_hours": "ಸಮಯ:",
    "helplines.toll_free": "ಟೋಲ್-ಫ್ರೀ",
    "helplines.authority": "ಅಧಿಕೃತ ಸಂಸ್ಥೆ:",

    // Cloud Profiles & Feedback (Phase 4)
    "nav.profile": "ನನ್ನ ಖಾತೆ",
    "profile.title": "ನಾಗರಿಕ ಖಾತೆ & ಸೆಟ್ಟಿಂಗ್ಸ್",
    "profile.subtitle": "ನಿಮ್ಮ ಉಳಿಸಿದ ಯೋಜನೆಗಳು, ದಾಖಲೆಗಳ ಪಟ್ಟಿ ಮತ್ತು ಅಧಿಸೂಚನೆಗಳ ನಿರ್ವಹಣೆ.",
    "profile.auth_title": "ಲಾಗಿನ್ ಅಥವಾ ಹೊಸ ಖಾತೆ ತೆರೆಯಿರಿ",
    "profile.auth_subtitle": "ಗ್ರಾಮ ಕಲ್ಯಾಣವನ್ನು ಬಳಸಲು ಲಾಗಿನ್ ಕಡ್ಡಾಯವಲ್ಲ. ಆದರೆ ನಿಮ್ಮ ಉಳಿಸಿದ ಯೋಜನೆಗಳು ಮತ್ತು ದಾಖಲೆಗಳ ಸ್ಥಿತಿಯನ್ನು ಕ್ಲೌಡ್‌ನಲ್ಲಿ ಸಿಂಕ್ ಮಾಡಲು ಲಾಗಿನ್ ಮಾಡಬಹುದು.",
    "profile.login_tab": "ಲಾಗಿನ್",
    "profile.signup_tab": "ಹೊಸ ಖಾತೆ",
    "profile.forgot_tab": "ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿರಾ?",
    "profile.email_label": "ಇಮೇಲ್ ವಿಳಾಸ:",
    "profile.password_label": "ಪಾಸ್‌ವರ್ಡ್:",
    "profile.login_btn": "ಪ್ರವೇಶಿಸಿ",
    "profile.signup_btn": "ಖಾತೆ ರಚಿಸಿ",
    "profile.reset_btn": "ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಕಳುಹಿಸಿ",
    "profile.logout_btn": "ಲಾಗ್‌ಔಟ್ ಮಾಡಿ",
    "profile.signed_in_as": "ಲಾಗಿನ್ ಆಗಿರುವ ಖಾತೆ:",
    "profile.saved_schemes_heading": "ಉಳಿಸಿದ ಯೋಜನೆಗಳು",
    "profile.no_saved_schemes": "ನೀವು ಇನ್ನೂ ಯಾವುದೇ ಯೋಜನೆಗಳನ್ನು ಉಳಿಸಿಲ್ಲ.",
    "profile.checklist_sync_heading": "ದಾಖಲೆಗಳ ಪರಿಶೀಲನಾ ಪಟ್ಟಿ ಸಿಂಕ್",
    "profile.checklist_synced": "ನಿಮ್ಮ ಮೊಬೈಲ್‌ನ ಪರಿಶೀಲನಾ ಪಟ್ಟಿ ಯಶಸ್ವಿಯಾಗಿ ಕ್ಲೌಡ್‌ನೊಂದಿಗೆ ಸಿಂಕ್ ಆಗಿದೆ.",
    "profile.notifications_heading": "ಅಧಿಸೂಚನೆಗಳ ಆಯ್ಕೆ",
    "profile.notify_in_site": "ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲಿ ನೆನಪಿಸುವ ಸೂಚನೆಗಳು",
    "profile.notify_email": "ಅರ್ಜಿ ಕೊನೆ ದಿನಾಂಕಗಳ ಇಮೇಲ್ ಎಚ್ಚರಿಕೆ",
    "profile.notify_push": "ಮೊಬೈಲ್ ಪುಶ್ ಅಧಿಸೂಚನೆಗಳು",
    "profile.save_prefs_btn": "ಆಯ್ಕೆಗಳನ್ನು ಉಳಿಸಿ",
    "profile.enable_push_btn": "🔔 ಪುಶ್ ಅಧಿಸೂಚನೆ ಸಕ್ರಿಯಗೊಳಿಸಿ",
    "profile.danger_zone": "ಖಾತೆ ನಿರ್ವಹಣೆ (ಡಿಪಿಡಿಪಿ ಕಾಯ್ದೆ ೨೦೨೩)",
    "profile.danger_text": "ನಿಮ್ಮ ಗೌಪ್ಯತೆಯ ಹಕ್ಕು: ಯಾವುದೇ ಸಮಯದಲ್ಲಿ ನಿಮ್ಮ ಖಾತೆ ಮತ್ತು ಎಲ್ಲಾ ಸಂಬಂಧಿತ ಡೇಟಾವನ್ನು ಸಂಪೂರ್ಣವಾಗಿ ಅಳಿಸಬಹುದು.",
    "profile.delete_account_btn": "ಖಾತೆ ಮತ್ತು ಎಲ್ಲಾ ಡೇಟಾ ಅಳಿಸಿ",
    "profile.delete_confirm": "ಖಚಿತವೇ? ನಿಮ್ಮ ಎಲ್ಲಾ ಉಳಿಸಿದ ಯೋಜನೆಗಳು ಮತ್ತು ಸೆಟ್ಟಿಂಗ್‌ಗಳು ಶಾಶ್ವತವಾಗಿ ಅಳಿಸಲ್ಪಡುತ್ತವೆ.",
    "profile.feedback_btn": "📢 ದೋಷ ವರದಿ / ಪ್ರತಿಕ್ರಿಯೆ ನೀಡಿ",
    "profile.cloud_status_label": "☁️ ಕ್ಲೌಡ್ ಸಂಪರ್ಕ ಸ್ಥಿತಿ:",
    "profile.cloud_desc": "ಸಾಧನಗಳ ನಡುವೆ ಉಳಿಸಿದ ಯೋಜನೆಗಳು ಮತ್ತು ದಾಖಲೆಗಳನ್ನು ಸಿಂಕ್ ಮಾಡಲು ಲೈವ್ ಸುಪಾಬೇಸ್ ಪ್ರಾಜೆಕ್ಟ್ ವಿವರಗಳನ್ನು ಸೇರಿಸಿ, ಅಥವಾ ಆಫ್‌ಲೈನ್ ಡೆಮೊ ಮೋಡ್ ಬಳಸಿ.",
    "profile.cloud_url_label": "ಸುಪಾಬೇಸ್ ಪ್ರಾಜೆಕ್ಟ್ ಯುಆರ್‌ಎಲ್",
    "profile.cloud_key_label": "ಸುಪಾಬೇಸ್ ಸಾರ್ವಜನಿಕ ಕೀ",
    "profile.cloud_vapid_label": "ವೆಬ್ ಪುಶ್ ಸಾರ್ವಜನಿಕ ಕೀ (ಐಚ್ಛಿಕ)",
    "profile.cloud_connect_btn": "ಉಳಿಸಿ ಮತ್ತು ಸಂಪರ್ಕಿಸಿ",
    "profile.cloud_demo_btn": "ಡೆಮೊ ಮೋಡ್ ಬಳಸಿ",

    "feedback.title": "ವರದಿ ಮಾಡಿ / ಪ್ರತಿಕ್ರಿಯೆ ನೀಡಿ",
    "feedback.subtitle": "ಯಾವುದಾದರೂ ಮಾಹಿತಿ ತಪ್ಪಾಗಿದ್ದರೆ ಅಥವಾ ಬದಲಾಗಿದ್ದರೆ ದಯವಿಟ್ಟು ನಮಗೆ ತಿಳಿಸಿ.",
    "feedback.type_label": "ವರದಿಯ ಪ್ರಕಾರ:",
    "feedback.type_outdated": "ಹಳೆಯ / ಬದಲಾದ ಮಾಹಿತಿ",
    "feedback.type_broken": "ಕೆಲಸ ಮಾಡದ ಲಿಂಕ್",
    "feedback.type_suggest": "ಹೊಸ ಯೋಜನೆ ಸೇರಿಸಲು ಸಲಹೆ",
    "feedback.type_general": "ಸಾಮಾನ್ಯ ಪ್ರತಿಕ್ರಿಯೆ",
    "feedback.msg_label": "ವಿವರವಾದ ಸಂದೇಶ:",
    "feedback.msg_placeholder": "ವಿವರಗಳನ್ನು ಬರೆಯಿರಿ...",
    "feedback.phone_label": "ಸಂಪರ್ಕ ಸಂಖ್ಯೆ (ಐಚ್ಛಿಕ):",
    "feedback.phone_placeholder": "೧೦ ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ",
    "feedback.submit_btn": "ವರದಿ ಸಲ್ಲಿಸಿ",
    "feedback.cancel_btn": "ರದ್ದುಮಾಡಿ",

    // Page titles & section labels
    "title.home": "ಗ್ರಾಮ ಕಲ್ಯಾಣ — ಕರ್ನಾಟಕ ಸರ್ಕಾರದ ಯೋಜನೆಗಳು",
    "title.schemes": "ಎಲ್ಲಾ ಯೋಜನೆಗಳು — ಗ್ರಾಮ ಕಲ್ಯಾಣ",
    "title.detail": "ಯೋಜನೆಯ ವಿವರ — ಗ್ರಾಮ ಕಲ್ಯಾಣ",
    "title.eligibility": "ಅರ್ಹತಾ ಪರಿಶೀಲಕ — ಗ್ರಾಮ ಕಲ್ಯಾಣ",
    "title.facilitator": "ಗ್ರಾಮ ಮಿತ್ರ ಮೋಡ್ — ಗ್ರಾಮ ಕಲ್ಯಾಣ",
    "title.centers": "ಸೇವಾ ಕೇಂದ್ರ ಶೋಧಕ — ಗ್ರಾಮ ಕಲ್ಯಾಣ",
    "title.profile": "ನನ್ನ ಖಾತೆ — ಗ್ರಾಮ ಕಲ್ಯಾಣ",
    "home.services_heading": "ಗ್ರಾಮೀಣ ನಾಗರಿಕ ಸೇವೆಗಳು",
    "schemes.directory_title": "ಎಲ್ಲಾ ಯೋಜನೆಗಳು",

    // Facilitator Mode (Phase 5)
    "fac.title": "⚡ ಗ್ರಾಮ ಮಿತ್ರ ಮೋಡ್",
    "fac.subtitle": "ಗ್ರಾಮ ಒನ್ ಆಪರೇಟರ್‌ಗಳು ಮತ್ತು ಸೇವಕರಿಗಾಗಿ ತ್ವರಿತ ಒಂದೇ-ಪರದೆ ಅರ್ಹತಾ ಪರಿಶೀಲನೆ. ಎಲ್ಲಾ ಉತ್ತರಗಳು ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ ಉಳಿಯುತ್ತವೆ.",
    "fac.next_beneficiary": "🔄 ಹೊಸ ಫಲಾನುಭವಿ",
    "fac.gender": "ಲಿಂಗ",
    "fac.age": "ವಯಸ್ಸು",
    "fac.caste": "ಸಾಮಾಜಿಕ ವರ್ಗ",
    "fac.ration": "ಪಡಿತರ ಚೀಟಿ",
    "fac.income": "ವಾರ್ಷಿಕ ಆದಾಯ",
    "fac.land": "ಕೃಷಿ ಭೂಮಿ (ಎಕರೆ)",
    "fac.pension": "ಹಾಲಿ ಪಿಂಚಣಿ ಪಡೆಯುತ್ತಿದ್ದೀರಾ?",
    "fac.tax": "ಆದಾಯ ತೆರಿಗೆ ಪಾವತಿಸುತ್ತೀರಾ?",
    "fac.head": "ಕುಟುಂಬದ ಯಜಮಾನ/ಯಜಮಾನಿ?",
    "fac.evaluate_btn": "⚡ ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ",
    "fac.combined_title": "📋 ಸಂಯೋಜಿತ ದಾಖಲೆ ಪಟ್ಟಿ (ಗರಿಷ್ಠ ೩ ಯೋಜನೆಗಳು)",
    "fac.print_btn": "🖨️ ಪ್ರಿಂಟ್ ಸ್ಲಿಪ್",
    "fac.opt_female": "ಮಹಿಳೆ",
    "fac.opt_male": "ಪುರುಷ",
    "fac.opt_other": "ಇತರೆ",
    "fac.opt_obc": "ಇತರ ಹಿಂದುಳಿದ ವರ್ಗ",
    "fac.opt_sc": "ಪರಿಶಿಷ್ಟ ಜಾತಿ",
    "fac.opt_st": "ಪರಿಶಿಷ್ಟ ಪಂಗಡ",
    "fac.opt_general": "ಸಾಮಾನ್ಯ ವರ್ಗ",
    "fac.opt_minority": "ಅಲ್ಪಸಂಖ್ಯಾತ",
    "fac.opt_bpl": "ಬಡತನ ರೇಖೆ ಕೆಳಗಿನವರು (ಬಿಪಿಎಲ್)",
    "fac.opt_aay": "ಅಂತ್ಯೋದಯ",
    "fac.opt_apl": "ಬಡತನ ರೇಖೆ ಮೇಲಿನವರು (ಎಪಿಎಲ್)",
    "fac.opt_none": "ಇಲ್ಲ",
    "fac.opt_inc_50k": "₹೫೦,೦೦೦ ವರೆಗೆ",
    "fac.opt_inc_1l": "₹೫೦,೦೦೧ – ₹೧,೦೦,೦೦೦",
    "fac.opt_inc_2l": "₹೧,೦೦,೦೦೧ – ₹೨,೦೦,೦೦೦",
    "fac.opt_inc_5l": "₹೨,೦೦,೦೦೧ – ₹೫,೦೦,೦೦೦",
    "fac.opt_inc_gt5l": "₹೫,೦೦,೦೦೦ ಕ್ಕಿಂತ ಹೆಚ್ಚು",
    "fac.opt_land_0": "ಭೂಮಿ ಇಲ್ಲ / ೦ ಎಕರೆ",
    "fac.opt_land_2": "೨ ಎಕರೆ ಒಳಗೆ",
    "fac.opt_land_5": "೨.೦೧ – ೫ ಎಕರೆ",
    "fac.opt_land_10": "೫.೦೧ – ೧೦ ಎಕರೆ",
    "fac.opt_land_gt10": "೧೦ ಎಕರೆಗಿಂತ ಹೆಚ್ಚು",
    "fac.opt_no": "ಇಲ್ಲ",
    "fac.opt_yes": "ಹೌದು",

    // AI Chat Assistant (Phase 5)
    "chat.fab": "🤖 ಸಹಾಯಕ",
    "chat.title": "ಗ್ರಾಮ ಕಲ್ಯಾಣ ಸಹಾಯಕ",
    "chat.close": "ಮುಚ್ಚಿ",
    "chat.disclosure": "ಗಮನಿಸಿ: ಇದು ಪರಿಶೀಲಿಸಿದ ಗ್ರಾಮ ಕಲ್ಯಾಣ ಯೋಜನೆಗಳ ಆಧಾರದ ಮೇಲೆ ಮಾತ್ರ ಉತ್ತರಿಸುವ ಸ್ವಯಂಚಾಲಿತ ಸಹಾಯಕ. ಆಧಾರ್, ಬ್ಯಾಂಕ್ ಅಥವಾ ರಹಸ್ಯ ಸಂಖ್ಯೆಗಳನ್ನು ಟೈಪ್ ಮಾಡಬೇಡಿ.",
    "chat.welcome": "ನಮಸ್ಕಾರ! ಕರ್ನಾಟಕ ಕಲ್ಯಾಣ ಯೋಜನೆಗಳ ಬಗ್ಗೆ ನಿಮ್ಮ ಪ್ರಶ್ನೆಗಳನ್ನು ಇಲ್ಲಿ ಕೇಳಿ (ಉದಾ: ಗೃಹ ಲಕ್ಷ್ಮಿ, ಅನ್ನ ಭಾಗ್ಯ, ಪಿಎಂ ಕಿಸಾನ್).",
    "chat.placeholder": "ಯೋಜನೆ ಬಗ್ಗೆ ಪ್ರಶ್ನೆ ಕೇಳಿ...",
    "chat.send": "ಕಳುಹಿಸಿ",
    "chat.mic": "ಧ್ವನಿ",
    "chat.offline": "ನೀವು ಪ್ರಸ್ತುತ ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ. ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಅರ್ಹತಾ ಪರಿಶೀಲಕ ಅಥವಾ ಎಲ್ಲಾ ಯೋಜನೆಗಳನ್ನು ಬಳಸಿ.",
    "chat.thinking": "ಉತ್ತರವನ್ನು ಹುಡುಕಲಾಗುತ್ತಿದೆ...",

    // Footer
    "footer.about_title": "ಗ್ರಾಮ ಕಲ್ಯಾಣ ಬಗ್ಗೆ",
    "footer.about_text": "ಗ್ರಾಮೀಣ ಕರ್ನಾಟಕದ ನಾಗರಿಕರಿಗೆ ಸರ್ಕಾರದ ಸೌಲಭ್ಯಗಳು ಪಾರದರ್ಶಕವಾಗಿ ತಲುಪುವಂತೆ ಮಾಡಲು ರೂಪಿಸಲಾದ ಸ್ವತಂತ್ರ ನಾಗರಿಕ ಮಾಹಿತಿ ತಾಣ.",
    "footer.links_title": "ಮುಖ್ಯ ಕೊಂಡಿಗಳು",
    "footer.gov_title": "ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್‌ಗಳು",
    "footer.scheme_gruha": "ಗೃಹಲಕ್ಷ್ಮಿ ಯೋಜನೆ",
    "footer.scheme_sandhya": "ಸಂಧ್ಯಾ ಸುರಕ್ಷಾ ಯೋಜನೆ",
    "footer.scheme_raitha": "ರೈತ ಸಿರಿ ಯೋಜನೆ",
    "footer.portal_seva_sindhu": "ಸೇವಾ ಸಿಂಧು",
    "footer.portal_grama_one": "ಗ್ರಾಮ ಒನ್ ಪೋರ್ಟಲ್",
    "footer.portal_fruits": "ಫ್ರೂಟ್ಸ್ ಪೋರ್ಟಲ್",
    "footer.portal_nadakacheri": "ನಾದಕಚೇರಿ",
    "footer.portal_ahara": "ಆಹಾರ (ಆಹಾರ ಇಲಾಖೆ)",
    "footer.portal_ssp": "ಎಸ್‌ಎಸ್‌ಪಿ ವಿದ್ಯಾರ್ಥಿವೇತನ",
    "footer.portal_karnataka": "ಕರ್ನಾಟಕ ಸರ್ಕಾರ",
    "footer.privacy_note": "ಗ್ರಾಮ ಕಲ್ಯಾಣವು ಬಳಕೆದಾರರ ಆಧಾರ್ ಅಥವಾ ಯಾವುದೇ ವೈಯಕ್ತಿಕ ರಹಸ್ಯ ಮಾಹಿತಿಯನ್ನು ಸಂಗ್ರಹಿಸುವುದಿಲ್ಲ. ಡಿಪಿಡಿಪಿ ಕಾಯ್ದೆ ೨೦೨೩ ರ ಅನ್ವಯ ರೂಪಿಸಲಾಗಿದೆ.",
    "footer.copyright": "© ೨೦೨೬ ಗ್ರಾಮ ಕಲ್ಯಾಣ — ಗ್ರಾಮೀಣ ಜನತೆಯ ಸೇವೆಗಾಗಿ."
  },

  en: {
    // Top banner & branding
    "top.disclaimer": "GramKalyan is an independent civic information service, not an official government portal. Links connect strictly to official state portals.",
    "brand.title": "GramKalyan",
    "brand.subtitle": "Karnataka Government Welfare Schemes Directory",
    "skip.link": "Skip to main content",

    // Navigation
    "nav.home": "Home",
    "nav.schemes": "All Schemes",
    "nav.eligibility": "Eligibility Wizard",
    "nav.facilitator": "Facilitator Mode",
    "nav.centers": "Service Centers",
    "nav.helplines": "Helplines",
    "nav.profile": "My Profile",

    // Language toggle
    "lang.toggle": "ಕನ್ನಡ",
    "lang.label": "Switch Language",

    // Accessibility
    "a11y.contrast": "High Contrast",
    "a11y.font_size": "Large Text",

    // Offline banner
    "offline.notice": "⚠️ You are currently offline. Saved schemes and cached information remain available.",

    // Hero section
    "hero.title": "Rural Karnataka Welfare Schemes",
    "hero.subtitle": "Empowering rural farmers, senior citizens, and village families with verified government welfare benefits and step-by-step application guidance.",
    "hero.badge_updated": "Verified Karnataka State & Central Welfare Directory",
    "hero.cta_wizard": "Start Eligibility Wizard →",
    "hero.cta_meta": "Takes 2 minutes · No login required",
    "hero.coverage_title": "Karnataka Civic Coverage",
    "hero.official_badge": "✓ Official Sources",
    "hero.stat_schemes_label": "Verified Schemes",
    "hero.stat_districts_label": "Districts Covered",
    "hero.stat_centers_label": "Service Centers",
    "hero.stat_helplines_label": "Toll-Free Helplines",
    "hero.coverage_note": "All scheme criteria and portals are cross-checked against Seva Sindhu, Karnataka Gazette, and official department circulars.",
    
    // Search & Filters
    "search.placeholder": "Search scheme name, department or keyword...",
    "search.voice_prompt": "Listening, please speak...",
    "search.clear": "Clear",
    "search.submit": "Search",
    "search.voice_aria": "Voice Search",
    "filter.all": "All Schemes",
    "filter.agri": "Agriculture & Farmers",
    "filter.pension": "Pensions & Seniors",
    "filter.women": "Women & Child",
    "filter.housing": "Housing & Sanitation",
    "filter.employment": "Jobs, Artisans & Loans",
    "filter.social": "Social Welfare & Disability",
    "filter.energy": "Electricity & Clean Fuel",
    "filter.food": "Food & Ration",
    "filter.youth": "Youth & Education",
    "filter.transport": "Transport",
    "filter.health": "Healthcare & Insurance",
    "filter.dept_all": "All Departments",
    "filter.dept_label": "Filter by Department:",
    "filter.category_heading": "Browse by Category & Department",
    "filter.dept_short": "Department:",
    "filter.govt_all": "All Governments",
    "filter.govt_central": "Central Govt",
    "filter.govt_state": "Karnataka State",
    "filter.who_label": "Who are you?",
    "persona.all": "Everyone",
    "persona.farmers": "🌾 Farmers",
    "persona.women": "👩 Women",
    "persona.students": "🎓 Students",
    "persona.seniors": "👴 Senior Citizens",
    "persona.workers": "🛠️ Workers & Artisans",
    "persona.disability": "♿ Persons with Disabilities",
    "persona.entrepreneurs": "💼 Entrepreneurs",

    // Badges & Statuses
    "badge.karnataka": "Karnataka State",
    "badge.central": "Central Govt",
    "badge.centrally_sponsored": "Centrally Sponsored",
    "badge.verified": "Verified",
    "badge.draft": "Draft (Pending Review)",
    "badge.mandatory": "Mandatory Document",
    "badge.optional": "Optional Document",

    // Scheme Card Labels
    "card.benefit_label": "Key Benefit:",
    "card.view_detail": "View Full Details",
    "card.apply_portal": "Official Apply Link",
    "card.verified_on": "Verified on:",
    "card.not_found": "No matching welfare schemes found. Try a different search term.",

    // Detail Page
    "detail.back": "← Back to all schemes",
    "detail.department": "Department:",
    "detail.about": "About the Scheme",
    "detail.benefits": "Entitled Benefits",
    "detail.eligibility": "Eligibility Criteria",
    "detail.conditions": "Mandatory Conditions:",
    "detail.exclusions": "Exclusions (Who is NOT eligible):",
    "detail.documents": "Required Document Checklist",
    "detail.process": "Step-by-Step Application Roadmap",
    "detail.fee_safety": "Statutory Fee & Anti-Fraud Advisory",
    "detail.listen_audio": "🔊 Listen Audio Summary",
    "detail.pause_audio": "⏸️ Pause Audio",
    "detail.share_whatsapp": "📱 Share on WhatsApp",
    "detail.share_sms": "✉️ Send via SMS",
    "detail.print": "🖨️ Print Summary Card",

    // Safety and Scam warning
    "safety.heading": "Citizen Safety & Anti-Bribery Advisory:",
    "safety.fee_unknown": "Statutory fee is unverified. Pay only at official government counters and always insist on a printed receipt.",
    "safety.fee_verified": "Official Statutory Fee: ₹",
    "safety.scam_warning": "Never share your bank password, PIN, or OTP with middlemen or callers! GramKalyan never asks for personal confidential details.",

    // Interstitial Modal
    "modal.title": "Navigating to Official Government Portal",
    "modal.body": "You are now being redirected to the official Karnataka Government portal (.gov.in / .nic.in). Submit your application only on verified domains.",
    "modal.proceed": "Proceed to Portal",
    "modal.cancel": "Cancel",

    // Quick Action Cards on Home
    "quick.eligibility_title": "Eligibility Calculator",
    "quick.eligibility_desc": "Enter your age, landholding, and ration card details to discover all welfare schemes you qualify for.",
    "quick.eligibility_btn": "Check Eligibility",

    "quick.centers_title": "Service Center Locator",
    "quick.centers_desc": "Locate Grama One, Bapuji Seva Kendra, and Karnataka One service centers in your Panchayat.",
    "quick.centers_btn": "Find Centers",

    "quick.helplines_title": "Emergency Helplines",
    "quick.helplines_desc": "Direct one-tap access to official toll-free government helpline and grievance numbers.",
    "quick.helplines_btn": "View Helplines",

    // Eligibility Wizard (Phase 2)
    "wizard.title": "🎯 Eligibility Wizard",
    "wizard.subtitle": "Answer a few simple questions to find out which government welfare schemes you qualify for.",
    "wizard.privacy_note": "Your answers stay only on your device. No information is sent over the internet.",
    "wizard.next": "Next →",
    "wizard.back": "← Back",
    "wizard.see_results": "See Results →",
    "wizard.loading": "Loading...",
    "wizard.step_initial": "Step 1 of 9",
    "wizard.listen_aria": "Listen Question",
    "wizard.restart": "🔄 Start Over",
    "wizard.validate": "Please select an answer to continue.",
    "wizard.results_eligible": "Schemes You Are Eligible For",
    "wizard.results_conditional": "Conditionally Eligible Schemes",
    "wizard.results_ineligible": "Schemes — Not Eligible",
    "wizard.results_unverified": "Schemes — Pending Verification",
    "wizard.results_verify_note": "This result is based only on your answers. Verify at a Grama One centre before submitting an official application.",

    // Checklist (Phase 2)
    "checklist.title": "Document Checklist",
    "checklist.hint": "Check the documents you have ready. State is saved on your device.",
    "checklist.mandatory_warning": "The following mandatory documents are still unchecked:",
    "checklist.score_label": "Readiness Score:",
    "checklist.ready": "Ready",
    // Centers & Helplines (Phase 3)
    "centers.title": "Service Center Locator",
    "centers.subtitle": "Locate verified Grama One, Bapuji Seva Kendra, and Seva Sindhu centers near your village.",
    "centers.search_label": "Search Centers:",
    "centers.search_placeholder": "Search center, village, town, or pincode...",
    "centers.filter_district": "Select District",
    "centers.filter_taluk": "Select Taluk",
    "centers.filter_panchayat": "Select Gram Panchayat",
    "centers.select_district_all": "-- All Districts --",
    "centers.select_taluk_all": "-- All Taluks --",
    "centers.select_panchayat_all": "-- All Panchayats --",
    "centers.all_types": "All Types",
    "centers.type_grama_one": "Grama One",
    "centers.type_bapuji": "Bapuji Seva Kendra (BSK)",
    "centers.type_seva_sindhu": "Seva Sindhu",
    "centers.type_karnataka_one": "Karnataka One",
    "centers.found_count": "centers found",
    "centers.no_results": "No service centers found matching your selection. Please try selecting a different taluk or clearing filters.",
    "centers.call_btn": "📞 Call Now",
    "centers.directions_btn": "📍 View on Map",
    "centers.share_whatsapp": "📱 WhatsApp",
    "centers.share_sms": "✉️ SMS",
    "centers.hours": "Working Hours:",
    "centers.services_offered": "Services Offered:",
    "centers.pincode": "PIN Code:",
    "centers.operator": "Operator:",
    "centers.reset_filters": "Reset Filters",

    "helplines.title": "Official Helplines & Support",
    "helplines.subtitle": "Verified toll-free helplines of Karnataka Government departments. One-tap direct dial.",
    "helplines.call_now": "📞 Call Toll-Free",
    "helplines.verified_date": "Verified on:",
    "helplines.operating_hours": "Hours:",
    "helplines.toll_free": "Toll-Free",
    "helplines.authority": "Authority:",

    // Cloud Profiles & Feedback (Phase 4)
    "nav.profile": "My Profile",
    "profile.title": "Citizen Profile & Cloud Settings",
    "profile.subtitle": "Manage your saved welfare schemes, synced document checklists, and notification preferences.",
    "profile.auth_title": "Sign In or Create Account",
    "profile.auth_subtitle": "Browsing GramKalyan never requires an account. Sign in voluntarily only if you want to sync your saved schemes and checklists across devices.",
    "profile.login_tab": "Sign In",
    "profile.signup_tab": "Create Account",
    "profile.forgot_tab": "Forgot Password?",
    "profile.email_label": "Email Address:",
    "profile.password_label": "Password:",
    "profile.login_btn": "Sign In",
    "profile.signup_btn": "Create Account",
    "profile.reset_btn": "Send Password Reset Link",
    "profile.logout_btn": "Sign Out",
    "profile.signed_in_as": "Signed in as:",
    "profile.saved_schemes_heading": "Saved Schemes",
    "profile.no_saved_schemes": "No saved schemes yet. Click the bookmark icon on any scheme to save it here.",
    "profile.checklist_sync_heading": "Document Checklist Cloud Sync",
    "profile.checklist_synced": "Your local document checklist state is synchronized with your cloud profile.",
    "profile.notifications_heading": "Notification Preferences (DPDP Act Opt-in)",
    "profile.notify_in_site": "In-site alerts & deadline reminders",
    "profile.notify_email": "Email alerts for scheme application deadlines",
    "profile.notify_push": "Web Push mobile notifications",
    "profile.save_prefs_btn": "Save Preferences",
    "profile.enable_push_btn": "🔔 Enable Web Push Notifications",
    "profile.danger_zone": "Account Management (DPDP Act 2023)",
    "profile.danger_text": "Your privacy right: Permanently delete your account and all synced data at any time.",
    "profile.delete_account_btn": "Delete Account & Purge All Data",
    "profile.delete_confirm": "Are you sure? Your account, saved schemes, and cloud checklist will be permanently deleted.",
    "profile.feedback_btn": "📢 Report Inaccuracy / Feedback",
    "profile.cloud_status_label": "☁️ Cloud Backend Status:",
    "profile.cloud_desc": "Connect a live Supabase project (URL + public Anon Key + optional VAPID public key) for cross-device Postgres sync, or leave blank to use offline Demo Mode.",
    "profile.cloud_url_label": "Supabase Project URL",
    "profile.cloud_key_label": "Supabase Anon Public Key",
    "profile.cloud_vapid_label": "Web Push VAPID Public Key (Optional)",
    "profile.cloud_connect_btn": "Save & Connect",
    "profile.cloud_demo_btn": "Use Demo Mode",

    "feedback.title": "Report Inaccuracy / Suggestion",
    "feedback.subtitle": "Help us keep GramKalyan accurate for rural Karnataka citizens.",
    "feedback.type_label": "Report Type:",
    "feedback.type_outdated": "Outdated / Changed information",
    "feedback.type_broken": "Broken link or portal issue",
    "feedback.type_suggest": "Suggest a new scheme",
    "feedback.type_general": "General feedback",
    "feedback.msg_label": "Detailed Message:",
    "feedback.msg_placeholder": "Enter details...",
    "feedback.phone_label": "Contact Phone (optional):",
    "feedback.phone_placeholder": "10-digit mobile number",
    "feedback.submit_btn": "Submit Report",
    "feedback.cancel_btn": "Cancel",

    // Page titles & section labels
    "title.home": "GramKalyan | Karnataka Government Welfare Schemes",
    "title.schemes": "All Schemes — GramKalyan | Schemes Directory",
    "title.detail": "Scheme Details — GramKalyan",
    "title.eligibility": "Eligibility Wizard — GramKalyan",
    "title.facilitator": "Facilitator Mode — GramKalyan",
    "title.centers": "Service Center Locator — GramKalyan",
    "title.profile": "My Profile — GramKalyan",
    "home.services_heading": "Rural Citizen Services",
    "schemes.directory_title": "All Welfare Schemes",

    // Facilitator Mode (Phase 5)
    "fac.title": "⚡ Grama Mitra Mode (Facilitator Assist)",
    "fac.subtitle": "Fast single-screen eligibility check for Grama One operators and facilitators. All inputs remain strictly on this device.",
    "fac.next_beneficiary": "🔄 Next Beneficiary",
    "fac.gender": "Gender",
    "fac.age": "Age",
    "fac.caste": "Social Category",
    "fac.ration": "Ration Card",
    "fac.income": "Annual Income",
    "fac.land": "Agricultural Land (Acres)",
    "fac.pension": "Receiving Existing Pension?",
    "fac.tax": "Pays Income Tax?",
    "fac.head": "Head of Household on Ration Card?",
    "fac.evaluate_btn": "⚡ Evaluate Schemes",
    "fac.combined_title": "📋 Combined Document Checklist (Max 3 Schemes)",
    "fac.print_btn": "🖨️ Print Combined Slip",
    "fac.opt_female": "Female",
    "fac.opt_male": "Male",
    "fac.opt_other": "Other",
    "fac.opt_obc": "OBC",
    "fac.opt_sc": "SC",
    "fac.opt_st": "ST",
    "fac.opt_general": "General",
    "fac.opt_minority": "Minority",
    "fac.opt_bpl": "BPL",
    "fac.opt_aay": "AAY (Antyodaya)",
    "fac.opt_apl": "APL",
    "fac.opt_none": "None",
    "fac.opt_inc_50k": "≤ ₹50,000",
    "fac.opt_inc_1l": "₹50,001 – ₹1,00,000",
    "fac.opt_inc_2l": "₹1,00,001 – ₹2,00,000",
    "fac.opt_inc_5l": "₹2,00,001 – ₹5,00,000",
    "fac.opt_inc_gt5l": "> ₹5,00,000",
    "fac.opt_land_0": "No Land / 0 Acres",
    "fac.opt_land_2": "≤ 2 Acres",
    "fac.opt_land_5": "2.01 – 5 Acres",
    "fac.opt_land_10": "5.01 – 10 Acres",
    "fac.opt_land_gt10": "> 10 Acres",
    "fac.opt_no": "No",
    "fac.opt_yes": "Yes",

    // AI Chat Assistant (Phase 5)
    "chat.fab": "🤖 AI Helper",
    "chat.title": "GramKalyan AI Assistant",
    "chat.close": "Close",
    "chat.disclosure": "AI Notice: Answers are grounded strictly in verified GramKalyan schemes. Do NOT enter Aadhaar, bank, or phone numbers.",
    "chat.welcome": "Namaskara! Ask any question about verified Karnataka welfare schemes (e.g., Gruha Lakshmi, Anna Bhagya, PM-KISAN).",
    "chat.placeholder": "Ask about a welfare scheme...",
    "chat.send": "Send",
    "chat.mic": "Voice",
    "chat.offline": "You are currently offline. Please use the offline Eligibility Wizard or All Schemes directory.",
    "chat.thinking": "Checking verified schemes...",

    // Footer
    "footer.about_title": "About GramKalyan",
    "footer.about_text": "An independent civic information portal built to provide transparent, accessible welfare information for the rural citizens of Karnataka.",
    "footer.links_title": "Quick Navigation",
    "footer.gov_title": "Official Government Portals",
    "footer.scheme_gruha": "Gruha Lakshmi Scheme",
    "footer.scheme_sandhya": "Sandhya Suraksha Scheme",
    "footer.scheme_raitha": "Raitha Siri Scheme",
    "footer.portal_seva_sindhu": "Seva Sindhu",
    "footer.portal_grama_one": "Grama One Portal",
    "footer.portal_fruits": "FRUITS Portal",
    "footer.portal_nadakacheri": "Nadakacheri",
    "footer.portal_ahara": "Ahara (Food Dept)",
    "footer.portal_ssp": "SSP Scholarship",
    "footer.portal_karnataka": "Karnataka.gov.in",
    "footer.privacy_note": "GramKalyan never collects Aadhaar numbers or confidential banking data. Built in alignment with DPDP Act 2023 principles.",
    "footer.copyright": "© 2026 GramKalyan — Serving Rural Karnataka."
  }
};

class I18nManager {
  constructor() {
    // Default to Kannada ('kn') as mandated by AGENTS.md for rural Karnataka
    this.currentLang = localStorage.getItem('gk_lang') || 'kn';
  }

  getLang() {
    return this.currentLang;
  }

  setLang(lang) {
    if (lang !== 'kn' && lang !== 'en') return;
    this.currentLang = lang;
    localStorage.setItem('gk_lang', lang);
    document.documentElement.lang = lang;
    this.applyTranslations();
    
    // Dispatch custom event for dynamic components to re-render
    window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang } }));
  }

  toggleLang() {
    const nextLang = this.currentLang === 'kn' ? 'en' : 'kn';
    this.setLang(nextLang);
  }

  t(key, fallback = '') {
    const dict = translations[this.currentLang] || translations.kn;
    return dict[key] !== undefined ? dict[key] : (fallback || key);
  }

  applyTranslations() {
    // Translate textContent for elements with data-i18n
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const translation = this.t(key);
      if (translation) {
        el.textContent = translation;
      }
    });

    // Translate placeholder attributes
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      const translation = this.t(key);
      if (translation) {
        el.setAttribute('placeholder', translation);
      }
    });

    // Translate aria-label attributes
    document.querySelectorAll('[data-i18n-aria]').forEach(el => {
      const key = el.getAttribute('data-i18n-aria');
      const translation = this.t(key);
      if (translation) {
        el.setAttribute('aria-label', translation);
      }
    });

    // Update active state on language switcher buttons
    document.querySelectorAll('.lang-toggle-btn').forEach(btn => {
      const targetLang = btn.getAttribute('data-lang');
      if (targetLang) {
        btn.classList.toggle('active', targetLang === this.currentLang);
        btn.setAttribute('aria-pressed', targetLang === this.currentLang ? 'true' : 'false');
      } else {
        // Simple toggle button
        btn.textContent = this.currentLang === 'kn' ? 'English' : 'ಕನ್ನಡ';
      }
    });
  }

  init() {
    document.documentElement.lang = this.currentLang;
    this.applyTranslations();

    // Attach listeners to language toggle buttons
    document.querySelectorAll('.lang-toggle-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const targetLang = btn.getAttribute('data-lang');
        if (targetLang) {
          this.setLang(targetLang);
        } else {
          this.toggleLang();
        }
      });
    });
  }
}

// Export singleton instance on window for zero-build vanilla script access
window.i18n = new I18nManager();
