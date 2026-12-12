/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Catalog & Search Engine
 * Zero-build, fast client-side scheme discovery with instant search,
 * sector filter chips, department selector, and Web Speech API voice search.
 */

class SchemeCatalog {
  constructor() {
    this.schemes = [];
    this.filteredSchemes = [];
    this.savedSlugs = new Set();
    this.activeGovt = 'all';
    this.activeSector = 'all';
    this.activeDepartment = 'all';
    this.searchQuery = '';
    this.speechRecognition = null;
    this.isListening = false;
  }

  async init() {
    await this.fetchSchemes();
    await this.refreshSavedSlugs();
    this.setupEventListeners();
    this.setupVoiceSearch();
    this.render();

    // Listen for language change to re-render bilingual strings
    window.addEventListener('languageChanged', () => {
      this.populateDepartmentFilter();
      this.render();
    });

    window.addEventListener('gkAuthStateChanged', async () => {
      await this.refreshSavedSlugs();
      this.render();
    });

    window.addEventListener('gkSavedSchemesChanged', async () => {
      await this.refreshSavedSlugs();
      this.render();
    });
  }

  async refreshSavedSlugs() {
    if (window.gkAuth && window.gkAuth.isAuthenticated()) {
      try {
        const saved = await window.gkAuth.getSavedSchemes();
        this.savedSlugs = new Set((saved || []).map(s => s.slug));
      } catch (_) {
        this.savedSlugs = new Set();
      }
    } else {
      this.savedSlugs = new Set();
    }
  }

  async fetchSchemes() {
    try {
      const response = await fetch('/data/schemes.json');
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      this.schemes = await response.json();
      this.filteredSchemes = [...this.schemes];
      const countEl = document.getElementById('heroSchemeCount');
      if (countEl) countEl.textContent = String(this.schemes.length);
      this.populateDepartmentFilter();
    } catch (err) {
      console.error('[GramKalyan Catalog] Failed to load schemes:', err);
      const container = document.getElementById('schemesContainer');
      const currentLang = window.i18n ? window.i18n.getLang() : 'kn';
      if (container) {
        container.innerHTML = `
          <div class="safety-box" style="margin-top: 2rem;">
            <p><strong>${currentLang === 'kn' ? 'ಮಾಹಿತಿ ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ.' : 'Unable to load scheme data.'}</strong></p>
            <p>${currentLang === 'kn' ? 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕವನ್ನು ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಪುನಃ ಪ್ರಯತ್ನಿಸಿ.' : 'Please check your internet connection or try again.'}</p>
          </div>
        `;
      }
    }
  }

  populateDepartmentFilter() {
    const deptSelect = document.getElementById('deptSelect');
    if (!deptSelect) return;

    const currentLang = window.i18n ? window.i18n.getLang() : 'kn';
    const departments = new Map();

    this.schemes.forEach(s => {
      if (s.department && s.department.code) {
        const name = currentLang === 'kn' ? s.department.name_kn : s.department.name_en;
        departments.set(s.department.code, name);
      }
    });

    const allLabel = window.i18n ? window.i18n.t('filter.dept_all') : 'All Departments';
    let html = `<option value="all">${allLabel}</option>`;
    departments.forEach((name, code) => {
      const selected = this.activeDepartment === code ? 'selected' : '';
      html += `<option value="${code}" ${selected}>${name}</option>`;
    });
    deptSelect.innerHTML = html;
  }

  setupEventListeners() {
    const searchInput = document.getElementById('searchInput');
    const clearBtn = document.getElementById('clearSearchBtn');
    const deptSelect = document.getElementById('deptSelect');

    // Instant search input listener
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.trim().toLowerCase();
        if (clearBtn) {
          clearBtn.style.display = this.searchQuery ? 'flex' : 'none';
        }
        this.applyFilters();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (searchInput) {
          searchInput.value = '';
          this.searchQuery = '';
          clearBtn.style.display = 'none';
          this.applyFilters();
          searchInput.focus();
        }
      });
    }

    // Government toggle listener (All / Central Govt / Karnataka State)
    const govtBtns = document.querySelectorAll('.govt-filter-btn[data-govt]');
    govtBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        govtBtns.forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        this.activeGovt = btn.getAttribute('data-govt') || 'all';
        this.applyFilters();
      });
    });

    // Sector chips listener
    const chipBtns = document.querySelectorAll('.chip-btn[data-sector]');
    chipBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        chipBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeSector = btn.getAttribute('data-sector') || 'all';
        this.applyFilters();
      });
    });

    // Department filter change
    if (deptSelect) {
      deptSelect.addEventListener('change', (e) => {
        this.activeDepartment = e.target.value;
        this.applyFilters();
      });
    }
  }

  setupVoiceSearch() {
    const micBtn = document.getElementById('micBtn');
    if (!micBtn) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      // Browser does not support Web Speech API — hide mic button gracefully
      micBtn.style.display = 'none';
      return;
    }

    this.speechRecognition = new SpeechRecognition();
    this.speechRecognition.continuous = false;
    this.speechRecognition.interimResults = false;

    this.speechRecognition.onstart = () => {
      this.isListening = true;
      micBtn.classList.add('listening');
      const searchInput = document.getElementById('searchInput');
      if (searchInput && window.i18n) {
        searchInput.placeholder = window.i18n.t('search.voice_prompt');
      }
    };

    this.speechRecognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      const searchInput = document.getElementById('searchInput');
      if (searchInput) {
        searchInput.value = transcript;
        this.searchQuery = transcript.toLowerCase();
        const clearBtn = document.getElementById('clearSearchBtn');
        if (clearBtn) clearBtn.style.display = 'flex';
        this.applyFilters();
      }
    };

    this.speechRecognition.onerror = (event) => {
      console.warn('[GramKalyan Voice Search] Recognition error:', event.error);
      this.stopVoiceSearch();
    };

    this.speechRecognition.onend = () => {
      this.stopVoiceSearch();
    };

    micBtn.addEventListener('click', () => {
      if (this.isListening) {
        this.speechRecognition.stop();
      } else {
        const lang = window.i18n ? window.i18n.getLang() : 'kn';
        this.speechRecognition.lang = lang === 'kn' ? 'kn-IN' : 'en-IN';
        try {
          this.speechRecognition.start();
        } catch (err) {
          console.warn('[GramKalyan Voice] Already started', err);
        }
      }
    });
  }

  stopVoiceSearch() {
    this.isListening = false;
    const micBtn = document.getElementById('micBtn');
    if (micBtn) micBtn.classList.remove('listening');
    const searchInput = document.getElementById('searchInput');
    if (searchInput && window.i18n) {
      searchInput.placeholder = window.i18n.t('search.placeholder');
    }
  }

  applyFilters() {
    this.filteredSchemes = this.schemes.filter(scheme => {
      // 0. Government sponsor match
      let matchesGovt = true;
      if (this.activeGovt === 'central_govt') {
        matchesGovt = scheme.sponsoring_government === 'central_govt' || scheme.sponsoring_government === 'centrally_sponsored';
      } else if (this.activeGovt === 'karnataka_state') {
        matchesGovt = scheme.sponsoring_government === 'karnataka_state' || scheme.sponsoring_government === 'centrally_sponsored';
      }

      // 1. Sector match
      let matchesSector = true;
      if (this.activeSector !== 'all') {
        const dept = (scheme.department && scheme.department.code) || '';
        const benefitType = (scheme.benefits && scheme.benefits.type) || '';
        switch (this.activeSector) {
          case 'agri':
            matchesSector = dept === 'AGRI';
            break;
          case 'pension':
            matchesSector = dept === 'REV' || benefitType === 'pension';
            break;
          case 'women':
            matchesSector = dept === 'WCD' || scheme.slug === 'shakti-scheme' || scheme.slug === 'udyogini-karnataka';
            break;
          case 'housing':
            matchesSector = dept === 'HOUSING';
            break;
          case 'employment':
            matchesSector = dept === 'MSME' || dept === 'RDPR';
            break;
          case 'social':
            matchesSector = dept === 'SWD' || scheme.slug === 'karnataka-disability-pension' || scheme.slug === 'nsap-pension';
            break;
          case 'energy':
            matchesSector = dept === 'ENERGY';
            break;
          case 'food':
            matchesSector = dept === 'FCS';
            break;
          case 'youth':
            matchesSector = dept === 'SKILL' || dept === 'EDU' || scheme.slug === 'post-matric-scholarship';
            break;
          case 'transport':
            matchesSector = dept === 'TRANS';
            break;
          case 'health':
            matchesSector = dept === 'HEALTH';
            break;
          default:
            matchesSector = true;
        }
      }

      // 2. Department match
      let matchesDept = true;
      if (this.activeDepartment !== 'all') {
        matchesDept = scheme.department && scheme.department.code === this.activeDepartment;
      }

      // 3. Search query match
      let matchesSearch = true;
      if (this.searchQuery) {
        const titleEn = (scheme.title && scheme.title.en) || '';
        const titleKn = (scheme.title && scheme.title.kn) || '';
        const summaryEn = (scheme.summary && scheme.summary.en) || '';
        const summaryKn = (scheme.summary && scheme.summary.kn) || '';
        const deptEn = (scheme.department && scheme.department.name_en) || '';
        const deptKn = (scheme.department && scheme.department.name_kn) || '';

        const fullSearchString = `${titleEn} ${titleKn} ${summaryEn} ${summaryKn} ${deptEn} ${deptKn}`.toLowerCase();
        matchesSearch = fullSearchString.includes(this.searchQuery);
      }

      return matchesGovt && matchesSector && matchesDept && matchesSearch;
    });

    this.render();
  }

  render() {
    const container = document.getElementById('schemesContainer');
    if (!container) return;

    if (this.filteredSchemes.length === 0) {
      const notFoundText = window.i18n ? window.i18n.t('card.not_found') : 'No matching schemes found.';
      container.innerHTML = `
        <div class="safety-box" style="grid-column: 1 / -1; text-align: center; padding: 3rem 1rem;">
          <p style="font-size: var(--font-size-lg); font-weight: 700; margin-bottom: 1rem;">${notFoundText}</p>
        </div>
      `;
      return;
    }

    const currentLang = window.i18n ? window.i18n.getLang() : 'kn';

    container.innerHTML = this.filteredSchemes.map(scheme => {
      const title = currentLang === 'kn' ? scheme.title.kn : scheme.title.en;
      const summary = currentLang === 'kn' ? scheme.summary.kn : scheme.summary.en;
      const deptName = currentLang === 'kn' ? scheme.department.name_kn : scheme.department.name_en;
      const benefitDesc = currentLang === 'kn' ? scheme.benefits.description_kn : scheme.benefits.description_en;

      // Government Badge
      const isKarnataka = scheme.sponsoring_government === 'karnataka_state';
      const isJoint = scheme.sponsoring_government === 'centrally_sponsored';
      const govtBadgeClass = isKarnataka ? 'badge-state' : 'badge-central';
      const govtBadgeText = window.i18n
        ? (isKarnataka
            ? window.i18n.t('badge.karnataka')
            : (isJoint ? window.i18n.t('badge.centrally_sponsored') : window.i18n.t('badge.central')))
        : (isKarnataka ? 'Karnataka State' : (isJoint ? 'Centrally Sponsored' : 'Central Govt'));

      // Status Badge
      const isVerified = scheme.status === 'published' || scheme.governance?.verification_date;
      const statusBadgeClass = isVerified ? 'badge-verified' : 'badge-draft';
      const statusBadgeText = window.i18n
        ? (isVerified ? window.i18n.t('badge.verified') : window.i18n.t('badge.draft'))
        : (isVerified ? 'Verified' : 'Draft');

      const verificationDate = scheme.governance?.verification_date || '2026-10-26';
      const verificationPrefix = window.i18n ? window.i18n.t('card.verified_on') : 'Verified:';
      const viewDetailText = window.i18n ? window.i18n.t('card.view_detail') : 'View Details';
      const applyPortalText = window.i18n ? window.i18n.t('card.apply_portal') : 'Apply on Portal';

      const officialPortalUrl = scheme.application_process?.official_portal_url || scheme.department?.official_portal;
      const isSaved = this.savedSlugs.has(scheme.slug);
      const saveAria = currentLang === 'kn'
        ? (isSaved ? 'ಉಳಿಸಿದ ಯೋಜನೆಯಿಂದ ತೆಗೆದುಹಾಕಿ' : 'ಯೋಜನೆಯನ್ನು ಉಳಿಸಿ')
        : (isSaved ? 'Remove bookmark' : 'Save scheme bookmark');

      return `
        <article class="scheme-card" data-slug="${scheme.slug}">
          <div class="card-header">
            <div class="card-top-meta">
              <div class="badges-row">
                <span class="badge ${govtBadgeClass}">${govtBadgeText}</span>
                <span class="badge ${statusBadgeClass}">✓ ${statusBadgeText}</span>
              </div>
              <button
                type="button"
                class="bookmark-icon-btn ${isSaved ? 'is-saved' : ''}"
                data-bookmark-slug="${scheme.slug}"
                aria-label="${saveAria}"
                aria-pressed="${isSaved ? 'true' : 'false'}"
                title="${saveAria}">
                ${isSaved ? '★' : '☆'}
              </button>
            </div>
            <h3 class="scheme-card-title">${title}</h3>
            <p class="scheme-dept-name">${deptName}</p>
          </div>

          <div class="benefit-highlight-box">
            <span class="benefit-box-kicker">${window.i18n ? window.i18n.t('card.benefit_label') : 'Benefit:'}</span>
            <div class="benefit-amount">${benefitDesc}</div>
          </div>

          <p class="card-summary">${summary}</p>

          <div class="card-verified-row">
            <span>📅 ${verificationPrefix} <strong>${verificationDate}</strong></span>
          </div>

          <div class="card-footer">
            <a href="/scheme-detail.html?slug=${scheme.slug}" class="btn btn-outline card-action-btn">
              ${viewDetailText}
            </a>
            ${officialPortalUrl ? `
              <a href="${officialPortalUrl}" class="btn btn-primary card-action-btn official-link" data-external-portal="${officialPortalUrl}">
                ${applyPortalText} ↗
              </a>
            ` : ''}
          </div>
        </article>
      `;
    }).join('');

    container.querySelectorAll('.bookmark-icon-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const slug = btn.getAttribute('data-bookmark-slug');
        await this.toggleBookmark(slug);
      });
    });
  }

  async toggleBookmark(slug) {
    const lang = window.i18n ? window.i18n.getLang() : 'kn';
    if (!window.gkAuth || !window.gkAuth.isAuthenticated()) {
      const msg = lang === 'kn'
        ? 'ಯೋಜನೆಯನ್ನು ಉಳಿಸಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ ಖಾತೆಗೆ ಲಾಗಿನ್ ಆಗಿ (ನನ್ನ ಖಾತೆ ಪುಟಕ್ಕೆ ಹೋಗಬೇಕೆ?)'
        : 'Please sign in on My Profile to save schemes across devices. Open My Profile now?';
      if (window.confirm(msg)) {
        window.location.href = '/profile.html';
      }
      return;
    }

    const scheme = this.schemes.find(s => s.slug === slug);
    if (!scheme) return;

    try {
      if (this.savedSlugs.has(slug)) {
        await window.gkAuth.removeSavedScheme(slug);
      } else {
        await window.gkAuth.saveScheme(scheme);
      }
    } catch (err) {
      alert(err.message || 'Could not update saved scheme.');
    }
  }
}

// Auto-instantiate on page load if container exists
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('schemesContainer')) {
    window.catalog = new SchemeCatalog();
    window.catalog.init();
  }
});
