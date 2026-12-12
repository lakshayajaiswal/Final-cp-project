/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Eligibility Engine (eligibility-engine.js)
 * Implements TASK-2.1: single-question-per-screen deterministic rule-based wizard.
 * All evaluation runs client-side; answers are NEVER transmitted over network.
 * Schemes with verification_status !== 'verified' return "not enough verified data".
 */

'use strict';

/* ── WIZARD QUESTION FLOW ─────────────────────────────────────────── */
const WIZARD_STEPS = [
  {
    id: 'gender',
    type: 'choice',
    question_kn: 'ನಿಮ್ಮ ಲಿಂಗ ಯಾವುದು?',
    question_en: 'What is your gender?',
    options: [
      { value: 'female', label_kn: 'ಮಹಿಳೆ',  label_en: 'Female' },
      { value: 'male',   label_kn: 'ಪುರುಷ',  label_en: 'Male' },
      { value: 'other',  label_kn: 'ಇತರೆ',   label_en: 'Other' }
    ]
  },
  {
    id: 'age',
    type: 'number',
    question_kn: 'ನಿಮ್ಮ ವಯಸ್ಸು ಎಷ್ಟು? (ವರ್ಷಗಳಲ್ಲಿ)',
    question_en: 'What is your age? (in years)',
    min: 1, max: 120,
    unit_kn: 'ವರ್ಷ', unit_en: 'years'
  },
  {
    id: 'caste_category',
    type: 'choice',
    question_kn: 'ನಿಮ್ಮ ಸಾಮಾಜಿಕ ವರ್ಗ ಯಾವುದು?',
    question_en: 'What is your social category?',
    options: [
      { value: 'SC',       label_kn: 'ಪರಿಶಿಷ್ಟ ಜಾತಿ',               label_en: 'Scheduled Caste (SC)' },
      { value: 'ST',       label_kn: 'ಪರಿಶಿಷ್ಟ ಪಂಗಡ',               label_en: 'Scheduled Tribe (ST)' },
      { value: 'OBC',      label_kn: 'ಇತರ ಹಿಂದುಳಿದ ವರ್ಗ',          label_en: 'Other Backward Class (OBC)' },
      { value: 'General',  label_kn: 'ಸಾಮಾನ್ಯ ವರ್ಗ',               label_en: 'General Category' },
      { value: 'Minority', label_kn: 'ಅಲ್ಪಸಂಖ್ಯಾತ',                label_en: 'Minority' },
      { value: 'prefer_not_to_say', label_kn: 'ಹೇಳಲು ಇಚ್ಛಿಸುವುದಿಲ್ಲ (ಬಿಟ್ಟುಬಿಡಿ)', label_en: 'Prefer not to say (Skip)' }
    ]
  },
  {
    id: 'ration_card_type',
    type: 'choice',
    question_kn: 'ನಿಮ್ಮ ಪಡಿತರ ಚೀಟಿ ವಿಧ ಯಾವುದು?',
    question_en: 'What type of ration card do you hold?',
    options: [
      { value: 'AAY',  label_kn: 'ಅಂತ್ಯೋದಯ',                    label_en: 'Antyodaya (AAY)' },
      { value: 'BPL',  label_kn: 'ಬಡತನ ರೇಖೆ ಕೆಳಗಿನವರು (ಬಿಪಿಎಲ್)',  label_en: 'Below Poverty Line (BPL)' },
      { value: 'APL',  label_kn: 'ಬಡತನ ರೇಖೆ ಮೇಲಿನವರು (ಎಪಿಎಲ್)',   label_en: 'Above Poverty Line (APL)' },
      { value: 'none', label_kn: 'ಪಡಿತರ ಚೀಟಿ ಇಲ್ಲ',              label_en: 'No Ration Card' }
    ]
  },
  {
    id: 'annual_income_inr',
    type: 'choice',
    question_kn: 'ನಿಮ್ಮ ವಾರ್ಷಿಕ ಕುಟುಂಬ ಆದಾಯ ಎಷ್ಟು?',
    question_en: 'What is your annual household income?',
    options: [
      { value: 50000,  label_kn: '₹೫೦,೦೦೦ ವರೆಗೆ',               label_en: 'Up to Rs.50,000' },
      { value: 100000, label_kn: '₹೫೦,೦೦೧ – ₹೧,೦೦,೦೦೦',         label_en: 'Rs.50,001 - Rs.1,00,000' },
      { value: 200000, label_kn: '₹೧,೦೦,೦೦೧ – ₹೨,೦೦,೦೦೦',       label_en: 'Rs.1,00,001 - Rs.2,00,000' },
      { value: 500000, label_kn: '₹೨,೦೦,೦೦೧ – ₹೫,೦೦,೦೦೦',       label_en: 'Rs.2,00,001 - Rs.5,00,000' },
      { value: 999999, label_kn: '₹೫,೦೦,೦೦೦ ಕ್ಕಿಂತ ಹೆಚ್ಚು',     label_en: 'Above Rs.5,00,000' },
      { value: 'prefer_not_to_say', label_kn: 'ಹೇಳಲು ಇಚ್ಛಿಸುವುದಿಲ್ಲ (ಬಿಟ್ಟುಬಿಡಿ)', label_en: 'Prefer not to say (Skip)' }
    ]
  },
  {
    id: 'land_holding_acres',
    type: 'choice',
    question_kn: 'ನಿಮ್ಮ ಕೃಷಿ ಭೂಮಿ ಎಷ್ಟು ಎಕರೆ?',
    question_en: 'How many acres of agricultural land do you own?',
    options: [
      { value: 0,   label_kn: 'ಭೂಮಿ ಇಲ್ಲ',         label_en: 'No Land' },
      { value: 2,   label_kn: '2 ಎಕರೆ ವರೆಗೆ',       label_en: 'Up to 2 acres' },
      { value: 5,   label_kn: '2.01 - 5 ಎಕರೆ',      label_en: '2.01 - 5 acres' },
      { value: 10,  label_kn: '5.01 - 10 ಎಕರೆ',     label_en: '5.01 - 10 acres' },
      { value: 999, label_kn: '10 ಎಕರೆ ಮೇಲೆ',       label_en: 'Above 10 acres' }
    ]
  },
  {
    id: 'receives_existing_pension',
    type: 'yesno',
    question_kn: 'ನೀವು ಸರ್ಕಾರದ ಯಾವುದೇ ಪಿಂಚಣಿ / ಮಾಸಿಕ ಸಹಾಯ ಪಡೆಯುತ್ತಿದ್ದೀರಾ?',
    question_en: 'Are you currently receiving any government pension or monthly assistance?'
  },
  {
    id: 'pays_income_tax',
    type: 'yesno',
    question_kn: 'ನೀವು ಅಥವಾ ನಿಮ್ಮ ಜೀವನಸಂಗಾತಿ ಆದಾಯ ತೆರಿಗೆ ಪಾವತಿಸುತ್ತೀರಾ?',
    question_en: 'Do you or your spouse file Income Tax returns?'
  },
  {
    id: 'is_head_of_household_on_ration_card',
    type: 'yesno',
    question_kn: 'ನೀವು ಪಡಿತರ ಚೀಟಿಯಲ್ಲಿ ಮನೆಯ ಯಜಮಾನ/ಯಜಮಾನಿ ಎಂದು ಗುರುತಿಸಲ್ಪಟ್ಟಿದ್ದೀರಾ?',
    question_en: 'Are you listed as the Head of Household on the ration card?'
  }
];

/* ── ELIGIBILITY EVALUATOR ───────────────────────────────────────── */
function evaluateScheme(scheme, answers, lang) {
  const elig = scheme.eligibility;
  if (!elig || elig.verification_status !== 'verified') {
    return {
      result: 'unverified',
      reasons: [
        lang === 'kn'
          ? 'ಈ ಯೋಜನೆಯ ಅರ್ಹತಾ ಮಾನದಂಡಗಳು ಇನ್ನೂ ಅಧಿಕೃತ ಮೂಲದಿಂದ ಪರಿಶೀಲಿಸಲಾಗಿಲ್ಲ.'
          : 'Eligibility criteria for this scheme are not yet verified from an official source.'
      ]
    };
  }

  const reasons = [];
  let ineligible = false;
  let conditional = false;

  if (elig.gender && elig.gender !== 'all') {
    if (answers.gender !== elig.gender) {
      ineligible = true;
      reasons.push(lang === 'kn'
        ? 'ಈ ಯೋಜನೆ ' + (elig.gender === 'female' ? 'ಮಹಿಳೆಯರಿಗೆ' : 'ಪುರುಷರಿಗೆ') + ' ಮಾತ್ರ.'
        : 'This scheme is for ' + (elig.gender === 'female' ? 'women' : 'men') + ' only.');
    }
  }

  if (elig.min_age !== null && answers.age < elig.min_age) {
    ineligible = true;
    reasons.push(lang === 'kn'
      ? 'ಕನಿಷ್ಠ ವಯಸ್ಸು ' + elig.min_age + ' ವರ್ಷ ಆಗಿರಬೇಕು.'
      : 'Minimum age required is ' + elig.min_age + ' years.');
  }
  if (elig.max_age !== null && answers.age > elig.max_age) {
    ineligible = true;
    reasons.push(lang === 'kn'
      ? 'ಗರಿಷ್ಠ ವಯಸ್ಸು ' + elig.max_age + ' ವರ್ಷ.'
      : 'Maximum age allowed is ' + elig.max_age + ' years.');
  }

  if (elig.caste_categories && elig.caste_categories.length > 0 && !elig.caste_categories.includes('all')) {
    if (answers.caste_category === 'prefer_not_to_say') {
      const coversAllFive = ['SC', 'ST', 'OBC', 'General', 'Minority'].every(c => elig.caste_categories.includes(c));
      if (!coversAllFive) {
        conditional = true;
        reasons.push(lang === 'kn'
          ? 'ಸಾಮಾಜಿಕ ವರ್ಗವನ್ನು ನಮೂದಿಸಿಲ್ಲ — ಈ ಯೋಜನೆಯು ' + elig.caste_categories.join(', ') + ' ವರ್ಗಗಳಿಗೆ ಮಾತ್ರ ಅನ್ವಯಿಸುತ್ತದೆ.'
          : 'Category skipped — verify that you belong to an eligible category (' + elig.caste_categories.join(', ') + ').');
      }
    } else if (!elig.caste_categories.includes(answers.caste_category)) {
      ineligible = true;
      reasons.push(lang === 'kn'
        ? 'ನಿಮ್ಮ ಸಾಮಾಜಿಕ ವರ್ಗ ಈ ಯೋಜನೆಯ ವ್ಯಾಪ್ತಿಗೆ ಒಳಪಡುವುದಿಲ್ಲ.'
        : 'Your social category is not covered by this scheme.');
    }
  }

  if (elig.ration_card_types && elig.ration_card_types.length > 0 && !elig.ration_card_types.includes('all')) {
    if (!elig.ration_card_types.includes(answers.ration_card_type)) {
      ineligible = true;
      reasons.push(lang === 'kn'
        ? 'ಈ ಯೋಜನೆಗೆ ' + elig.ration_card_types.join(', ') + ' ಪಡಿತರ ಚೀಟಿ ಅಗತ್ಯ.'
        : 'This scheme requires a ' + elig.ration_card_types.join(' / ') + ' ration card.');
    }
  }

  if (elig.max_annual_income_inr !== null) {
    if (answers.annual_income_inr === 'prefer_not_to_say' || answers.annual_income_inr === null || answers.annual_income_inr === undefined) {
      conditional = true;
      reasons.push(lang === 'kn'
        ? 'ಆದಾಯವನ್ನು ನಮೂದಿಸಿಲ್ಲ — ಕುಟುಂಬದ ವಾರ್ಷಿಕ ಆದಾಯ ₹' + elig.max_annual_income_inr.toLocaleString('en-IN') + ' ಒಳಗಿದೆಯೇ ಎಂದು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.'
        : 'Income skipped — verify household annual income is within ₹' + elig.max_annual_income_inr.toLocaleString('en-IN') + '.');
    } else if (answers.annual_income_inr > elig.max_annual_income_inr) {
      ineligible = true;
      reasons.push(lang === 'kn'
        ? 'ವಾರ್ಷಿಕ ಆದಾಯ ಮಿತಿ ಮೀರಿದೆ.'
        : 'Annual income exceeds the scheme limit.');
    }
  }

  if (elig.land_holding_max_acres !== null && answers.land_holding_acres > elig.land_holding_max_acres) {
    ineligible = true;
    reasons.push(lang === 'kn'
      ? 'ಕೃಷಿ ಭೂಮಿ ಮಿತಿ (' + elig.land_holding_max_acres + ' ಎಕರೆ) ಮೀರಿದೆ.'
      : 'Land holding exceeds the scheme limit (' + elig.land_holding_max_acres + ' acres).');
  }

  if (answers.pays_income_tax === 'yes') {
    const hasITExclusion = (elig.exclusions_en || []).some(function(e) {
      return e.toLowerCase().includes('income tax');
    });
    if (hasITExclusion) {
      ineligible = true;
      reasons.push(lang === 'kn'
        ? 'ಆದಾಯ ತೆರಿಗೆ ಪಾವತಿದಾರರು ಈ ಯೋಜನೆಗೆ ಅರ್ಹರಲ್ಲ.'
        : 'Income tax filers are excluded from this scheme.');
    }
  }

  if (elig.ration_card_types && elig.ration_card_types.includes('BPL') &&
      answers.is_head_of_household_on_ration_card === 'no' &&
      answers.ration_card_type !== 'none') {
    conditional = true;
    reasons.push(lang === 'kn'
      ? 'ಪಡಿತರ ಚೀಟಿಯಲ್ಲಿ ಮನೆ ಯಜಮಾನ/ಯಜಮಾನಿ ಎಂದು ತಿದ್ದುಪಡಿ ಮಾಡಿಸಿಕೊಳ್ಳಬೇಕಾಗಬಹುದು.'
      : 'You may need to update the ration card to reflect you as head of household.');
  }

  if (ineligible) return { result: 'ineligible', reasons: reasons };
  if (conditional) return { result: 'conditional', reasons: reasons };
  return {
    result: 'eligible',
    reasons: [lang === 'kn'
      ? 'ನಿಮ್ಮ ಉತ್ತರಗಳ ಆಧಾರದ ಮೇಲೆ ನೀವು ಈ ಯೋಜನೆಗೆ ಅರ್ಹರಾಗಿದ್ದೀರಿ.'
      : 'Based on your answers, you appear to meet the eligibility criteria.']
  };
}

function evaluateAllSchemes(schemes, answers, lang) {
  var buckets = { eligible: [], conditional: [], ineligible: [], unverified: [] };
  schemes.forEach(function(scheme) {
    var r = evaluateScheme(scheme, answers, lang);
    buckets[r.result].push({ scheme: scheme, reasons: r.reasons });
  });
  return buckets;
}

/* ── WIZARD UI CONTROLLER ─────────────────────────────────────────── */
class EligibilityWizard {
  constructor() {
    this.currentStep = 0;
    this.answers = {};
    this.schemes = [];
    this.lang = (window.i18n ? window.i18n.getLang() : null) ||
                localStorage.getItem('gk_lang') || 'kn';
  }

  async init() {
    this.lang = (window.i18n ? window.i18n.getLang() : null) ||
                localStorage.getItem('gk_lang') || 'kn';
    this.renderCurrentStep();
    this._bindNavButtons();

    window.addEventListener('languageChanged', () => {
      this.lang = window.i18n ? window.i18n.getLang() : this.lang;
      const resultsSection = document.getElementById('wizardResults');
      if (resultsSection && resultsSection.style.display !== 'none') {
        this.showResults();
      } else {
        this.renderCurrentStep();
      }
    });
    try {
      const resp = await fetch('/data/schemes.json');
      if (resp.ok) this.schemes = await resp.json();
    } catch (e) {
      console.warn('[EligibilityEngine] Could not load schemes.json:', e);
    }
    this.renderCurrentStep();
  }

  _bindNavButtons() {
    const backBtn = document.getElementById('wizardBackBtn');
    const nextBtn = document.getElementById('wizardNextBtn');
    const voiceBtn = document.getElementById('wizardVoiceBtn');
    if (backBtn) backBtn.addEventListener('click', () => this.prevStep());
    if (nextBtn) nextBtn.addEventListener('click', () => this.nextStep());
    if (voiceBtn) voiceBtn.addEventListener('click', () => this.narrateQuestion());
  }

  narrateQuestion() {
    const stepData = WIZARD_STEPS[this.currentStep];
    if (!stepData) return;
    const kn = this.lang === 'kn';
    const qText = kn ? stepData.question_kn : stepData.question_en;
    let optText = '';
    if (stepData.type === 'choice') {
      optText = (kn ? 'ಆಯ್ಕೆಗಳು: ' : 'Options: ') +
        stepData.options.map(o => (kn ? o.label_kn : o.label_en)).join(', ');
    } else if (stepData.type === 'yesno') {
      optText = kn ? 'ಆಯ್ಕೆಗಳು: ಹೌದು ಅಥವಾ ಇಲ್ಲ.' : 'Options: Yes or No.';
    } else if (stepData.type === 'number') {
      optText = (kn ? 'ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ: ' : 'Enter number: ') + (kn ? stepData.unit_kn : stepData.unit_en);
    }
    const fullText = `${qText}. ${optText}`;
    const voice = window.gramVoice;
    const voiceBtn = document.getElementById('wizardVoiceBtn');

    if (!voice) return;

    if (voice.isSpeaking) {
      voice.cancel();
      if (voiceBtn) voiceBtn.classList.remove('is-speaking');
      return;
    }

    voice.speak(
      fullText,
      this.lang,
      () => {
        if (voiceBtn) voiceBtn.classList.add('is-speaking');
      },
      () => {
        if (voiceBtn) voiceBtn.classList.remove('is-speaking');
      }
    );
  }

  renderCurrentStep() {
    const stepData = WIZARD_STEPS[this.currentStep];
    if (!stepData) return;
    const total = WIZARD_STEPS.length;
    const pct   = Math.round(((this.currentStep + 1) / total) * 100);

    const el = (id) => document.getElementById(id);

    const progressTrackEl = el('wizardProgressTrack');
    if (progressTrackEl) progressTrackEl.setAttribute('aria-valuenow', String(pct));

    const progressEl = el('wizardProgressBar');
    if (progressEl) progressEl.style.width = pct + '%';

    const progressTextEl = el('wizardProgressText');
    if (progressTextEl) progressTextEl.textContent = this.lang === 'kn'
      ? 'ಹಂತ ' + (this.currentStep + 1) + ' / ' + total
      : 'Step ' + (this.currentStep + 1) + ' of ' + total;

    const qEl = el('wizardQuestion');
    if (qEl) qEl.textContent = this.lang === 'kn' ? stepData.question_kn : stepData.question_en;

    const inputEl = el('wizardInputArea');
    if (inputEl) {
      if (stepData.type === 'choice')  inputEl.innerHTML = this._renderChoiceOptions(stepData);
      else if (stepData.type === 'yesno')  inputEl.innerHTML = this._renderYesNo(stepData);
      else if (stepData.type === 'number') inputEl.innerHTML = this._renderNumberInput(stepData);
      this._restoreAnswer(stepData);
      this._attachInputListeners(stepData);
    }

    const backBtn = el('wizardBackBtn');
    if (backBtn) {
      backBtn.style.display = this.currentStep === 0 ? 'none' : '';
      backBtn.textContent = this.lang === 'kn' ? '← ಹಿಂದೆ' : '← Back';
    }

    const voiceBtn = el('wizardVoiceBtn');
    if (voiceBtn) {
      const voiceLabel = this.lang === 'kn' ? 'ಪ್ರಶ್ನೆ ಕೇಳಿ' : 'Listen Question';
      voiceBtn.title = voiceLabel;
      voiceBtn.setAttribute('aria-label', voiceLabel);
    }

    const nextBtn = el('wizardNextBtn');
    if (nextBtn) nextBtn.textContent = this.lang === 'kn'
      ? (this.currentStep === total - 1 ? 'ಫಲಿತಾಂಶ ನೋಡಿ →' : 'ಮುಂದೆ →')
      : (this.currentStep === total - 1 ? 'See Results →' : 'Next →');

    this._clearValidationError();
  }

  _renderChoiceOptions(stepData) {
    return '<div class="wizard-options" role="radiogroup">' +
      stepData.options.map((opt, i) =>
        '<label class="wizard-option-label" for="opt_' + stepData.id + '_' + i + '">' +
        '<input type="radio" id="opt_' + stepData.id + '_' + i + '" name="wizard_' + stepData.id + '" value="' + opt.value + '" class="wizard-radio"/>' +
        '<span class="wizard-option-text">' + (this.lang === 'kn' ? opt.label_kn : opt.label_en) + '</span>' +
        '</label>'
      ).join('') +
      '</div>';
  }

  _renderYesNo(stepData) {
    const yL = this.lang === 'kn' ? 'ಹೌದು' : 'Yes';
    const nL = this.lang === 'kn' ? 'ಇಲ್ಲ'  : 'No';
    return '<div class="wizard-options wizard-yesno" role="radiogroup">' +
      '<label class="wizard-option-label" for="opt_' + stepData.id + '_yes">' +
      '<input type="radio" id="opt_' + stepData.id + '_yes" name="wizard_' + stepData.id + '" value="yes" class="wizard-radio"/>' +
      '<span class="wizard-option-text">✅ ' + yL + '</span></label>' +
      '<label class="wizard-option-label" for="opt_' + stepData.id + '_no">' +
      '<input type="radio" id="opt_' + stepData.id + '_no" name="wizard_' + stepData.id + '" value="no" class="wizard-radio"/>' +
      '<span class="wizard-option-text">❌ ' + nL + '</span></label>' +
      '</div>';
  }

  _renderNumberInput(stepData) {
    const unit = this.lang === 'kn' ? stepData.unit_kn : stepData.unit_en;
    return '<div class="wizard-number-wrap">' +
      '<input type="number" id="wizard_num_' + stepData.id + '" class="wizard-number-input"' +
      ' min="' + stepData.min + '" max="' + stepData.max + '"' +
      ' placeholder="' + stepData.min + '-' + stepData.max + '"' +
      ' inputmode="numeric" value="' + (this.answers[stepData.id] || '') + '"/>' +
      '<span class="wizard-unit">' + unit + '</span></div>' +
      '<p class="wizard-hint">' + (this.lang === 'kn'
        ? stepData.min + ' ಮತ್ತು ' + stepData.max + ' ನಡುವೆ ನಮೂದಿಸಿ'
        : 'Enter a value between ' + stepData.min + ' and ' + stepData.max) + '</p>';
  }

  _restoreAnswer(stepData) {
    const saved = this.answers[stepData.id];
    if (saved === undefined || saved === null) return;
    if (stepData.type === 'choice' || stepData.type === 'yesno') {
      const radio = document.querySelector('input[name="wizard_' + stepData.id + '"][value="' + saved + '"]');
      if (radio) { radio.checked = true; radio.closest('.wizard-option-label').classList.add('selected'); }
    } else if (stepData.type === 'number') {
      const inp = document.getElementById('wizard_num_' + stepData.id);
      if (inp) inp.value = saved;
    }
  }

  _attachInputListeners(stepData) {
    if (stepData.type === 'choice' || stepData.type === 'yesno') {
      document.querySelectorAll('input[name="wizard_' + stepData.id + '"]').forEach(radio => {
        radio.addEventListener('change', () => {
          document.querySelectorAll('input[name="wizard_' + stepData.id + '"]').forEach(r => {
            r.closest('.wizard-option-label').classList.remove('selected');
          });
          radio.closest('.wizard-option-label').classList.add('selected');
          const v = radio.value;
          this.answers[stepData.id] = (v === 'yes' || v === 'no') ? v : (isNaN(Number(v)) ? v : Number(v));
          // Auto-advance on choice/yesno
          setTimeout(() => {
            if (this._currentStepAnswered()) { this._clearValidationError(); }
          }, 50);
        });
      });
    } else if (stepData.type === 'number') {
      const inp = document.getElementById('wizard_num_' + stepData.id);
      if (inp) inp.addEventListener('input', () => {
        this.answers[stepData.id] = parseInt(inp.value, 10) || null;
      });
    }
  }

  _currentStepAnswered() {
    const s = WIZARD_STEPS[this.currentStep];
    const a = this.answers[s.id];
    if (s.type === 'number') return a !== null && a !== undefined && !isNaN(a);
    return a !== null && a !== undefined && a !== '';
  }

  nextStep() {
    if (!this._currentStepAnswered()) { this._showValidationError(); return; }
    this._clearValidationError();
    if (window.gramVoice) window.gramVoice.cancel();
    const voiceBtn = document.getElementById('wizardVoiceBtn');
    if (voiceBtn) voiceBtn.classList.remove('is-speaking');

    if (this.currentStep < WIZARD_STEPS.length - 1) {
      this.currentStep++;
      this.renderCurrentStep();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      this.showResults();
    }
  }

  prevStep() {
    this._clearValidationError();
    if (window.gramVoice) window.gramVoice.cancel();
    const voiceBtn = document.getElementById('wizardVoiceBtn');
    if (voiceBtn) voiceBtn.classList.remove('is-speaking');

    if (this.currentStep > 0) {
      this.currentStep--;
      this.renderCurrentStep();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  _showValidationError() {
    const e = document.getElementById('wizardValidationError');
    if (e) {
      e.textContent = this.lang === 'kn'
        ? 'ದಯವಿಟ್ಟು ಒಂದು ಆಯ್ಕೆ ಮಾಡಿ ಮುಂದುವರಿಯಿರಿ.'
        : 'Please select an answer to continue.';
      e.style.display = 'block';
    }
  }

  _clearValidationError() {
    const e = document.getElementById('wizardValidationError');
    if (e) e.style.display = 'none';
  }

  showResults() {
    const wizardCard = document.getElementById('wizardCard');
    const resultsSection = document.getElementById('wizardResults');
    if (wizardCard) wizardCard.style.display = 'none';
    if (resultsSection) resultsSection.style.display = 'block';

    const progressTrackEl = document.getElementById('wizardProgressTrack');
    if (progressTrackEl) progressTrackEl.setAttribute('aria-valuenow', '100');
    const progressEl = document.getElementById('wizardProgressBar');
    if (progressEl) progressEl.style.width = '100%';
    const progressTextEl = document.getElementById('wizardProgressText');
    if (progressTextEl) {
      progressTextEl.textContent = this.lang === 'kn'
        ? 'ಪೂರ್ಣಗೊಂಡಿದೆ (' + WIZARD_STEPS.length + ' / ' + WIZARD_STEPS.length + ')'
        : 'Completed (' + WIZARD_STEPS.length + ' of ' + WIZARD_STEPS.length + ')';
    }

    const buckets = evaluateAllSchemes(this.schemes, this.answers, this.lang);
    this._renderResults(buckets);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  _renderResults(buckets) {
    const container = document.getElementById('wizardResultsContent');
    if (!container) return;
    const kn = this.lang === 'kn';

    let html = '<div class="results-summary-banner"><div class="results-summary-icon">🎯</div>' +
      '<h2 class="results-summary-title">' +
      (kn ? ('ಪ್ರಾಥಮಿಕ ಅರ್ಹತಾ ಹೊಂದಾಣಿಕೆ: ' + buckets.eligible.length + ' ಯೋಜನೆಗಳು' + (buckets.conditional.length > 0 ? ', ' + buckets.conditional.length + ' ಹೆಚ್ಚುವರಿ ಪರಿಶೀಲನೆಗೆ' : ''))
          : ('Preliminary Match: ' + buckets.eligible.length + ' scheme(s)' + (buckets.conditional.length > 0 ? ' + ' + buckets.conditional.length + ' needing confirmation' : ''))) +
      '</h2>' +
      '<p class="results-summary-note">' +
      (kn ? 'ಇದು ನಿಮ್ಮ ಉತ್ತರಗಳ ಆಧಾರದ ಮೇಲಿನ ಪ್ರಾಥಮಿಕ ಮಾರ್ಗದರ್ಶಿ ಮಾತ್ರ (ಖಚಿತ ಮಂಜೂರಾತಿಯಲ್ಲ). ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಮೊದಲು ಗ್ರಾಮ ಒನ್ ಅಥವಾ ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ನಿಯಮಗಳನ್ನು ದೃಢಪಡಿಸಿಕೊಳ್ಳಿ.'
          : 'This is a preliminary guide based on your answers—not guaranteed approval. Always confirm final eligibility at Grama One or the official government portal.') +
      '</p></div>';

    const getOptionLabel = (stepId, val) => {
      if (val === undefined || val === null || val === '') return '—';
      const step = WIZARD_STEPS.find(s => s.id === stepId);
      const opt = step && step.options ? step.options.find(o => String(o.value) === String(val)) : null;
      return opt ? (kn ? opt.label_kn : opt.label_en) : val;
    };

    // Printable Applicant Demographic Slip (TASK-2.5)
    let answersSummaryHtml = '<div class="wizard-applicant-slip">' +
      '<div class="applicant-slip-header">' +
      '<h4>' + (kn ? '📄 ಅರ್ಜಿದಾರರ ಮಾಹಿತಿ ಸಾರಾಂಶ (ಪ್ರಿಂಟ್ ಸ್ಲಿಪ್)' : '📄 Applicant Demographic Summary (Assessment Slip)') + '</h4>' +
      '<span class="slip-date">' + new Date().toLocaleDateString(kn ? 'kn-IN' : 'en-IN') + '</span>' +
      '</div>' +
      '<div class="applicant-slip-grid">' +
      '<div><strong>' + (kn ? 'ಲಿಂಗ:' : 'Gender:') + '</strong> ' + getOptionLabel('gender', this.answers.gender) + '</div>' +
      '<div><strong>' + (kn ? 'ವಯಸ್ಸು:' : 'Age:') + '</strong> ' + (this.answers.age ? this.answers.age + (kn ? ' ವರ್ಷ' : ' years') : '—') + '</div>' +
      '<div><strong>' + (kn ? 'ಸಾಮಾಜಿಕ ವರ್ಗ:' : 'Category:') + '</strong> ' + getOptionLabel('caste_category', this.answers.caste_category) + '</div>' +
      '<div><strong>' + (kn ? 'ಪಡಿತರ ಚೀಟಿ:' : 'Ration Card:') + '</strong> ' + getOptionLabel('ration_card_type', this.answers.ration_card_type) + '</div>' +
      '<div><strong>' + (kn ? 'ವಾರ್ಷಿಕ ಆದಾಯ:' : 'Income:') + '</strong> ' + getOptionLabel('annual_income_inr', this.answers.annual_income_inr) + '</div>' +
      '<div><strong>' + (kn ? 'ಕೃಷಿ ಭೂಮಿ:' : 'Land:') + '</strong> ' + getOptionLabel('land_holding_acres', this.answers.land_holding_acres) + '</div>' +
      '<div><strong>' + (kn ? 'ಪಿಂಚಣಿ ಪಡೆಯುತ್ತಿದ್ದೀರಾ:' : 'Existing Pension:') + '</strong> ' + (this.answers.receives_existing_pension === 'yes' ? (kn ? 'ಹೌದು' : 'Yes') : (kn ? 'ಇಲ್ಲ' : 'No')) + '</div>' +
      '<div><strong>' + (kn ? 'ಆದಾಯ ತೆರಿಗೆ:' : 'Income Tax:') + '</strong> ' + (this.answers.pays_income_tax === 'yes' ? (kn ? 'ಹೌದು' : 'Yes') : (kn ? 'ಇಲ್ಲ' : 'No')) + '</div>' +
      '</div>' +
      '</div>';

    html += answersSummaryHtml;

    if (buckets.eligible.length > 0) {
      html += '<h3 class="results-bucket-heading eligible-heading">✅ ' +
        (kn ? 'ಖಚಿತವಾಗಿ ಅರ್ಹ ಯೋಜನೆಗಳು' : 'Schemes You Are Eligible For') + '</h3>';
      html += buckets.eligible.map(item => this._renderResultCard(item, 'eligible')).join('');
    }

    if (buckets.conditional.length > 0) {
      html += '<h3 class="results-bucket-heading conditional-heading">⚠️ ' +
        (kn ? 'ಷರತ್ತುಬದ್ಧ ಅರ್ಹ ಯೋಜನೆಗಳು' : 'Conditionally Eligible Schemes') + '</h3>';
      html += buckets.conditional.map(item => this._renderResultCard(item, 'conditional')).join('');
    }

    if (buckets.ineligible.length > 0) {
      html += '<details class="results-collapse"><summary>' +
        (kn ? buckets.ineligible.length + ' ಯೋಜನೆಗಳು — ಅನರ್ಹ' : buckets.ineligible.length + ' Schemes — Not Eligible') +
        '</summary>' + buckets.ineligible.map(item => this._renderResultCard(item, 'ineligible')).join('') + '</details>';
    }

    if (buckets.unverified.length > 0) {
      html += '<details class="results-collapse"><summary>' +
        (kn ? buckets.unverified.length + ' ಯೋಜನೆಗಳು — ಪರಿಶೀಲನೆ ಬಾಕಿ' : buckets.unverified.length + ' Schemes — Pending Verification') +
        '</summary><p class="wizard-hint" style="margin:8px 0">' +
        (kn ? 'ಈ ಯೋಜನೆಗಳ ಅಧಿಕೃತ ಮಾನದಂಡಗಳನ್ನು ಸರ್ಕಾರದ ಆದೇಶದೊಂದಿಗೆ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ.'
            : 'Official eligibility rules for these schemes are currently undergoing government order verification.') +
        '</p>' + buckets.unverified.map(item => this._renderResultCard(item, 'unverified')).join('') + '</details>';
    }

    html += '<div class="results-restart-row">' +
      '<button class="btn btn-secondary" id="wizardRestartBtn">' + (kn ? '🔄 ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ' : '🔄 Start Over') + '</button>' +
      '<button class="btn btn-accent" id="wizardPrintBtn">🖨️ ' + (kn ? 'ಪ್ರಿಂಟ್ ಸ್ಲಿಪ್' : 'Print Summary Slip') + '</button>' +
      '<a href="/schemes.html" class="btn btn-primary">' + (kn ? '📋 ಎಲ್ಲಾ ಯೋಜನೆಗಳ ಪಟ್ಟಿ' : '📋 Browse All Schemes') + '</a>' +
      '</div>';

    container.innerHTML = html;
    const restartBtn = document.getElementById('wizardRestartBtn');
    if (restartBtn) restartBtn.addEventListener('click', () => this.restart());
    const printBtn = document.getElementById('wizardPrintBtn');
    if (printBtn) printBtn.addEventListener('click', () => window.print());
  }

  _renderResultCard(item, bucket) {
    const { scheme, reasons } = item;
    const kn = this.lang === 'kn';
    const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const title = esc(kn ? scheme.title.kn : scheme.title.en);
    const summary = esc(kn ? scheme.summary.kn : scheme.summary.en);
    const dept = esc(kn ? scheme.department.name_kn : scheme.department.name_en);
    const safeSlug = encodeURIComponent(scheme.slug || '');
    return '<div class="result-card result-card--' + esc(bucket) + '">' +
      '<div class="result-card-header"><h4 class="result-card-title">' + title + '</h4>' +
      '<span class="result-card-dept">' + dept + '</span></div>' +
      '<p class="result-card-summary">' + summary + '</p>' +
      (reasons.length > 0 ? '<ul class="result-reasons">' + reasons.map(r => '<li>' + esc(r) + '</li>').join('') + '</ul>' : '') +
      '<div class="result-card-actions">' +
      '<a href="/scheme-detail.html?slug=' + safeSlug + '" class="btn btn-sm btn-primary">' +
      (kn ? 'ಸಂಪೂರ್ಣ ವಿವರ ನೋಡಿ' : 'View Full Details') + '</a></div></div>';
  }

  restart() {
    this.currentStep = 0;
    this.answers = {};
    if (window.gramVoice) window.gramVoice.cancel();
    const voiceBtn = document.getElementById('wizardVoiceBtn');
    if (voiceBtn) voiceBtn.classList.remove('is-speaking');
    const wizardCard = document.getElementById('wizardCard');
    const resultsSection = document.getElementById('wizardResults');
    if (wizardCard) wizardCard.style.display = 'block';
    if (resultsSection) resultsSection.style.display = 'none';
    this.renderCurrentStep();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('wizardCard')) {
    window.eligibilityWizard = new EligibilityWizard();
    window.eligibilityWizard.init();
  }
});
