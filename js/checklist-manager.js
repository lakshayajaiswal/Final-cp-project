/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Checklist Manager (TASK-2.2)
 * Standalone localStorage-backed document checklist engine.
 * Handles readiness scoring, mandatory-document warnings, and state persistence.
 * Anonymous users: state saved in localStorage.
 * Authenticated users (Phase 4): state will be synced to Supabase user_checklists.
 */

'use strict';

class ChecklistManager {
  /**
   * @param {string} schemeSlug  — unique scheme slug for namespacing localStorage keys
   * @param {Array}  documents   — array of document objects from schemes.json
   */
  constructor(schemeSlug, documents) {
    this.schemeSlug = schemeSlug;
    this.documents  = documents || [];
    this._storageKey = 'gk_checklist_' + schemeSlug;
    this._state = this._load();
  }

  /** Load saved state from localStorage */
  _load() {
    try {
      return JSON.parse(localStorage.getItem(this._storageKey) || '{}');
    } catch (e) {
      return {};
    }
  }

  /** Persist current state to localStorage */
  _save() {
    try {
      localStorage.setItem(this._storageKey, JSON.stringify(this._state));
    } catch (e) {
      console.warn('[ChecklistManager] localStorage write failed:', e);
    }
  }

  /** Mark a document code as checked or unchecked */
  setChecked(docCode, isChecked) {
    this._state[docCode] = !!isChecked;
    this._save();
    if (typeof window !== 'undefined' && window.gkAuth && window.gkAuth.isAuthenticated()) {
      window.gkAuth.syncChecklistItemToCloud(this.schemeSlug, docCode, !!isChecked);
    }
  }

  /** Return true if a document is checked */
  isChecked(docCode) {
    return !!this._state[docCode];
  }

  /**
   * Compute readiness score: percentage of ALL docs checked (0–100).
   * @returns {number}
   */
  readinessScore() {
    if (this.documents.length === 0) return 0;
    const checked = this.documents.filter(d => this._state[d.code]).length;
    return Math.round((checked / this.documents.length) * 100);
  }

  /**
   * Check whether all MANDATORY documents are ticked.
   * @returns {boolean}
   */
  allMandatoryChecked() {
    return this.documents
      .filter(d => d.is_mandatory)
      .every(d => this._state[d.code]);
  }

  /**
   * List mandatory documents that are still unchecked.
   * @returns {Array<Object>}
   */
  missingMandatoryDocs() {
    return this.documents.filter(d => d.is_mandatory && !this._state[d.code]);
  }

  /** Clear all checklist state for this scheme */
  reset() {
    this._state = {};
    try {
      localStorage.removeItem(this._storageKey);
    } catch (e) {}
  }

  /**
   * Render the full checklist DOM into a container element and attach listeners.
   * @param {HTMLElement} container
   * @param {string} lang — 'kn' or 'en'
   * @param {Function} [onScoreChange] — called with (score, allMandatoryDone) on any change
   */
  render(container, lang, onScoreChange) {
    if (!container) return;
    const kn = lang === 'kn';

    container.innerHTML = this.documents.map(doc => {
      const name      = kn ? doc.name_kn      : doc.name_en;
      const authority = kn ? doc.issuing_authority_kn : doc.issuing_authority_en;
      const checked   = this.isChecked(doc.code);
      const mandBadge = doc.is_mandatory
        ? '<span class="badge badge-state" style="margin-left:6px">' + (kn ? 'ಕಡ್ಡಾಯ' : 'Mandatory') + '</span>'
        : '<span class="badge" style="margin-left:6px;background:#e5e7eb;color:#374151">' + (kn ? 'ಐಚ್ಛಿಕ' : 'Optional') + '</span>';

      return '<div class="checklist-item" data-code="' + doc.code + '">' +
        '<input type="checkbox" id="cl_' + doc.code + '" class="checklist-checkbox"' +
        ' data-doc-code="' + doc.code + '"' + (checked ? ' checked' : '') + '/>' +
        '<div class="checklist-details">' +
        '<label for="cl_' + doc.code + '" class="doc-name" style="cursor:pointer">' +
        name + mandBadge + '</label>' +
        '<div class="doc-authority">🏛️ ' + authority + '</div>' +
        '</div></div>';
    }).join('');

    // Attach change listeners
    container.querySelectorAll('.checklist-checkbox').forEach(cb => {
      cb.addEventListener('change', () => {
        this.setChecked(cb.getAttribute('data-doc-code'), cb.checked);
        if (onScoreChange) onScoreChange(this.readinessScore(), this.allMandatoryChecked());
      });
    });
  }
}

window.ChecklistManager = ChecklistManager;
