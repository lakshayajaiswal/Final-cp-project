/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Community Facilitator / CSC Assist Engine (TASK-5.3 / FEAT-12)
 * Enables Grama One operators and village facilitators to evaluate eligibility
 * for multiple citizens in rapid succession (< 50ms reset, zero network roundtrips)
 * and generate a combined document checklist for up to 3 schemes simultaneously.
 */

'use strict';

const MAX_COMBINED_SCHEMES = 3;

class FacilitatorEngine {
  constructor() {
    this.schemes = [];
    this.selectedSlugs = new Set();
    this.lastBuckets = null;
  }

  async init() {
    await this.loadSchemes();
    this.bindEvents();
    this.evaluate();

    window.addEventListener('languageChanged', () => {
      this.evaluate();
    });
  }

  async loadSchemes() {
    try {
      const res = await fetch('/data/schemes.json');
      if (res.ok) {
        this.schemes = await res.json();
      }
    } catch (err) {
      console.warn('[FacilitatorMode] Failed to load schemes.json:', err);
    }
  }

  getLang() {
    return window.i18n ? window.i18n.getLang() : 'kn';
  }

  readAnswers() {
    return {
      gender: document.getElementById('facGender')?.value || 'female',
      age: Number(document.getElementById('facAge')?.value || 0),
      caste_category: document.getElementById('facCaste')?.value || 'OBC',
      ration_card_type: document.getElementById('facRationCard')?.value || 'BPL',
      annual_income_inr: Number(document.getElementById('facIncome')?.value || 50000),
      land_holding_acres: Number(document.getElementById('facLand')?.value || 0),
      receives_existing_pension: document.getElementById('facPension')?.value || 'no',
      pays_income_tax: document.getElementById('facTax')?.value || 'no',
      is_head_of_household_on_ration_card: document.getElementById('facRationHead')?.value || 'yes'
    };
  }

  bindEvents() {
    const form = document.getElementById('facForm');
    const nextBtn = document.getElementById('nextBeneficiaryBtn');
    const printBtn = document.getElementById('facPrintBtn');

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.evaluate();
    });

    form?.querySelectorAll('select, input').forEach(el => {
      el.addEventListener('change', () => this.evaluate());
    });

    nextBtn?.addEventListener('click', () => this.resetBeneficiary());
    printBtn?.addEventListener('click', () => window.print());
  }

  /**
   * One-tap reset (< 50ms) returning focus to the first input field (#facGender).
   */
  resetBeneficiary() {
    const t0 = performance.now();

    const defaults = {
      facGender: 'female',
      facAge: '',
      facCaste: 'OBC',
      facRationCard: 'BPL',
      facIncome: '50000',
      facLand: '0',
      facPension: 'no',
      facTax: 'no',
      facRationHead: 'yes'
    };

    Object.entries(defaults).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.value = val;
    });

    this.selectedSlugs.clear();
    this.lastBuckets = null;

    const resultsEl = document.getElementById('facResultsSection');
    const combinedEl = document.getElementById('combinedChecklistSection');
    if (resultsEl) resultsEl.innerHTML = '';
    if (combinedEl) combinedEl.style.display = 'none';

    const firstInput = document.getElementById('facGender');
    if (firstInput) firstInput.focus();

    const elapsed = (performance.now() - t0).toFixed(2);
    const badge = document.getElementById('facLatencyBadge');
    if (badge) {
      badge.textContent = this.getLang() === 'en'
        ? `✓ Reset in ${elapsed} ms`
        : `✓ ${elapsed} ಮಿ.ಸೆ.ನಲ್ಲಿ ಮರುಹೊಂದಿಸಲಾಗಿದೆ`;
    }
    return Number(elapsed);
  }

  evaluate() {
    if (!this.schemes.length || typeof window.evaluateAllSchemes !== 'function') return;

    const t0 = performance.now();
    const lang = this.getLang();
    const answers = this.readAnswers();
    const buckets = window.evaluateAllSchemes(this.schemes, answers, lang);
    const elapsed = (performance.now() - t0).toFixed(2);

    this.lastBuckets = buckets;

    const badge = document.getElementById('facLatencyBadge');
    if (badge) {
      badge.textContent = lang === 'en'
        ? `⚡ ${this.schemes.length} schemes evaluated in ${elapsed} ms`
        : `⚡ ${this.schemes.length} ಯೋಜನೆಗಳನ್ನು ${elapsed} ಮಿ.ಸೆ.ನಲ್ಲಿ ಪರಿಶೀಲಿಸಲಾಗಿದೆ`;
    }

    this.renderResults(buckets, lang);
    this.renderCombinedChecklist(lang);
  }

  renderResults(buckets, lang) {
    const container = document.getElementById('facResultsSection');
    if (!container) return;

    const kn = lang === 'kn';
    const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const renderGroup = (title, items, badgeClass) => {
      if (!items.length) return '';
      return `
        <div style="margin-bottom: var(--space-6);">
          <h2 style="font-size: var(--font-size-lg); margin-bottom: var(--space-3); color: var(--color-primary-dark);">
            ${esc(title)} (${items.length})
          </h2>
          <div class="fac-results-grid">
            ${items.map(({ scheme, reasons }) => {
              const name = esc(kn ? scheme.title.kn : scheme.title.en);
              const safeSlug = encodeURIComponent(scheme.slug || '');
              const attrSlug = esc(scheme.slug);
              const checked = this.selectedSlugs.has(scheme.slug) ? 'checked' : '';
              return `
                <article class="center-card" style="padding: var(--space-4);">
                  <div>
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                      <h3 class="center-card-title" style="font-size: var(--font-size-base);">${name}</h3>
                      <span class="badge ${esc(badgeClass)}">${esc(scheme.department?.code || '')}</span>
                    </div>
                    <p style="font-size: var(--font-size-xs); color: var(--color-text-muted); margin: var(--space-2) 0;">
                      ${esc(reasons[0] || '')}
                    </p>
                  </div>
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top: var(--space-3); padding-top: var(--space-2); border-top: 1px solid var(--color-border-subtle);">
                    <label class="checkbox-label" style="min-height: 44px; font-weight:700;">
                      <input type="checkbox" class="fac-combine-cb" data-slug="${attrSlug}" ${checked} />
                      <span>${kn ? 'ದಾಖಲೆ ಪಟ್ಟಿಗೆ ಸೇರಿಸಿ' : 'Add to Checklist'}</span>
                    </label>
                    <a href="/scheme-detail.html?slug=${safeSlug}" class="btn btn-outline" style="min-height: 40px; padding: 4px 10px; font-size: var(--font-size-xs);">
                      ${kn ? 'ವಿವರ' : 'Details'} →
                    </a>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </div>
      `;
    };

    container.innerHTML =
      renderGroup(kn ? '✅ ಅರ್ಹ ಯೋಜನೆಗಳು' : '✅ Eligible Schemes', buckets.eligible, 'badge-verified') +
      renderGroup(kn ? '⚠️ ಷರತ್ತುಬದ್ಧ ಅರ್ಹತೆ' : '⚠️ Conditional Eligibility', buckets.conditional, 'badge-draft') +
      renderGroup(kn ? '🕒 ಪರಿಶೀಲನೆ ಬಾಕಿ' : '🕒 Pending Official Verification', buckets.unverified, 'badge-draft');

    container.querySelectorAll('.fac-combine-cb').forEach(cb => {
      cb.addEventListener('change', () => {
        const slug = cb.getAttribute('data-slug');
        if (cb.checked) {
          if (this.selectedSlugs.size >= MAX_COMBINED_SCHEMES) {
            cb.checked = false;
            alert(kn
              ? `ಒಮ್ಮೆಗೇ ಗರಿಷ್ಠ ${MAX_COMBINED_SCHEMES} ಯೋಜನೆಗಳನ್ನು ಮಾತ್ರ ಆಯ್ಕೆ ಮಾಡಬಹುದು.`
              : `You can combine documents for up to ${MAX_COMBINED_SCHEMES} schemes at a time.`);
            return;
          }
          this.selectedSlugs.add(slug);
        } else {
          this.selectedSlugs.delete(slug);
        }
        this.renderCombinedChecklist(lang);
      });
    });
  }

  /**
   * Builds a deduplicated document checklist across up to 3 selected schemes.
   */
  buildCombinedDocs(selectedSlugs) {
    const docMap = new Map();
    selectedSlugs.forEach(slug => {
      const scheme = this.schemes.find(s => s.slug === slug);
      if (!scheme || !Array.isArray(scheme.documents)) return;
      scheme.documents.forEach(doc => {
        const existing = docMap.get(doc.code);
        if (existing) {
          existing.is_mandatory = existing.is_mandatory || Boolean(doc.is_mandatory);
          existing.schemes.push(scheme);
        } else {
          docMap.set(doc.code, {
            code: doc.code,
            name_en: doc.name_en,
            name_kn: doc.name_kn,
            issuing_authority_en: doc.issuing_authority_en,
            issuing_authority_kn: doc.issuing_authority_kn,
            is_mandatory: Boolean(doc.is_mandatory),
            schemes: [scheme]
          });
        }
      });
    });
    return Array.from(docMap.values());
  }

  renderCombinedChecklist(lang) {
    const section = document.getElementById('combinedChecklistSection');
    const body = document.getElementById('combinedChecklistBody');
    if (!section || !body) return;

    if (this.selectedSlugs.size === 0) {
      section.style.display = 'none';
      body.innerHTML = '';
      return;
    }

    const kn = lang === 'kn';
    const docs = this.buildCombinedDocs(this.selectedSlugs);
    section.style.display = 'block';

    if (!docs.length) {
      body.innerHTML = `<p style="font-size: var(--font-size-sm); color: var(--color-text-muted);">${kn ? 'ದಾಖಲೆ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ.' : 'No documents listed.'}</p>`;
      return;
    }

    const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    body.innerHTML = docs.map(d => {
      const docName = esc(kn ? d.name_kn : d.name_en);
      const auth = esc(kn ? d.issuing_authority_kn : d.issuing_authority_en);
      const schemeNames = esc(d.schemes.map(s => (kn ? s.title.kn : s.title.en)).join(', '));
      return `
        <div class="checklist-item">
          <input type="checkbox" class="checklist-checkbox" aria-label="${docName}" />
          <div class="checklist-details">
            <div class="doc-name">
              ${docName}
              ${d.is_mandatory ? `<span class="badge badge-state" style="margin-left: 6px;">${kn ? 'ಕಡ್ಡಾಯ' : 'Mandatory'}</span>` : ''}
            </div>
            <div class="doc-authority">🏛️ ${auth} • 📌 ${schemeNames}</div>
          </div>
        </div>
      `;
    }).join('');
  }
}

window.FacilitatorEngine = FacilitatorEngine;
if (typeof window !== 'undefined' && typeof window.evaluateAllSchemes !== 'function') {
  // Expose when loaded inside facilitator.html alongside eligibility-engine.js
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('facForm')) {
    window.facilitatorEngine = new FacilitatorEngine();
    window.facilitatorEngine.init();
  }
});
