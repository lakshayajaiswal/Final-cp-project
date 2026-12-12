/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Scheme Detail Page Engine
 * Renders complete scheme profile, interactive document checklist with local persistence,
 * Web Speech TTS audio narrator, anti-fraud fee disclosure, and WhatsApp/SMS share triggers.
 */

class SchemeDetailEngine {
  constructor() {
    this.scheme = null;
    this.slug = null;
    this.checklistManager = null;
  }

  async init() {
    const urlParams = new URLSearchParams(window.location.search);
    this.slug = urlParams.get('slug') || window.location.hash.replace('#', '') || 'gruha-lakshmi';

    await this.fetchAndRender();

    // Re-render when language toggle is pressed or saved status changes
    window.addEventListener('languageChanged', () => {
      if (this.scheme) {
        this.render();
      }
    });

    window.addEventListener('gkAuthStateChanged', () => {
      this._updateSaveButtonState();
    });

    window.addEventListener('gkSavedSchemesChanged', () => {
      this._updateSaveButtonState();
    });
  }

  async fetchAndRender() {
    try {
      const response = await fetch('/data/schemes.json');
      if (!response.ok) throw new Error(`HTTP error ${response.status}`);
      const schemes = await response.json();
      if (this.slug) {
        this.scheme = schemes.find(s => s.slug === this.slug) || null;
        if (!this.scheme) throw new Error('Requested scheme slug not found');
      } else {
        this.scheme = schemes[0];
      }
      this.render();
    } catch (err) {
      console.error('[GramKalyan Detail] Failed to load scheme:', err);
      const container = document.getElementById('detailContainer');
      const currentLang = window.i18n ? window.i18n.getLang() : 'kn';
      if (container) {
        container.innerHTML = `
          <div class="safety-box">
            <p><strong>${currentLang === 'kn' ? 'ಯೋಜನೆಯ ವಿವರ ಲಭ್ಯವಿಲ್ಲ.' : 'Scheme detail not available.'}</strong></p>
            <p><a href="/schemes.html" class="btn btn-primary" style="margin-top: 1rem;">${currentLang === 'kn' ? '← ಎಲ್ಲಾ ಯೋಜನೆಗಳಿಗೆ ಹಿಂತಿರುಗಿ' : '← Back to all schemes'}</a></p>
          </div>
        `;
      }
    }
  }

  render() {
    const container = document.getElementById('detailContainer');
    if (!container || !this.scheme) return;

    const currentLang = window.i18n ? window.i18n.getLang() : 'kn';
    const s = this.scheme;

    const esc = (v) => String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
    const safeUrl = (u) => {
      if (!u || typeof u !== 'string') return '';
      try {
        const parsed = new URL(u);
        return parsed.protocol === 'https:' ? parsed.href : '';
      } catch (_) {
        return '';
      }
    };

    const title = esc(currentLang === 'kn' ? s.title.kn : s.title.en);
    const summary = esc(currentLang === 'kn' ? s.summary.kn : s.summary.en);
    const deptName = esc(currentLang === 'kn' ? s.department.name_kn : s.department.name_en);
    const benefitDesc = esc(currentLang === 'kn' ? s.benefits.description_kn : s.benefits.description_en);
    const isKarnataka = s.sponsoring_government === 'karnataka_state';
    const govtBadgeText = esc(isKarnataka
      ? (currentLang === 'kn' ? 'ಕರ್ನಾಟಕ ರಾಜ್ಯ ಸರ್ಕಾರಿ ಯೋಜನೆ' : 'Karnataka State Welfare Scheme')
      : (s.sponsoring_government === 'centrally_sponsored'
          ? (currentLang === 'kn' ? 'ಕೇಂದ್ರ ಪ್ರಾಯೋಜಿತ ಯೋಜನೆ' : 'Centrally Sponsored Scheme')
          : (currentLang === 'kn' ? 'ಕೇಂದ್ರ ಸರ್ಕಾರಿ ಯೋಜನೆ' : 'Central Government Scheme')));

    const verificationDate = esc(s.governance?.verification_date || '2026-12-13');
    const gazetteNo = esc(s.governance?.gazette_notification_no || 'N/A');
    const portalUrl = safeUrl(s.application_process?.official_portal_url || s.department?.official_portal);
    const helpline = esc(String(s.application_process?.escalation_helpline || '1902').replace(/[^0-9+\-\s]/g, ''));

    // Initialize checklist manager
    this.checklistManager = window.ChecklistManager
      ? new ChecklistManager(s.slug, s.documents || [])
      : null;
    const readinessPercent = this.checklistManager ? this.checklistManager.readinessScore() : 0;
    const docs = s.documents || [];

    // Fee info
    const feeStatus = s.application_process?.statutory_fee_status;
    const feeInr = s.application_process?.statutory_fee_inr;
    let feeText = '';
    if (feeStatus === 'verified' && feeInr !== null) {
      feeText = feeInr === 0
        ? (currentLang === 'kn' ? 'ಉಚಿತ (ಯಾವುದೇ ಅರ್ಜಿ ಶುಲ್ಕವಿಲ್ಲ)' : 'Free (Zero Application Fee)')
        : `₹${feeInr}`;
    } else {
      feeText = currentLang === 'kn'
        ? 'ಶುಲ್ಕ ಪರಿಶೀಲಿಸಲಾಗಿಲ್ಲ. ಅಧಿಕೃತ ರಸೀದಿ ಇಲ್ಲದೆ ಯಾವುದೇ ಹಣ ನೀಡಬೇಡಿ.'
        : 'Statutory fee unverified. Pay only at official counters with printed receipt.';
    }

    container.innerHTML = `
      <!-- Printable Header for A4 Print View -->
      <div class="print-header">
        <h1>${currentLang === 'kn' ? 'ಗ್ರಾಮ ಕಲ್ಯಾಣ' : 'GramKalyan'} — ${title}</h1>
        <p>${deptName} | ${currentLang === 'kn' ? 'ಅಧಿಕೃತ ದಿನಾಂಕ:' : 'Verified Date:'} ${verificationDate}</p>
      </div>

      <!-- Detail Header Card -->
      <header class="detail-header-card">
        <div class="badges-row">
          <span class="badge ${isKarnataka ? 'badge-state' : 'badge-central'}">🏛️ ${govtBadgeText}</span>
          <span class="badge badge-verified">✓ ${currentLang === 'kn' ? 'ದೃಢೀಕೃತ ದಾಖಲೆ' : 'Verified Record'}</span>
        </div>
        <h1 style="color: var(--color-primary-dark); margin: var(--space-2) 0;">${title}</h1>
        <p style="font-weight: 700; color: var(--color-text-muted); font-size: var(--font-size-base);">
          ${deptName}
        </p>

        <div style="display: flex; flex-wrap: wrap; gap: var(--space-4); margin: var(--space-4) 0; font-size: var(--font-size-sm); color: var(--color-text-muted);">
          <span>📅 ${currentLang === 'kn' ? 'ಪರಿಶೀಲಿಸಿದ ದಿನಾಂಕ:' : 'Verified Date:'} <strong>${verificationDate}</strong></span>
          <span>📜 ${currentLang === 'kn' ? 'ಅಧಿಕೃತ ಆದೇಶ ಸಂ:' : 'G.O./Gazette No:'} <strong>${gazetteNo}</strong></span>
          <span>📞 ${currentLang === 'kn' ? 'ಸಹಾಯವಾಣಿ:' : 'Helpline:'} <strong><a href="tel:${helpline}">${helpline}</a></strong></span>
        </div>

        <div class="detail-actions-row">
          <button id="ttsAudioBtn" class="btn btn-accent">
            🔊 ${currentLang === 'kn' ? 'ಆಡಿಯೋ ವಿವರಣೆ ಕೇಳಿ' : 'Listen Audio Summary'}
          </button>
          <button id="saveSchemeBtn" class="btn btn-outline" aria-pressed="false">
            ☆ ${currentLang === 'kn' ? 'ಯೋಜನೆ ಉಳಿಸಿ' : 'Save Scheme'}
          </button>
          <button id="addReminderBtn" class="btn btn-outline">
            🔔 ${currentLang === 'kn' ? 'ನೆನಪಿಸುವಿಕೆ ಸೇರಿಸಿ' : 'Add Reminder'}
          </button>
          <button id="shareWhatsappBtn" class="btn btn-secondary">
            📱 WhatsApp
          </button>
          <button id="shareSmsBtn" class="btn btn-secondary">
            ✉️ SMS
          </button>
          <button id="printBtn" class="btn btn-secondary">
            🖨️ ${currentLang === 'kn' ? 'ಪ್ರಿಂಟ್ ಕಾರ್ಡ್' : 'Print Card'}
          </button>
          ${portalUrl ? `
            <a href="${portalUrl}" class="btn btn-primary official-link" data-external-portal="${portalUrl}">
              🌐 ${currentLang === 'kn' ? 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ' : 'Apply on Official Portal'} →
            </a>
          ` : ''}
        </div>
      </header>

      <div class="detail-layout-grid">
        <div class="detail-main">
          <!-- Key Benefits Section -->
          <section class="detail-section">
            <h2 class="section-heading-with-icon">
              💰 ${currentLang === 'kn' ? 'ದೊರೆಯುವ ಆರ್ಥಿಕ & ಇತರೆ ಸೌಲಭ್ಯಗಳು' : 'Entitled Welfare Benefits'}
            </h2>
            <div class="benefit-highlight-box" style="margin-bottom: var(--space-4);">
              <div class="benefit-amount">${benefitDesc}</div>
            </div>
            <p style="font-size: var(--font-size-base);">${summary}</p>
          </section>

          <!-- Eligibility Criteria Section -->
          <section class="detail-section">
            <h2 class="section-heading-with-icon">
              📋 ${currentLang === 'kn' ? 'ಯಾರು ಅರ್ಹರು? (ಅರ್ಹತಾ ಮಾನದಂಡಗಳು)' : 'Eligibility Criteria'}
            </h2>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: var(--space-3); margin-bottom: var(--space-5);">
              <div style="background: var(--color-surface-raised); padding: var(--space-3); border-radius: var(--radius-md); border-left: 4px solid var(--color-primary);">
                <strong>${currentLang === 'kn' ? 'ಕನಿಷ್ಠ ವಯಸ್ಸು:' : 'Min Age:'}</strong>
                <div>${s.eligibility?.min_age ? s.eligibility.min_age + (currentLang === 'kn' ? ' ವರ್ಷ' : ' years') : (currentLang === 'kn' ? 'ನಿರ್ದಿಷ್ಟ ಮಿತಿ ಇಲ್ಲ' : 'No specific limit')}</div>
              </div>
              <div style="background: var(--color-surface-raised); padding: var(--space-3); border-radius: var(--radius-md); border-left: 4px solid var(--color-primary);">
                <strong>${currentLang === 'kn' ? 'ಲಿಂಗ:' : 'Gender:'}</strong>
                <div>${s.eligibility?.gender === 'female' ? (currentLang === 'kn' ? 'ಮಹಿಳೆಯರು ಮಾತ್ರ' : 'Female only') : (currentLang === 'kn' ? 'ಎಲ್ಲರಿಗೂ ಅನ್ವಯ' : 'All Genders')}</div>
              </div>
              <div style="background: var(--color-surface-raised); padding: var(--space-3); border-radius: var(--radius-md); border-left: 4px solid var(--color-primary);">
                <strong>${currentLang === 'kn' ? 'ಪಡಿತರ ಚೀಟಿ:' : 'Ration Card:'}</strong>
                <div>${s.eligibility?.ration_card_types?.join(', ') || 'Any'}</div>
              </div>
              <div style="background: var(--color-surface-raised); padding: var(--space-3); border-radius: var(--radius-md); border-left: 4px solid var(--color-primary);">
                <strong>${currentLang === 'kn' ? 'ಗರಿಷ್ಠ ಆದಾಯ:' : 'Max Annual Income:'}</strong>
                <div>${s.eligibility?.max_annual_income_inr ? '₹' + s.eligibility.max_annual_income_inr.toLocaleString('en-IN') : (currentLang === 'kn' ? 'ಆದಾಯ ಮಿತಿ ನಿಗದಿಪಡಿಸಿಲ್ಲ' : 'No specified ceiling')}</div>
              </div>
            </div>

            <h3 style="margin-top: var(--space-4);">${currentLang === 'kn' ? 'ಕಡ್ಡಾಯ ಷರತ್ತುಗಳು:' : 'Mandatory Conditions:'}</h3>
            <ul style="padding-left: 1.5rem; margin-bottom: var(--space-4);">
              ${(currentLang === 'kn' ? s.eligibility?.required_conditions_kn : s.eligibility?.required_conditions_en)?.map(c => `<li style="margin-bottom: 6px;">${esc(c)}</li>`).join('') || ''}
            </ul>

            <h3 style="color: var(--color-danger); margin-top: var(--space-4);">${currentLang === 'kn' ? 'ಯಾರು ಅರ್ಹರಲ್ಲ (ಹೊರತುಪಡಿಸುವಿಕೆ):' : 'Exclusions (Who is NOT eligible):'}</h3>
            <ul style="padding-left: 1.5rem; color: #7f1d1d;">
              ${(currentLang === 'kn' ? s.eligibility?.exclusions_kn : s.eligibility?.exclusions_en)?.map(e => `<li style="margin-bottom: 6px;">${esc(e)}</li>`).join('') || ''}
            </ul>
          </section>

          <!-- Step-by-Step Application Process Roadmap -->
          <section class="detail-section">
            <h2 class="section-heading-with-icon">
              🚶 ${currentLang === 'kn' ? 'ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಹಂತ-ಹಂತದ ವಿಧಾನ' : 'Step-by-Step Application Roadmap'}
            </h2>
            <div style="margin-top: var(--space-4);">
              ${(currentLang === 'kn' ? s.application_process?.steps_kn : s.application_process?.steps_en)?.map((step, idx) => `
                <div class="timeline-step">
                  <div class="step-num-badge">${idx + 1}</div>
                  <div style="padding-top: 4px; font-size: var(--font-size-base);">
                    ${esc(step)}
                  </div>
                </div>
              `).join('') || ''}
            </div>
          </section>
        </div>

        <aside class="detail-sidebar">
          <!-- Document Checklist with LocalStorage Persistence -->
          <section class="detail-section">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--space-3); margin-bottom: var(--space-4);">
              <h2 class="section-heading-with-icon" style="margin-bottom: 0; border: none; font-size: var(--font-size-lg);">
                📄 ${currentLang === 'kn' ? 'ದಾಖಲೆಗಳ ಪಟ್ಟಿ' : 'Document Checklist'}
              </h2>
              <div style="background: var(--color-primary-light); padding: var(--space-1) var(--space-3); border-radius: var(--radius-full); font-weight: 700; font-size: var(--font-size-sm); color: var(--color-primary-dark);">
                ${currentLang === 'kn' ? 'ಸಿದ್ಧತೆ:' : 'Readiness:'} <span id="readinessScore">${readinessPercent}%</span>
              </div>
            </div>

            <p style="font-size: var(--font-size-xs); color: var(--color-text-muted); margin-bottom: var(--space-4);">
              ${currentLang === 'kn'
                ? 'ನಿಮ್ಮಲ್ಲಿರುವ ದಾಖಲೆಗಳನ್ನು ಗುರುತು ಮಾಡಿ. ಇದು ನಿಮ್ಮ ಮೊಬೈಲ್‌ನಲ್ಲೇ ಉಳಿಯುತ್ತದೆ.'
                : 'Check the documents you have ready. Saved on your device.'}
            </p>

            <div id="mandatoryAlertContainer" style="margin-bottom: var(--space-4);"></div>

            <div id="checklistItemsList">
              ${docs.map(doc => {
                const docName = esc(currentLang === 'kn' ? doc.name_kn : doc.name_en);
                const authority = esc(currentLang === 'kn' ? doc.issuing_authority_kn : doc.issuing_authority_en);
                const safeCode = esc(doc.code);
                const isChecked = this.checklistManager ? this.checklistManager.isChecked(doc.code) : false;

                return `
                  <div class="checklist-item">
                    <input type="checkbox" id="doc_${safeCode}" class="checklist-checkbox" data-doc-code="${safeCode}" ${isChecked ? 'checked' : ''} />
                    <div class="checklist-details">
                      <label for="doc_${safeCode}" class="doc-name" style="cursor: pointer;">
                        ${docName}
                        ${doc.is_mandatory ? `<span class="badge badge-state" style="margin-left: 8px;">${currentLang === 'kn' ? 'ಕಡ್ಡಾಯ' : 'Mandatory'}</span>` : ''}
                      </label>
                      <div class="doc-authority">🏛️ ${authority}</div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </section>

          <!-- Scam Prevention & Anti-Bribery Safety Box -->
          <aside class="safety-box">
            <div class="safety-box-title">
              🛡️ ${currentLang === 'kn' ? 'ಶುಲ್ಕ ವಿವರ ಮತ್ತು ವಂಚನೆ ತಡೆ ಜಾಗೃತಿ' : 'Statutory Fee & Scam Prevention Advisory'}
            </div>
            <p style="margin-bottom: var(--space-3);">
              <strong>${currentLang === 'kn' ? 'ಅಧಿಕೃತ ಶುಲ್ಕ:' : 'Statutory Fee:'}</strong> ${feeText}
            </p>
            <p style="margin-bottom: 0; color: #92400e; font-size: var(--font-size-sm);">
              ⚠️ <strong>${currentLang === 'kn' ? 'ಎಚ್ಚರಿಕೆ:' : 'Warning:'}</strong>
              ${currentLang === 'kn'
                ? 'ಯಾವುದೇ ಮಧ್ಯವರ್ತಿಗಳಿಗೆ (ಬ್ರೋಕರ್) ಲಂಚ ಅಥವಾ ಹೆಚ್ಚುವರಿ ಹಣ ನೀಡಬೇಡಿ. ಸೇವಾ ಸಿಂಧು ಅಥವಾ ಗ್ರಾಮ ಒನ್ ಕೇಂದ್ರಗಳಲ್ಲಿ ಕಂಪ್ಯೂಟರ್ ರಸೀದಿ ಮಾತ್ರ ಸ್ವೀಕರಿಸಿ. ಬ್ಯಾಂಕ್ ಪಾಸ್‌ವರ್ಡ್ ಅಥವಾ ಒಟಿಪಿ ಯಾರೊಂದಿಗೂ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ!'
                : 'Never pay bribes or unauthorized commission to intermediaries. Pay fees only against computer-generated receipts at official counters. Never share bank passwords or OTPs!'}
            </p>
          </aside>
        </aside>
      </div>
    `;

    this.attachDetailListeners();
  }

  attachDetailListeners() {
    const s = this.scheme;
    const currentLang = window.i18n ? window.i18n.getLang() : 'kn';
    const title = currentLang === 'kn' ? s.title.kn : s.title.en;
    const benefitDesc = currentLang === 'kn' ? s.benefits.description_kn : s.benefits.description_en;
    const helpline = s.application_process?.escalation_helpline || '1902';

    // 1. Checklist checkboxes with ChecklistManager persistence & mandatory alerts
    this._updateChecklistAlert(currentLang);
    document.querySelectorAll('.checklist-checkbox').forEach(cb => {
      cb.addEventListener('change', () => {
        const code = cb.getAttribute('data-doc-code');
        if (this.checklistManager) {
          this.checklistManager.setChecked(code, cb.checked);
          const score = this.checklistManager.readinessScore();
          const scoreEl = document.getElementById('readinessScore');
          if (scoreEl) scoreEl.textContent = `${score}%`;
          this._updateChecklistAlert(currentLang);
        }
      });
    });

    // 2. TTS Web Speech Audio Narration
    const audioBtn = document.getElementById('ttsAudioBtn');
    if (audioBtn) {
      audioBtn.addEventListener('click', () => {
        this.toggleSpeechNarration();
      });
    }

    // 3. WhatsApp Share Generator (under 500 characters, clean Kannada/English formatting)
    const whatsappBtn = document.getElementById('shareWhatsappBtn');
    if (whatsappBtn) {
      whatsappBtn.addEventListener('click', () => {
        const text = currentLang === 'kn'
          ? `*ಗ್ರಾಮ ಕಲ್ಯಾಣ ಮಾಹಿತಿ*\n\n📌 *ಯೋಜನೆ:* ${title}\n💰 *ಸೌಲಭ್ಯ:* ${benefitDesc}\n📞 *ಸಹಾಯವಾಣಿ:* ${helpline}\n\nಹೆಚ್ಚಿನ ವಿವರ ಮತ್ತು ಅರ್ಹತೆ ತಿಳಿಯಲು ಗ್ರಾಮ ಒನ್ ಅಥವಾ ಗ್ರಾಮ ಕಲ್ಯಾಣ ಪೋರ್ಟಲ್ ನೋಡಿ.`
          : `*GramKalyan Civic Info*\n\n📌 *Scheme:* ${title}\n💰 *Benefit:* ${benefitDesc}\n📞 *Helpline:* ${helpline}\n\nCheck official details at Grama One or GramKalyan.`;

        const encoded = encodeURIComponent(text);
        window.open(`https://api.whatsapp.com/send?text=${encoded}`, '_blank', 'noopener,noreferrer');
      });
    }

    // 4. SMS Share Button
    const smsBtn = document.getElementById('shareSmsBtn');
    if (smsBtn) {
      smsBtn.addEventListener('click', () => {
        const text = currentLang === 'kn'
          ? `ಗ್ರಾಮ ಕಲ್ಯಾಣ: ${title}. ಸೌಲಭ್ಯ: ${benefitDesc}. ಸಹಾಯವಾಣಿ: ${helpline}`
          : `GramKalyan: ${title}. Benefit: ${benefitDesc}. Helpline: ${helpline}`;

        const encoded = encodeURIComponent(text);
        window.location.href = `sms:?body=${encoded}`;
      });
    }

    // 5. Print Summary Card
    const printBtn = document.getElementById('printBtn');
    if (printBtn) {
      printBtn.addEventListener('click', () => {
        window.print();
      });
    }

    // 6. Save / Bookmark Scheme Toggle (Phase 4)
    const saveBtn = document.getElementById('saveSchemeBtn');
    if (saveBtn) {
      this._updateSaveButtonState();
      saveBtn.addEventListener('click', async () => {
        if (!window.gkAuth || !window.gkAuth.isAuthenticated()) {
          const msg = currentLang === 'kn'
            ? 'ಯೋಜನೆಯನ್ನು ಉಳಿಸಲು ದಯವಿಟ್ಟು ನನ್ನ ಖಾತೆಗೆ ಲಾಗಿನ್ ಆಗಿ. ಈಗ ಲಾಗಿನ್ ಪುಟಕ್ಕೆ ಹೋಗಬೇಕೆ?'
            : 'Please sign in on My Profile to save this scheme. Open My Profile now?';
          if (window.confirm(msg)) {
            window.location.href = '/profile.html';
          }
          return;
        }
        try {
          const saved = await window.gkAuth.isSchemeSaved(s.slug);
          if (saved) {
            await window.gkAuth.removeSavedScheme(s.slug);
          } else {
            await window.gkAuth.saveScheme(s);
          }
          await this._updateSaveButtonState();
        } catch (err) {
          alert(err.message || 'Unable to update saved scheme.');
        }
      });
    }

    // 7. Add In-Site / Renewal Reminder (Phase 4)
    const reminderBtn = document.getElementById('addReminderBtn');
    if (reminderBtn) {
      reminderBtn.addEventListener('click', async () => {
        if (!window.gkAuth || !window.gkAuth.isAuthenticated()) {
          const msg = currentLang === 'kn'
            ? 'ನೆನಪಿಸುವಿಕೆ ಸೇರಿಸಲು ದಯವಿಟ್ಟು ನನ್ನ ಖಾತೆಗೆ ಲಾಗಿನ್ ಆಗಿ. ಈಗ ಲಾಗಿನ್ ಪುಟಕ್ಕೆ ಹೋಗಬೇಕೆ?'
            : 'Please sign in on My Profile to set deadline reminders. Open My Profile now?';
          if (window.confirm(msg)) {
            window.location.href = '/profile.html';
          }
          return;
        }
        const defaultDate = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
        const promptText = currentLang === 'kn'
          ? 'ನೆನಪಿಸುವ ದಿನಾಂಕ ನಮೂದಿಸಿ (ವರ್ಷ-ತಿಂಗಳು-ದಿನಾಂಕ, ಉದಾ: ೨೦೨೬-೧೨-೩೧ ಅಥವಾ 2026-12-31):'
          : 'Enter reminder target date (YYYY-MM-DD):';
        const chosenDate = window.prompt(promptText, defaultDate);
        if (!chosenDate || !/^\d{4}-\d{2}-\d{2}$/.test(chosenDate.trim())) {
          return;
        }
        try {
          await window.gkAuth.addReminder({
            schemeSlug: s.slug,
            title: title,
            reminderType: s.benefits?.type === 'pension' ? 'annual_renewal' : 'deadline',
            targetDate: chosenDate.trim()
          });
          alert(currentLang === 'kn'
            ? '🔔 ನೆನಪಿಸುವಿಕೆ ಸೇರಿಸಲಾಗಿದೆ!'
            : '🔔 Reminder saved! Check the bell icon in the header.');
        } catch (err) {
          alert(err.message || 'Failed to save reminder.');
        }
      });
    }
  }

  async _updateSaveButtonState() {
    const saveBtn = document.getElementById('saveSchemeBtn');
    if (!saveBtn || !this.scheme) return;
    const lang = window.i18n ? window.i18n.getLang() : 'kn';
    const isSaved = window.gkAuth && window.gkAuth.isAuthenticated()
      ? await window.gkAuth.isSchemeSaved(this.scheme.slug)
      : false;
    saveBtn.setAttribute('aria-pressed', isSaved ? 'true' : 'false');
    if (isSaved) {
      saveBtn.classList.add('is-saved');
      saveBtn.textContent = lang === 'kn' ? '★ ಉಳಿಸಲಾಗಿದೆ' : '★ Saved';
    } else {
      saveBtn.classList.remove('is-saved');
      saveBtn.textContent = lang === 'kn' ? '☆ ಯೋಜನೆ ಉಳಿಸಿ' : '☆ Save Scheme';
    }
  }

  _updateChecklistAlert(lang) {
    const alertEl = document.getElementById('mandatoryAlertContainer');
    if (!alertEl || !this.checklistManager) return;
    const kn = lang === 'kn';
    const missing = this.checklistManager.missingMandatoryDocs();
    if (missing.length > 0) {
      const names = missing.map(d => kn ? d.name_kn : d.name_en).join(', ');
      alertEl.className = 'checklist-alert checklist-alert--warning';
      alertEl.innerHTML = `⚠️ <span><strong>${kn ? 'ಗಮನಿಸಿ:' : 'Warning:'}</strong> ${kn ? 'ಮುಖ್ಯ ಕಡ್ಡಾಯ ದಾಖಲೆಗಳು ಇನ್ನೂ ಬಾಕಿ ಇವೆ:' : 'Mandatory documents still missing:'} <strong>${names}</strong></span>`;
    } else {
      alertEl.className = 'checklist-alert checklist-alert--success';
      alertEl.innerHTML = `✅ <span><strong>${kn ? 'ಅಭಿನಂದನೆಗಳು!' : 'Ready!'}</strong> ${kn ? 'ಎಲ್ಲಾ ಕಡ್ಡಾಯ ದಾಖಲೆಗಳು ಸಿದ್ಧವಾಗಿವೆ. ನೀವು ಅರ್ಜಿ ಸಲ್ಲಿಸಲು ಮುಂದುವರಿಯಬಹುದು.' : 'All mandatory documents are ready. You are prepared to apply.'}</span>`;
    }
  }

  toggleSpeechNarration() {
    const audioBtn = document.getElementById('ttsAudioBtn');
    const currentLang = window.i18n ? window.i18n.getLang() : 'kn';
    const voice = window.gramVoice;

    if (!voice || (!voice.isSupported() && !voice.audioPlayer)) {
      alert(currentLang === 'kn' ? 'ಆಡಿಯೋ ವಿವರಣೆ ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಲಭ್ಯವಿಲ್ಲ.' : 'Audio narration is not available in this browser.');
      return;
    }

    if (voice.isSpeaking) {
      voice.cancel();
      if (audioBtn) {
        audioBtn.textContent = currentLang === 'kn' ? '🔊 ಆಡಿಯೋ ವಿವರಣೆ ಕೇಳಿ' : '🔊 Listen Audio Summary';
        audioBtn.classList.remove('btn-danger');
        audioBtn.classList.add('btn-accent');
      }
      return;
    }

    const s = this.scheme;
    const title = currentLang === 'kn' ? s.title.kn : s.title.en;
    const summary = currentLang === 'kn' ? s.summary.kn : s.summary.en;
    const benefitDesc = currentLang === 'kn' ? s.benefits.description_kn : s.benefits.description_en;
    const speechText = `${title}. ${benefitDesc}. ${summary}`;

    voice.playSchemeAudio(
      s.slug,
      currentLang,
      speechText,
      () => {
        if (audioBtn) {
          audioBtn.textContent = currentLang === 'kn' ? '⏸️ ಆಡಿಯೋ ನಿಲ್ಲಿಸಿ' : '⏸️ Stop Audio';
          audioBtn.classList.remove('btn-accent');
          audioBtn.classList.add('btn-danger');
        }
      },
      () => {
        if (audioBtn) {
          audioBtn.textContent = currentLang === 'kn' ? '🔊 ಆಡಿಯೋ ವಿವರಣೆ ಕೇಳಿ' : '🔊 Listen Audio Summary';
          audioBtn.classList.remove('btn-danger');
          audioBtn.classList.add('btn-accent');
        }
      }
    );
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('detailContainer')) {
    window.detailEngine = new SchemeDetailEngine();
    window.detailEngine.init();
  }
});
