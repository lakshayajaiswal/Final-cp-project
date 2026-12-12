/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Centers & Helplines Directory Engine (Phase 3)
 * Provides cascading District -> Taluk -> Panchayat dropdowns,
 * instant search, voice search (kn-IN / en-IN), one-tap dialing,
 * and WhatsApp/SMS rural sharing. Zero-build vanilla JavaScript.
 */

'use strict';

class CenterDirectoryEngine {
  constructor() {
    this.centers = [];
    this.helplines = [];
    this.filteredCenters = [];

    // Filter states
    this.selectedDistrict = 'all';
    this.selectedTaluk = 'all';
    this.selectedPanchayat = 'all';
    this.selectedType = 'all';
    this.searchQuery = '';

    // Voice recognition
    this.speechRecognition = null;
    this.isListening = false;
  }

  async init() {
    await Promise.all([this.fetchCenters(), this.fetchHelplines()]);

    this.parseUrlParams();
    this.populateDistricts();
    this.setupEventListeners();
    this.setupVoiceSearch();
    this.applyFilters();
    this.renderHelplines();

    // Re-render and re-populate on language toggle
    window.addEventListener('languageChanged', () => {
      this.populateDistricts(true);
      this.renderCenters();
      this.renderHelplines();
    });
  }

  async fetchCenters() {
    try {
      const res = await fetch('/data/centers.json');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      this.centers = await res.json();
      this.filteredCenters = [...this.centers];
    } catch (err) {
      console.error('[GramKalyan Centers] Failed to load centers:', err);
      const container = document.getElementById('centersContainer');
      const currentLang = window.i18n ? window.i18n.getLang() : 'kn';
      if (container) {
        container.innerHTML = `
          <div class="safety-box" style="grid-column: 1 / -1; margin-top: 1rem;">
            <p><strong>${currentLang === 'kn' ? 'ಸೇವಾ ಕೇಂದ್ರಗಳ ಮಾಹಿತಿ ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಿಲ್ಲ.' : 'Unable to load service centers data.'}</strong></p>
            <p>${currentLang === 'kn' ? 'ದಯವಿಟ್ಟು ಆಫ್‌ಲೈನ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಪುನಃ ಪ್ರಯತ್ನಿಸಿ.' : 'Please check your connection or try again.'}</p>
          </div>
        `;
      }
    }
  }

  async fetchHelplines() {
    try {
      const res = await fetch('/data/helplines.json');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      this.helplines = await res.json();
    } catch (err) {
      console.error('[GramKalyan Centers] Failed to load helplines:', err);
    }
  }

  parseUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const d = params.get('district');
    const t = params.get('taluk');
    const q = params.get('q');
    if (d) this.selectedDistrict = d.toLowerCase();
    if (t) this.selectedTaluk = t.toLowerCase();
    if (q) {
      this.searchQuery = q.toLowerCase();
      const input = document.getElementById('searchInput');
      if (input) input.value = q;
    }
  }

  getLang() {
    return window.i18n ? window.i18n.getLang() : 'kn';
  }

  t(key, fallback = '') {
    return window.i18n ? window.i18n.t(key, fallback) : (fallback || key);
  }

  /**
   * Populate District dropdown with unique 31 districts.
   */
  populateDistricts(keepSelection = false) {
    const districtSelect = document.getElementById('districtSelect');
    if (!districtSelect) return;

    const lang = this.getLang();
    const districtMap = new Map();

    this.centers.forEach(c => {
      if (c.district_id && !districtMap.has(c.district_id)) {
        districtMap.set(c.district_id, {
          id: c.district_id,
          name: lang === 'kn' ? (c.district_kn || c.district_en) : c.district_en
        });
      }
    });

    const sortedDistricts = Array.from(districtMap.values()).sort((a, b) => 
      a.name.localeCompare(b.name, lang === 'kn' ? 'kn' : 'en')
    );

    const allLabel = this.t('centers.select_district_all', '-- All Districts --');
    let html = `<option value="all">${allLabel}</option>`;
    sortedDistricts.forEach(d => {
      const selected = (keepSelection && this.selectedDistrict === d.id) ? 'selected' : '';
      html += `<option value="${d.id}" ${selected}>${d.name}</option>`;
    });

    districtSelect.innerHTML = html;

    if (this.selectedDistrict && this.selectedDistrict !== 'all') {
      districtSelect.value = this.selectedDistrict;
      this.populateTaluks(keepSelection);
    }
  }

  /**
   * Populate Taluk dropdown based on selected district.
   */
  populateTaluks(keepSelection = false) {
    const talukSelect = document.getElementById('talukSelect');
    const panchayatSelect = document.getElementById('panchayatSelect');
    if (!talukSelect) return;

    if (this.selectedDistrict === 'all') {
      talukSelect.innerHTML = `<option value="all">${this.t('centers.select_taluk_all', '-- All Taluks --')}</option>`;
      talukSelect.disabled = true;
      this.selectedTaluk = 'all';

      if (panchayatSelect) {
        panchayatSelect.innerHTML = `<option value="all">${this.t('centers.select_panchayat_all', '-- All Panchayats --')}</option>`;
        panchayatSelect.disabled = true;
        this.selectedPanchayat = 'all';
      }
      return;
    }

    const lang = this.getLang();
    const talukMap = new Map();

    this.centers
      .filter(c => c.district_id === this.selectedDistrict)
      .forEach(c => {
        if (c.taluk_id && !talukMap.has(c.taluk_id)) {
          talukMap.set(c.taluk_id, {
            id: c.taluk_id,
            name: lang === 'kn' ? (c.taluk_kn || c.taluk_en) : c.taluk_en
          });
        }
      });

    const sortedTaluks = Array.from(talukMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name, lang === 'kn' ? 'kn' : 'en')
    );

    const allLabel = this.t('centers.select_taluk_all', '-- All Taluks --');
    let html = `<option value="all">${allLabel}</option>`;
    sortedTaluks.forEach(t => {
      const selected = (keepSelection && this.selectedTaluk === t.id) ? 'selected' : '';
      html += `<option value="${t.id}" ${selected}>${t.name}</option>`;
    });

    talukSelect.innerHTML = html;
    talukSelect.disabled = false;

    if (this.selectedTaluk && this.selectedTaluk !== 'all') {
      talukSelect.value = this.selectedTaluk;
      this.populatePanchayats(keepSelection);
    } else {
      if (panchayatSelect) {
        panchayatSelect.innerHTML = `<option value="all">${this.t('centers.select_panchayat_all', '-- All Panchayats --')}</option>`;
        panchayatSelect.disabled = true;
        this.selectedPanchayat = 'all';
      }
    }
  }

  /**
   * Populate Panchayat dropdown based on selected taluk.
   */
  populatePanchayats(keepSelection = false) {
    const panchayatSelect = document.getElementById('panchayatSelect');
    if (!panchayatSelect) return;

    if (this.selectedTaluk === 'all') {
      panchayatSelect.innerHTML = `<option value="all">${this.t('centers.select_panchayat_all', '-- All Panchayats --')}</option>`;
      panchayatSelect.disabled = true;
      this.selectedPanchayat = 'all';
      return;
    }

    const lang = this.getLang();
    const panchayatSet = new Set();
    const panchayatList = [];

    this.centers
      .filter(c => c.district_id === this.selectedDistrict && c.taluk_id === this.selectedTaluk)
      .forEach(c => {
        const name = lang === 'kn' ? (c.panchayat_kn || c.panchayat_en) : c.panchayat_en;
        const key = (c.panchayat_en || '').toLowerCase();
        if (key && !panchayatSet.has(key)) {
          panchayatSet.add(key);
          panchayatList.push({ key, name });
        }
      });

    panchayatList.sort((a, b) => a.name.localeCompare(b.name, lang === 'kn' ? 'kn' : 'en'));

    const allLabel = this.t('centers.select_panchayat_all', '-- All Panchayats --');
    let html = `<option value="all">${allLabel}</option>`;
    panchayatList.forEach(p => {
      const selected = (keepSelection && this.selectedPanchayat === p.key) ? 'selected' : '';
      html += `<option value="${p.key}" ${selected}>${p.name}</option>`;
    });

    panchayatSelect.innerHTML = html;
    panchayatSelect.disabled = false;

    if (this.selectedPanchayat && this.selectedPanchayat !== 'all') {
      panchayatSelect.value = this.selectedPanchayat;
    }
  }

  setupEventListeners() {
    const searchInput = document.getElementById('searchInput');
    const clearBtn = document.getElementById('clearSearchBtn');
    const districtSelect = document.getElementById('districtSelect');
    const talukSelect = document.getElementById('talukSelect');
    const panchayatSelect = document.getElementById('panchayatSelect');
    const resetFiltersBtn = document.getElementById('resetFiltersBtn');

    // Instant search input
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.trim().toLowerCase();
        if (clearBtn) clearBtn.style.display = this.searchQuery ? 'flex' : 'none';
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

    // Cascading District change
    if (districtSelect) {
      districtSelect.addEventListener('change', (e) => {
        this.selectedDistrict = e.target.value;
        this.selectedTaluk = 'all';
        this.selectedPanchayat = 'all';
        this.populateTaluks(false);
        this.applyFilters();
      });
    }

    // Cascading Taluk change
    if (talukSelect) {
      talukSelect.addEventListener('change', (e) => {
        this.selectedTaluk = e.target.value;
        this.selectedPanchayat = 'all';
        this.populatePanchayats(false);
        this.applyFilters();
      });
    }

    // Cascading Panchayat change
    if (panchayatSelect) {
      panchayatSelect.addEventListener('change', (e) => {
        this.selectedPanchayat = e.target.value;
        this.applyFilters();
      });
    }

    // Center Type Chips
    const typeChips = document.querySelectorAll('.type-chips-wrapper .chip-btn[data-type]');
    typeChips.forEach(btn => {
      btn.addEventListener('click', () => {
        typeChips.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.selectedType = btn.getAttribute('data-type') || 'all';
        this.applyFilters();
      });
    });

    // Reset Filters button
    if (resetFiltersBtn) {
      resetFiltersBtn.addEventListener('click', () => {
        this.resetFilters();
      });
    }
  }

  resetFilters() {
    this.selectedDistrict = 'all';
    this.selectedTaluk = 'all';
    this.selectedPanchayat = 'all';
    this.selectedType = 'all';
    this.searchQuery = '';

    const searchInput = document.getElementById('searchInput');
    const clearBtn = document.getElementById('clearSearchBtn');
    const districtSelect = document.getElementById('districtSelect');

    if (searchInput) searchInput.value = '';
    if (clearBtn) clearBtn.style.display = 'none';
    if (districtSelect) districtSelect.value = 'all';

    const typeChips = document.querySelectorAll('.type-chips-wrapper .chip-btn[data-type]');
    typeChips.forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-type') === 'all');
    });

    this.populateTaluks(false);
    this.applyFilters();
  }

  setupVoiceSearch() {
    const micBtn = document.getElementById('micBtn');
    if (!micBtn) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      // Browser does not support Speech Recognition — hide gracefully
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
      if (searchInput) {
        searchInput.placeholder = this.t('search.voice_prompt', 'Listening, please speak...');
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
      console.warn('[GramKalyan Centers] Voice Search error:', event.error);
      this.stopVoiceSearch();
    };

    this.speechRecognition.onend = () => {
      this.stopVoiceSearch();
    };

    micBtn.addEventListener('click', () => {
      if (this.isListening) {
        this.speechRecognition.stop();
      } else {
        const lang = this.getLang();
        this.speechRecognition.lang = lang === 'kn' ? 'kn-IN' : 'en-IN';
        try {
          this.speechRecognition.start();
        } catch (err) {
          console.warn('[GramKalyan Centers] Speech start error:', err);
        }
      }
    });
  }

  stopVoiceSearch() {
    this.isListening = false;
    const micBtn = document.getElementById('micBtn');
    if (micBtn) micBtn.classList.remove('listening');
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.placeholder = this.t('centers.search_placeholder', 'Search centers...');
    }
  }

  applyFilters() {
    this.filteredCenters = this.centers.filter(c => {
      // District filter
      if (this.selectedDistrict !== 'all' && c.district_id !== this.selectedDistrict) {
        return false;
      }
      // Taluk filter
      if (this.selectedTaluk !== 'all' && c.taluk_id !== this.selectedTaluk) {
        return false;
      }
      // Panchayat filter
      if (this.selectedPanchayat !== 'all') {
        const pKey = (c.panchayat_en || '').toLowerCase();
        if (pKey !== this.selectedPanchayat) return false;
      }
      // Center Type filter
      if (this.selectedType !== 'all' && c.center_type !== this.selectedType) {
        return false;
      }
      // Search Query filter
      if (this.searchQuery) {
        const matchKn = (c.name_kn || '') + ' ' + (c.address_kn || '') + ' ' + (c.taluk_kn || '') + ' ' + (c.panchayat_kn || '') + ' ' + (c.district_kn || '');
        const matchEn = (c.name_en || '') + ' ' + (c.address_en || '') + ' ' + (c.taluk_en || '') + ' ' + (c.panchayat_en || '') + ' ' + (c.district_en || '');
        const matchPin = c.pincode || '';
        const combined = (matchKn + ' ' + matchEn + ' ' + matchPin).toLowerCase();
        if (!combined.includes(this.searchQuery)) {
          return false;
        }
      }
      return true;
    });

    this.updateResultsCount();
    this.renderCenters();
  }

  updateResultsCount() {
    const countEl = document.getElementById('resultsCount');
    if (!countEl) return;
    const count = this.filteredCenters.length;
    const countLabel = this.t('centers.found_count', 'centers found');
    countEl.textContent = `${count} ${countLabel}`;
  }

  renderCenters() {
    const container = document.getElementById('centersContainer');
    if (!container) return;

    if (this.filteredCenters.length === 0) {
      container.innerHTML = `
        <div class="safety-box" style="grid-column: 1 / -1; margin-top: 1rem; text-align: center;">
          <p style="font-size: 1.1rem; margin-bottom: 0.5rem;">🔍 <strong>${this.t('centers.no_results')}</strong></p>
        </div>
      `;
      return;
    }

    const lang = this.getLang();
    const html = this.filteredCenters.map(center => {
      const name = lang === 'kn' ? (center.name_kn || center.name_en) : center.name_en;
      const address = lang === 'kn' ? (center.address_kn || center.address_en) : center.address_en;
      const hours = lang === 'kn' ? (center.working_hours_kn || center.working_hours_en) : center.working_hours_en;
      const operator = lang === 'kn' ? (center.operator_name_kn || center.operator_name_en) : center.operator_name_en;

      // Type Badge
      let badgeClass = 'center-badge--grama_one';
      let badgeLabel = 'Grama One';
      if (center.center_type === 'bapuji_seva_kendra') {
        badgeClass = 'center-badge--bapuji_seva_kendra';
        badgeLabel = lang === 'kn' ? 'ಬಾಪೂಜಿ ಸೇವಾ ಕೇಂದ್ರ' : 'Bapuji Seva Kendra';
      } else if (center.center_type === 'seva_sindhu') {
        badgeClass = 'center-badge--seva_sindhu';
        badgeLabel = lang === 'kn' ? 'ಸೇವಾ ಸಿಂಧು' : 'Seva Sindhu';
      } else {
        badgeLabel = lang === 'kn' ? 'ಗ್ರಾಮ ಒನ್' : 'Grama One';
      }

      // Services chips (up to 4)
      const serviceChips = (center.services || []).slice(0, 4).map(s => 
        `<span class="center-service-tag">${s}</span>`
      ).join('');

      // WhatsApp / SMS Share Payload
      const siteCenterUrl = (typeof window !== 'undefined' && window.location?.origin && window.location.origin.startsWith('http'))
        ? window.location.origin + '/centers.html'
        : 'https://final-cp-project.pages.dev/centers.html';
      const shareText = encodeURIComponent(
        `🏛️ ${name}\n📍 ${address}\n📞 ${center.contact_phone}\n🕒 ${hours}\n\n👉 GramKalyan: ${siteCenterUrl}`
      );

      // Google Maps query URL
      const mapsQuery = encodeURIComponent(`${center.name_en}, ${center.address_en}`);
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;

      return `
        <article class="center-card" data-id="${center.id}">
          <div>
            <div class="center-card-header">
              <h3 class="center-card-title">${name}</h3>
              <span class="center-badge ${badgeClass}">${badgeLabel}</span>
            </div>

            <p class="center-address">📍 ${address}</p>

            <ul class="center-meta-list">
              <li class="center-meta-item">
                <strong>🕒 ${this.t('centers.hours', 'Working Hours:')}</strong> ${hours}
              </li>
              ${operator ? `
                <li class="center-meta-item">
                  <strong>👤 ${this.t('centers.operator', 'Operator:')}</strong> ${operator}
                </li>
              ` : ''}
              <li class="center-meta-item">
                <strong>📮 ${this.t('centers.pincode', 'PIN Code:')}</strong> ${center.pincode}
              </li>
            </ul>

            ${serviceChips ? `
              <div class="center-services-list" aria-label="Offered Services">
                ${serviceChips}
              </div>
            ` : ''}
          </div>

          <div class="center-actions">
            <a href="tel:${center.contact_phone}" class="btn-dial" aria-label="Call center at ${center.contact_phone}">
              ${this.t('centers.call_btn', '📞 Call Now')}
            </a>
            <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="btn-map" aria-label="View center on Google Maps">
              ${this.t('centers.directions_btn', '📍 Directions')}
            </a>
            <a href="https://api.whatsapp.com/send?text=${shareText}" target="_blank" rel="noopener noreferrer" class="btn-share-icon" title="Share on WhatsApp" aria-label="Share center details on WhatsApp">
              💬
            </a>
            <a href="sms:?body=${shareText}" class="btn-share-icon" title="Send SMS" aria-label="Send center details via SMS">
              ✉️
            </a>
          </div>
        </article>
      `;
    }).join('');

    container.innerHTML = html;
  }

  renderHelplines() {
    const container = document.getElementById('helplinesContainer');
    if (!container || !this.helplines.length) return;

    const lang = this.getLang();
    const html = this.helplines.map(item => {
      const name = lang === 'kn' ? (item.name_kn || item.name_en) : item.name_en;
      const dept = lang === 'kn' ? (item.department_kn || item.department_en) : item.department_en;
      const hours = lang === 'kn' ? (item.operating_hours_kn || item.operating_hours_en) : item.operating_hours_en;
      const purpose = lang === 'kn' ? (item.purpose_kn || item.purpose_en) : item.purpose_en;

      let cardClass = 'helpline-card';
      if (item.category === 'emergency') cardClass += ' helpline-card--emergency';
      else if (item.category === 'women_safety') cardClass += ' helpline-card--women';
      else if (item.category === 'senior_citizens') cardClass += ' helpline-card--senior';

      return `
        <article class="${cardClass}" data-id="${item.id}">
          <div>
            <div class="helpline-header">
              <a href="tel:${item.number}" class="helpline-number" aria-label="Call helpline ${item.number}">
                📞 ${item.number}
              </a>
              ${item.is_toll_free ? `
                <span class="badge badge--success" style="font-size: 0.75rem;">
                  ${this.t('helplines.toll_free', 'Toll-Free')}
                </span>
              ` : ''}
            </div>

            <h3 class="helpline-title">${name}</h3>
            <p class="helpline-dept">${dept}</p>
            <p class="helpline-purpose">${purpose}</p>

            <div class="helpline-meta-row">
              <div><strong>${this.t('helplines.operating_hours', 'Hours:')}</strong> ${hours}</div>
              <div><strong>${this.t('helplines.verified_date', 'Verified on:')}</strong> ${item.verification_date}</div>
            </div>
          </div>

          <a href="tel:${item.number}" class="helpline-call-btn" aria-label="Call ${item.number} toll-free now">
            📞 ${this.t('helplines.call_now', 'Call Toll-Free')} (${item.number})
          </a>
        </article>
      `;
    }).join('');

    container.innerHTML = html;
  }
}

// Instantiate engine when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.centerEngine = new CenterDirectoryEngine();
  window.centerEngine.init();
});
