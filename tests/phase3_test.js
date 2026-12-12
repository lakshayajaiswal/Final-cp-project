/**
 * GramKalyan — Phase 3 Test Suite (tests/phase3_test.js)
 * Verifies:
 * 1. 31-District coverage in data/centers.json
 * 2. Centers schema completeness and phone/pincode validity
 * 3. Helplines directory dataset data/helplines.json
 * 4. Cascading filter and search engine performance (< 50ms)
 * 5. i18n dictionary completeness for centers and helplines
 * 6. Service worker cache manifest update to gramkalyan-shell-v3
 * 7. Navigation link consistency across all pages
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ PASS: ${message}`);
  } else {
    failedTests++;
    console.error(`  ✗ FAIL: ${message}`);
  }
}

console.log('====================================================');
console.log('GramKalyan Phase 3 Verification Test Suite');
console.log('====================================================\n');

// -----------------------------------------------------------------
// Test Suite 1: District Coverage & Dataset Integrity (data/centers.json)
// -----------------------------------------------------------------
console.log('1. Checking Service Centers Dataset (data/centers.json)...');
const centersPath = path.join(ROOT, 'data', 'centers.json');
assert(fs.existsSync(centersPath), 'data/centers.json exists');

const centers = JSON.parse(fs.readFileSync(centersPath, 'utf8'));
assert(Array.isArray(centers) && centers.length >= 100, `Found ${centers.length} centers (expected >= 100)`);

const KARNATAKA_31_DISTRICTS = [
  'bagalkote', 'ballari', 'belagavi', 'bengaluru_rural', 'bengaluru_urban',
  'bidar', 'chamarajanagar', 'chikkaballapura', 'chikkamagaluru', 'chitradurga',
  'dakshina_kannada', 'davanagere', 'dharwad', 'gadag', 'hassan', 'haveri',
  'kalaburagi', 'kodagu', 'kolar', 'koppal', 'mandya', 'mysuru', 'raichur',
  'ramanagara', 'shivamogga', 'tumakuru', 'udupi', 'uttara_kannada',
  'vijayanagara', 'vijayapura', 'yadgir'
];

const foundDistricts = new Set(centers.map(c => c.district_id));
const missingDistricts = KARNATAKA_31_DISTRICTS.filter(d => !foundDistricts.has(d));

assert(missingDistricts.length === 0, `All 31 Karnataka districts covered in centers.json (Missing: ${missingDistricts.join(', ') || 'None'})`);

let allFieldsValid = true;
let validTypesCount = 0;
centers.forEach(c => {
  if (!c.id || !c.name_en || !c.name_kn || !c.address_en || !c.address_kn || !c.contact_phone || !c.pincode) {
    allFieldsValid = false;
  }
  if (['grama_one', 'bapuji_seva_kendra', 'seva_sindhu'].includes(c.center_type)) {
    validTypesCount++;
  }
});

assert(allFieldsValid, 'All center records have required metadata (id, names, addresses, contact, pincode)');
assert(validTypesCount === centers.length, `All ${centers.length} centers have valid center_type`);

// -----------------------------------------------------------------
// Test Suite 2: Helplines Dataset (data/helplines.json)
// -----------------------------------------------------------------
console.log('\n2. Checking Official Helplines Dataset (data/helplines.json)...');
const helplinesPath = path.join(ROOT, 'data', 'helplines.json');
assert(fs.existsSync(helplinesPath), 'data/helplines.json exists');

const helplines = JSON.parse(fs.readFileSync(helplinesPath, 'utf8'));
assert(Array.isArray(helplines) && helplines.length >= 8, `Found ${helplines.length} verified helplines (expected >= 8)`);

const helplineNumbers = helplines.map(h => h.number);
const expectedNumbers = ['1902', '155214', '1967', '18004253553', '104', '1091', '14567', '112'];
const hasAllExpected = expectedNumbers.every(n => helplineNumbers.includes(n));
assert(hasAllExpected, `Contains core official helplines (1902, 155214, 1967, 18004253553, 104, 1091, 14567, 112)`);

let allHelplinesVerified = true;
helplines.forEach(h => {
  if (!h.official_source || !h.verification_date || h.status !== 'verified') {
    allHelplinesVerified = false;
  }
});
assert(allHelplinesVerified, 'All helplines cite official government source and verification date');

// -----------------------------------------------------------------
// Test Suite 3: Cascading Filter & Search Latency Benchmark (< 50ms)
// -----------------------------------------------------------------
console.log('\n3. Benchmarking Cascading Filter and Search Performance...');

// Simulate cascading filter
const t0 = process.hrtime.bigint();

// 1. Filter by district 'mandya'
const mandyaCenters = centers.filter(c => c.district_id === 'mandya');
// 2. Filter by taluk 'mandya-t'
const talukCenters = mandyaCenters.filter(c => c.taluk_id === 'mandya-t');
// 3. Search query 'pension'
const searchQuery = 'pension';
const queryResults = centers.filter(c => {
  const text = (c.name_kn + ' ' + c.name_en + ' ' + (c.services || []).join(' ')).toLowerCase();
  return text.includes(searchQuery);
});

const t1 = process.hrtime.bigint();
const elapsedMs = Number(t1 - t0) / 1e6;

assert(mandyaCenters.length > 0, `District filtering works (found ${mandyaCenters.length} centers in Mandya)`);
assert(talukCenters.length > 0, `Taluk filtering works (found ${talukCenters.length} centers in Mandya Taluk)`);
assert(queryResults.length > 0, `Keyword search works across services (found ${queryResults.length} centers matching "${searchQuery}")`);
assert(elapsedMs < 50, `Cascading filter and search completed in ${elapsedMs.toFixed(2)}ms (< 50ms requirement)`);

// -----------------------------------------------------------------
// Test Suite 4: i18n Translation Dictionary Completeness
// -----------------------------------------------------------------
console.log('\n4. Checking i18n Dictionary for Phase 3 Keys...');
const i18nContent = fs.readFileSync(path.join(ROOT, 'js', 'i18n.js'), 'utf8');

const requiredKeys = [
  'centers.title', 'centers.subtitle', 'centers.search_placeholder',
  'centers.filter_district', 'centers.filter_taluk', 'centers.filter_panchayat',
  'centers.select_district_all', 'centers.select_taluk_all', 'centers.select_panchayat_all',
  'centers.all_types', 'centers.type_grama_one', 'centers.type_bapuji', 'centers.type_seva_sindhu',
  'centers.found_count', 'centers.no_results', 'centers.call_btn', 'centers.directions_btn',
  'centers.share_whatsapp', 'centers.share_sms', 'centers.hours', 'centers.reset_filters',
  'helplines.title', 'helplines.subtitle', 'helplines.call_now', 'helplines.verified_date'
];

let allKeysPresent = true;
requiredKeys.forEach(k => {
  if (!i18nContent.includes(`"${k}"`)) {
    allKeysPresent = false;
    console.error(`  Missing i18n key: ${k}`);
  }
});
assert(allKeysPresent, 'All Phase 3 translation keys present in js/i18n.js');

// -----------------------------------------------------------------
// Test Suite 5: Service Worker Cache Manifest (sw.js)
// -----------------------------------------------------------------
console.log('\n5. Checking Service Worker Manifest (sw.js)...');
const swContent = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

assert(
  swContent.includes('gramkalyan-shell-v3') || swContent.includes('gramkalyan-shell-v4') || swContent.includes('gramkalyan-shell-v5') || swContent.includes('gramkalyan-shell-v6') || swContent.includes('gramkalyan-shell-v7') || swContent.includes('gramkalyan-shell-v8') || swContent.includes('gramkalyan-shell-v9') || swContent.includes('gramkalyan-shell-v10') || swContent.includes('gramkalyan-shell-v11') || swContent.includes('gramkalyan-shell-v12') || swContent.includes('gramkalyan-shell-v13') || swContent.includes('gramkalyan-shell-v14') || swContent.includes('gramkalyan-shell-v15') || swContent.includes('gramkalyan-shell-v16') || swContent.includes('gramkalyan-shell-v17'),
  'Service Worker bumped to gramkalyan-shell-v3 or higher'
);
assert(swContent.includes("'/centers.html'"), 'sw.js caches /centers.html');
assert(swContent.includes("'/js/centers.js'"), 'sw.js caches /js/centers.js');
assert(swContent.includes("'/data/centers.json'"), 'sw.js caches /data/centers.json');
assert(swContent.includes("'/data/helplines.json'"), 'sw.js caches /data/helplines.json');

// -----------------------------------------------------------------
// Test Suite 6: HTML Page Integration & Nav Consistency
// -----------------------------------------------------------------
console.log('\n6. Checking HTML Pages and Navigation Consistency...');
const htmlPages = ['centers.html', 'index.html', 'schemes.html', 'scheme-detail.html', 'eligibility.html'];

htmlPages.forEach(p => {
  const pPath = path.join(ROOT, p);
  assert(fs.existsSync(pPath), `${p} exists`);
  const content = fs.readFileSync(pPath, 'utf8');
  assert(content.includes('/centers.html'), `${p} links to /centers.html`);
});

// Summary
console.log('\n----------------------------------------------------');
console.log(`Phase 3 Test Results: ${passedTests} passed, ${failedTests} failed out of ${totalTests} tests.`);
console.log('----------------------------------------------------');

if (failedTests > 0) {
  process.exit(1);
} else {
  console.log('🎉 ALL PHASE 3 VERIFICATION TESTS PASSED!\n');
}
