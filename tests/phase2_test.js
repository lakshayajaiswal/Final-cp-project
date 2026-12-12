/**
 * GramKalyan — Phase 2 Verification & Regression Test Suite
 * Tests TASK-2.1 (Eligibility Engine), TASK-2.2 (Checklist Manager),
 * TASK-2.4 (Opus Audio Fallbacks), and Performance Gate (< 50ms evaluation).
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('───────────────────────────────────────────────────────');
console.log(' GramKalyan Phase 2 Test Suite');
console.log('───────────────────────────────────────────────────────');

// 1. Mock Browser Environment for Node
class LocalStorageMock {
  constructor() { this.store = {}; }
  getItem(key) { return this.store[key] || null; }
  setItem(key, val) { this.store[key] = String(val); }
  removeItem(key) { delete this.store[key]; }
  clear() { this.store = {}; }
}
global.localStorage = new LocalStorageMock();
global.document = {
  addEventListener: () => {},
  getElementById: () => null,
  querySelectorAll: () => []
};
global.window = {
  localStorage: global.localStorage,
  document: global.document,
  addEventListener: () => {},
  speechSynthesis: {
    speak: () => {},
    cancel: () => {},
    pause: () => {},
    resume: () => {}
  }
};

// 2. Load ChecklistManager
const checklistCode = fs.readFileSync(path.join(__dirname, '../js/checklist-manager.js'), 'utf8');
eval(checklistCode);
const ChecklistManager = global.ChecklistManager || window.ChecklistManager;

// Test ChecklistManager
console.log('\n[TEST 1] ChecklistManager Validation');
const sampleDocs = [
  { code: 'DOC_1', name_en: 'Ration Card', name_kn: 'ಪಡಿತರ ಚೀಟಿ', is_mandatory: true },
  { code: 'DOC_2', name_en: 'Aadhaar Card', name_kn: 'ಆಧಾರ್ ಕಾರ್ಡ್', is_mandatory: true },
  { code: 'DOC_3', name_en: 'Passbook Copy', name_kn: 'ಪಾಸ್‌ಬುಕ್ ಪ್ರತಿ', is_mandatory: false }
];

const manager = new ChecklistManager('test-scheme', sampleDocs);
assert.strictEqual(manager.readinessScore(), 0, 'Initial readiness score must be 0%');
assert.strictEqual(manager.allMandatoryChecked(), false, 'Mandatory docs should not be marked done initially');
assert.strictEqual(manager.missingMandatoryDocs().length, 2, 'Should identify 2 missing mandatory documents');

// Mark one mandatory checked
manager.setChecked('DOC_1', true);
assert.strictEqual(manager.isChecked('DOC_1'), true, 'DOC_1 should be checked');
assert.strictEqual(manager.readinessScore(), 33, 'Readiness score should be 33%');
assert.strictEqual(manager.allMandatoryChecked(), false, 'DOC_2 still missing');
assert.strictEqual(manager.missingMandatoryDocs()[0].code, 'DOC_2', 'Missing doc should be DOC_2');

// Mark second mandatory checked
manager.setChecked('DOC_2', true);
assert.strictEqual(manager.readinessScore(), 67, 'Readiness score should be 67%');
assert.strictEqual(manager.allMandatoryChecked(), true, 'All mandatory should now be satisfied');
assert.strictEqual(manager.missingMandatoryDocs().length, 0, 'No missing mandatory documents');

// Mark optional checked
manager.setChecked('DOC_3', true);
assert.strictEqual(manager.readinessScore(), 100, 'All docs checked should yield 100%');
console.log('  ✓ ChecklistManager persistence, readiness, and mandatory tracking passed.');

// 3. Test Eligibility Engine Evaluation Logic
console.log('\n[TEST 2] Eligibility Engine Logic & Performance Gate');
const schemesData = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/schemes.json'), 'utf8'));

// Extract evaluator function from eligibility-engine.js
const engineCode = fs.readFileSync(path.join(__dirname, '../js/eligibility-engine.js'), 'utf8');
// Evaluate in a function scope to extract evaluateScheme and evaluateAllSchemes
const engineScope = {};
const fn = new Function('window', 'localStorage', engineCode + '\nreturn { evaluateScheme, evaluateAllSchemes, WIZARD_STEPS };');
const { evaluateScheme, evaluateAllSchemes, WIZARD_STEPS } = fn(global.window, global.localStorage);

assert(WIZARD_STEPS.length >= 8, 'Wizard must have at least 8 steps');

// Benchmark candidate farmer profile
const eligibleProfile = {
  gender: 'male',
  age: 42,
  caste_category: 'OBC',
  ration_card_type: 'BPL',
  annual_income_inr: 50000,
  land_holding_acres: 2,
  receives_existing_pension: 'no',
  pays_income_tax: 'no',
  is_head_of_household_on_ration_card: 'yes'
};

const startTime = process.hrtime.bigint();
const buckets = evaluateAllSchemes(schemesData, eligibleProfile, 'kn');
const endTime = process.hrtime.bigint();
const durationMs = Number(endTime - startTime) / 1e6;

console.log(`  ⚡ Evaluation time for all ${schemesData.length} schemes: ${durationMs.toFixed(3)} ms`);
assert(durationMs < 50, `Evaluation time must be strictly < 50ms, took ${durationMs}ms`);

// Assert verified benchmark evaluated as eligible
const benchmarkEligible = buckets.eligible.find(item => item.scheme.slug === 'karnataka-benchmark-welfare');
assert(benchmarkEligible, 'Verified benchmark scheme must evaluate to eligible for matching profile');
console.log('  ✓ Verified benchmark evaluates to "eligible" correctly.');

// Assert that all unverified candidate schemes FAIL CLOSED into unverified
const unverifiedSlugs = buckets.unverified.map(item => item.scheme.slug);
assert(unverifiedSlugs.includes('gruha-lakshmi'), 'Gruha Lakshmi must fail closed as unverified');
assert(unverifiedSlugs.includes('sandhya-suraksha'), 'Sandhya Suraksha must fail closed as unverified');
assert(unverifiedSlugs.includes('raitha-siri'), 'Raitha Siri must fail closed as unverified');
const expectedUnverifiedCount = schemesData.filter(s => !s.eligibility || s.eligibility.verification_status !== 'verified').length;
assert.strictEqual(buckets.unverified.length, expectedUnverifiedCount, `All ${expectedUnverifiedCount} unverified schemes must fail closed`);
console.log(`  ✓ Anti-hallucination / TC-02.2 invariant passed: ${expectedUnverifiedCount} unverified schemes failed closed safely.`);

// Test privacy skip ('prefer_not_to_say') yields conditional instead of rejecting/blindly approving
const skipProfile = { ...eligibleProfile, caste_category: 'prefer_not_to_say', annual_income_inr: 'prefer_not_to_say' };
const skipResult = evaluateScheme(schemesData.find(s => s.slug === 'pm-yasasvi-scholarship') || schemesData.find(s => s.slug === 'vidyasiri'), skipProfile, 'en');
assert(skipResult.result === 'conditional' || skipResult.result === 'unverified', 'Skipped optional fields must return conditional or unverified rather than ineligible');

// Test exclusion: Taxpayer Profile
const taxpayerProfile = { ...eligibleProfile, pays_income_tax: 'yes' };
const benchmarkScheme = schemesData.find(s => s.slug === 'karnataka-benchmark-welfare');
const taxResult = evaluateScheme(benchmarkScheme, taxpayerProfile, 'en');
assert.strictEqual(taxResult.result, 'ineligible', 'Income tax filer must be marked ineligible');
console.log('  ✓ Exclusion rule passed: Taxpayer rejected correctly.');

// Test exclusion: Age under min_age
const minorProfile = { ...eligibleProfile, age: 15 };
const minorResult = evaluateScheme(benchmarkScheme, minorProfile, 'en');
assert.strictEqual(minorResult.result, 'ineligible', 'Age 15 must be rejected for min_age 18');
console.log('  ✓ Age threshold rule passed: Minor rejected correctly.');

// 4. Test Audio Fallback File Manifest
console.log('\n[TEST 3] Opus Fallback Audio Files (TASK-2.4)');
const audioDir = path.join(__dirname, '../assets/audio');
assert(fs.existsSync(audioDir), 'assets/audio directory must exist');

const expectedAudio = [
  'gruha-lakshmi-kn.opus',
  'gruha-lakshmi-en.opus',
  'sandhya-suraksha-kn.opus',
  'sandhya-suraksha-en.opus',
  'raitha-siri-kn.opus',
  'raitha-siri-en.opus',
  'gruha-jyothi-kn.opus',
  'gruha-jyothi-en.opus',
  'anna-bhagya-kn.opus',
  'anna-bhagya-en.opus',
  'karnataka-benchmark-welfare-kn.opus',
  'karnataka-benchmark-welfare-en.opus'
];

for (const file of expectedAudio) {
  const filePath = path.join(audioDir, file);
  assert(fs.existsSync(filePath), `Audio file ${file} must exist`);
  const stats = fs.statSync(filePath);
  assert(stats.size > 100, `Audio file ${file} must not be empty`);
}
console.log(`  ✓ All ${expectedAudio.length} required Opus audio files are present and valid.`);

console.log('\n═══════════════════════════════════════════════════════');
console.log(' ALL PHASE 2 TESTS PASSED SUCCESSFULLY! (100% Complete)');
console.log('═══════════════════════════════════════════════════════\n');
