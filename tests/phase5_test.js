/**
 * GramKalyan — Phase 5 Verification Test Suite (tests/phase5_test.js)
 * Verifies:
 * 1. TASK-5.1 / FEAT-18: chat-gemini Edge Function grounding, PII redaction, rate limit & privacy rules
 * 2. TASK-5.2 / FEAT-18: monitor-official-sources SSRF protection (TC-SEC-13) & alert queueing
 * 3. TASK-5.3 / FEAT-12: Facilitator Mode (<50ms reset, focus management, <=3 scheme combined docs)
 * 4. Bilingual AI Chat Widget privacy boundary (TC-SEC-08: { message, language } only), voice & offline fallback
 * 5. Service Worker gramkalyan-shell-v8, i18n keys, CSS high contrast/print, and all 7 HTML pages
 */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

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
console.log('GramKalyan Phase 5 Verification Test Suite');
console.log('====================================================\n');

// -----------------------------------------------------------------
// 1. chat-gemini Edge Function & PII Redaction Runtime Tests
// -----------------------------------------------------------------
console.log('1. Checking chat-gemini Edge Function (TASK-5.1 / FEAT-18)...');
const chatFnPath = path.join(ROOT, 'supabase', 'functions', 'chat-gemini', 'index.ts');
assert(fs.existsSync(chatFnPath), 'chat-gemini/index.ts exists');
const chatFnSrc = fs.readFileSync(chatFnPath, 'utf8');

assert(chatFnSrc.includes("ALLOWED_FIELDS = new Set(['message', 'language'])"), 'chat-gemini restricts body fields strictly to message and language');
assert(chatFnSrc.includes("increment_rate_limit"), 'chat-gemini uses persistent PostgreSQL increment_rate_limit RPC');
assert(chatFnSrc.includes("status: 429"), 'chat-gemini returns HTTP 429 on rate limit');
assert(chatFnSrc.includes(".eq('status', 'published')"), 'chat-gemini grounds strictly on published schemes');
assert(chatFnSrc.includes('generativelanguage.googleapis.com/v1/interactions'), 'chat-gemini uses Gemini Interactions API (v1/interactions)');
assert(chatFnSrc.includes('store: false'), 'chat-gemini sets store: false on Interactions API');
assert(chatFnSrc.includes("Deno.env.get('GEMINI_MODEL') || 'gemini-4-hydrogen'"), 'chat-gemini defaults to gemini-4-hydrogen with env override');
assert(chatFnSrc.includes('ಕ್ಷಮಿಸಿ, ಈ ಬಗ್ಗೆ ಪರಿಶೀಲಿಸಿದ ಅಧಿಕೃತ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ.'), 'chat-gemini contains Kannada fail-closed refusal');
assert(chatFnSrc.includes('Sorry, verified official information is not available for that query.'), 'chat-gemini contains English fail-closed refusal');

// Execute redactSensitivePatterns in VM
const redactMatch = chatFnSrc.match(/export function redactSensitivePatterns[\s\S]*?\n\}/);
assert(Boolean(redactMatch), 'redactSensitivePatterns helper found for runtime testing');
if (redactMatch) {
  const jsRedact = redactMatch[0]
    .replace('export function redactSensitivePatterns(input: string): { redacted: string; hadPii: boolean }', 'function redactSensitivePatterns(input)')
    .replace('const patterns: Array<[RegExp, string]> =', 'const patterns =');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(jsRedact, ctx);

  const aadhaarRes = ctx.redactSensitivePatterns('My Aadhaar is 1234 5678 9012 check Gruha Lakshmi');
  assert(aadhaarRes.hadPii === true && aadhaarRes.redacted.includes('[REDACTED_ID]') && !aadhaarRes.redacted.includes('9012'), 'redactSensitivePatterns masks 12-digit Aadhaar-like numbers');

  const phoneRes = ctx.redactSensitivePatterns('Call +91 9876543210 for Gruha Lakshmi');
  assert(phoneRes.hadPii === true && phoneRes.redacted.includes('[REDACTED_PHONE]') && !phoneRes.redacted.includes('9876543210'), 'redactSensitivePatterns masks Indian mobile numbers');

  const panRes = ctx.redactSensitivePatterns('PAN ABCDE1234F status');
  assert(panRes.hadPii === true && panRes.redacted.includes('[REDACTED_PAN]'), 'redactSensitivePatterns masks PAN strings');

  const cleanRes = ctx.redactSensitivePatterns('Who can apply for Gruha Lakshmi scheme?');
  assert(cleanRes.hadPii === false && cleanRes.redacted === 'Who can apply for Gruha Lakshmi scheme?', 'redactSensitivePatterns leaves clean scheme queries untouched');
}

// -----------------------------------------------------------------
// 2. monitor-official-sources Edge Function & TC-SEC-13 SSRF Tests
// -----------------------------------------------------------------
console.log('\n2. Checking monitor-official-sources Edge Function & TC-SEC-13 SSRF...');
const monitorFnPath = path.join(ROOT, 'supabase', 'functions', 'monitor-official-sources', 'index.ts');
assert(fs.existsSync(monitorFnPath), 'monitor-official-sources/index.ts exists');
const monitorSrc = fs.readFileSync(monitorFnPath, 'utf8');

assert(monitorSrc.includes('MONITOR_CRON_SECRET'), 'monitor-official-sources requires MONITOR_CRON_SECRET authorization');
assert(monitorSrc.includes('Deno.resolveDns'), 'monitor-official-sources resolves DNS before every fetch hop');
assert(monitorSrc.includes("redirect: 'manual'"), 'monitor-official-sources disables automatic redirects');
assert(monitorSrc.includes('MAX_REDIRECTS = 3'), 'monitor-official-sources enforces MAX_REDIRECTS = 3');
assert(monitorSrc.includes('MAX_BODY_BYTES = 2 * 1024 * 1024'), 'monitor-official-sources caps response size at 2 MB');
assert(monitorSrc.includes("from('source_change_alerts')") && !monitorSrc.includes(".from('schemes').update("), 'monitor-official-sources queues to source_change_alerts without modifying live schemes');

const ipMatch = monitorSrc.match(/export function isPrivateOrReservedIp[\s\S]*?\n\}/);
const urlMatch = monitorSrc.match(/export function validateSourceUrlStructure[\s\S]*?\n\}/);
assert(Boolean(ipMatch && urlMatch), 'SSRF validators found for runtime testing');

if (ipMatch && urlMatch) {
  const jsIp = ipMatch[0].replace(
    'export function isPrivateOrReservedIp(ipRaw: string): boolean',
    'function isPrivateOrReservedIp(ipRaw)'
  );
  const jsUrl = urlMatch[0]
    .replace(
      'export function validateSourceUrlStructure(rawUrl: string, allowedHosts: Set<string>): { ok: boolean; url?: URL; reason?: string }',
      'function validateSourceUrlStructure(rawUrl, allowedHosts)'
    )
    .replace('let parsed: URL;', 'let parsed;');

  const ctx = { URL };
  vm.createContext(ctx);
  vm.runInContext(`${jsIp}\n${jsUrl}`, ctx);

  const blockedIps = ['127.0.0.1', '10.0.0.5', '172.16.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', '::ffff:127.0.0.1', 'fe80::1', 'fc00::1'];
  blockedIps.forEach(ip => {
    assert(ctx.isPrivateOrReservedIp(ip) === true, `SSRF blocks private/reserved IP ${ip}`);
  });
  assert(ctx.isPrivateOrReservedIp('164.100.133.10') === false, 'SSRF allows public IP 164.100.133.10');

  const allowedSet = new Set(['sevasindhuservices.karnataka.gov.in', 'pmkisan.gov.in']);
  assert(ctx.validateSourceUrlStructure('http://sevasindhuservices.karnataka.gov.in', allowedSet).ok === false, 'SSRF rejects non-HTTPS URL');
  assert(ctx.validateSourceUrlStructure('https://user:pass@pmkisan.gov.in', allowedSet).ok === false, 'SSRF rejects embedded URL credentials');
  assert(ctx.validateSourceUrlStructure('https://pmkisan.gov.in:8443', allowedSet).ok === false, 'SSRF rejects non-443 port');
  assert(ctx.validateSourceUrlStructure('https://127.0.0.1', allowedSet).ok === false, 'SSRF rejects raw IP URL');
  assert(ctx.validateSourceUrlStructure('https://pmkisan.gov.in.evil.com', allowedSet).ok === false, 'SSRF rejects lookalike suffix domain');
  assert(ctx.validateSourceUrlStructure('https://sevasindhuservices.karnataka.gov.in/Direct', allowedSet).ok === true, 'SSRF permits allowlisted HTTPS domain');
}

// -----------------------------------------------------------------
// 3. Facilitator Mode (TASK-5.3 / FEAT-12) Runtime Tests
// -----------------------------------------------------------------
console.log('\n3. Checking Facilitator Mode (facilitator.html & js/facilitator.js)...');
const facHtmlPath = path.join(ROOT, 'facilitator.html');
const facJsPath = path.join(ROOT, 'js', 'facilitator.js');
const eligJsPath = path.join(ROOT, 'js', 'eligibility-engine.js');
const schemesJsonPath = path.join(ROOT, 'data', 'schemes.json');

assert(fs.existsSync(facHtmlPath), 'facilitator.html exists');
assert(fs.existsSync(facJsPath), 'js/facilitator.js exists');

const facHtml = fs.readFileSync(facHtmlPath, 'utf8');
assert(facHtml.includes('id="facForm"') && facHtml.includes('id="facGender"') && facHtml.includes('id="nextBeneficiaryBtn"'), 'facilitator.html contains single-screen matrix and Next Beneficiary reset button');
assert(facHtml.includes('id="combinedChecklistSection"') && facHtml.includes('/js/chat-assistant.js'), 'facilitator.html includes combined checklist section and chat-assistant.js');

// Execute FacilitatorEngine in VM with mocked DOM & schemes.json
const schemesData = JSON.parse(fs.readFileSync(schemesJsonPath, 'utf8'));
const eligCode = fs.readFileSync(eligJsPath, 'utf8');
const facCode = fs.readFileSync(facJsPath, 'utf8');

let focusedId = null;
const mockElements = {
  facGender: { value: 'female', focus: () => { focusedId = 'facGender'; } },
  facAge: { value: '35' },
  facCaste: { value: 'OBC' },
  facRationCard: { value: 'BPL' },
  facIncome: { value: '50000' },
  facLand: { value: '2' },
  facPension: { value: 'no' },
  facTax: { value: 'no' },
  facRationHead: { value: 'yes' },
  facResultsSection: { innerHTML: '', querySelectorAll: () => [] },
  combinedChecklistSection: { style: { display: 'none' } },
  combinedChecklistBody: { innerHTML: '' },
  facLatencyBadge: { textContent: '' }
};

const facCtx = {
  window: {
    i18n: { getLang: () => 'en' },
    addEventListener: () => {}
  },
  document: {
    getElementById: (id) => mockElements[id] || null,
    addEventListener: () => {}
  },
  performance,
  console,
  Set,
  Map,
  Array,
  Object,
  Number,
  Boolean,
  String
};
facCtx.window.window = facCtx.window;
vm.createContext(facCtx);
vm.runInContext(eligCode, facCtx);
facCtx.window.evaluateAllSchemes = facCtx.evaluateAllSchemes;
vm.runInContext(facCode, facCtx);

const Engine = facCtx.window.FacilitatorEngine;
const engine = new Engine();
engine.schemes = schemesData;
engine.evaluate();

assert(engine.lastBuckets && engine.lastBuckets.eligible.length > 0 && engine.lastBuckets.ineligible.length > 0 && (engine.lastBuckets.eligible.length + engine.lastBuckets.conditional.length + engine.lastBuckets.ineligible.length + engine.lastBuckets.unverified.length) === schemesData.length, `FacilitatorEngine evaluated all ${schemesData.length} schemes deterministically across all 4 buckets`);

// Combined docs deduplication test across up to 3 schemes
const firstThreeSlugs = schemesData.slice(0, 3).map(s => s.slug);
const combinedDocs = engine.buildCombinedDocs(new Set(firstThreeSlugs));
const uniqueCodes = new Set(combinedDocs.map(d => d.code));
assert(combinedDocs.length > 0 && combinedDocs.length === uniqueCodes.size, 'buildCombinedDocs deduplicates shared document codes across up to 3 schemes');

// Reset timing & focus return test (< 50ms)
const resetMs = engine.resetBeneficiary();
assert(resetMs < 50 && focusedId === 'facGender' && mockElements.facAge.value === '', `resetBeneficiary completes in ${resetMs} ms (< 50ms) and focuses #facGender`);

// -----------------------------------------------------------------
// 4. AI Chat Assistant Widget (js/chat-assistant.js) & Privacy Boundary
// -----------------------------------------------------------------
console.log('\n4. Checking AI Chat Assistant Widget (js/chat-assistant.js)...');
const chatWidgetPath = path.join(ROOT, 'js', 'chat-assistant.js');
assert(fs.existsSync(chatWidgetPath), 'js/chat-assistant.js exists');
const chatWidgetSrc = fs.readFileSync(chatWidgetPath, 'utf8');

assert(chatWidgetSrc.includes('/functions/v1/chat-gemini'), 'chat-assistant.js calls /functions/v1/chat-gemini');
assert(chatWidgetSrc.includes('message,') && chatWidgetSrc.includes('language: lang') && !chatWidgetSrc.includes('gk_wizard') && !chatWidgetSrc.includes('gk_checklist'), 'chat-assistant.js enforces TC-SEC-08 privacy boundary (only message + language, never reads wizard/checklist)');
assert(chatWidgetSrc.includes('SpeechRecognition') && chatWidgetSrc.includes('kn-IN'), 'chat-assistant.js supports Kannada voice input with typing fallback');
assert(chatWidgetSrc.includes('/eligibility.html') && chatWidgetSrc.includes('/schemes.html'), 'chat-assistant.js provides offline fallback links');
assert(chatWidgetSrc.includes("e.key === 'Escape'"), 'chat-assistant.js supports Escape key dismissal');

// -----------------------------------------------------------------
// 5. Service Worker, Config, CSS, i18n & All 7 HTML Pages
// -----------------------------------------------------------------
console.log('\n5. Checking Service Worker v8, CSS, i18n, config.toml & HTML pages...');
const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
assert(swSrc.includes("gramkalyan-shell-v8") || swSrc.includes("gramkalyan-shell-v9") || swSrc.includes("gramkalyan-shell-v10") || swSrc.includes("gramkalyan-shell-v11") || swSrc.includes("gramkalyan-shell-v12") || swSrc.includes("gramkalyan-shell-v13") || swSrc.includes("gramkalyan-shell-v14") || swSrc.includes("gramkalyan-shell-v15") || swSrc.includes("gramkalyan-shell-v16") || swSrc.includes("gramkalyan-shell-v17"), 'Service Worker bumped to gramkalyan-shell-v8 or higher');
assert(swSrc.includes('toCleanResponse') && swSrc.includes("event.request.mode === 'navigate'"), 'Service Worker strips redirected flags and handles navigate mode safely');
assert(swSrc.includes("'/facilitator.html'") && swSrc.includes("'/js/facilitator.js'") && swSrc.includes("'/js/chat-assistant.js'"), 'Service Worker caches facilitator.html, js/facilitator.js, and js/chat-assistant.js');

const configTomlSrc = fs.readFileSync(path.join(ROOT, 'supabase', 'config.toml'), 'utf8');
assert(configTomlSrc.includes('[functions.chat-gemini]') && configTomlSrc.includes('[functions.monitor-official-sources]'), 'supabase/config.toml registers Phase 5 Edge Functions');

const i18nSrc = fs.readFileSync(path.join(ROOT, 'js', 'i18n.js'), 'utf8');
assert(i18nSrc.includes('"nav.facilitator"') && i18nSrc.includes('"fac.next_beneficiary"') && i18nSrc.includes('"chat.disclosure"'), 'i18n.js includes bilingual facilitator and AI chat keys');

// Strict pure-language invariant: no mixed Kannada+English strings inside i18n entries except lang.toggle
const i18nCtx = { localStorage: { getItem: () => 'kn' }, window: {} };
vm.createContext(i18nCtx);
vm.runInContext(i18nSrc + '\nthis.__translations = translations;', i18nCtx);
const mixedEntries = [];
for (const [langKey, dict] of Object.entries(i18nCtx.__translations)) {
  for (const [k, v] of Object.entries(dict)) {
    if (k === 'lang.toggle') continue;
    const hasKn = /[\u0C80-\u0CFF]/.test(v);
    const hasEn = /[A-Za-z]{2,}/.test(v);
    if (hasKn && hasEn) mixedEntries.push(`${langKey}.${k}`);
  }
}
assert(mixedEntries.length === 0, `Strict pure-language i18n check (0 mixed entries; found: ${mixedEntries.join(', ')})`);

const compCss = fs.readFileSync(path.join(ROOT, 'css', 'components.css'), 'utf8');
const a11yCss = fs.readFileSync(path.join(ROOT, 'css', 'accessibility.css'), 'utf8');
assert(compCss.includes('.gk-chat-drawer') && compCss.includes('.fac-matrix-card'), 'components.css includes Facilitator Mode and AI Chat Drawer styles');
assert(a11yCss.includes('body.theme-high-contrast .gk-chat-drawer') && a11yCss.includes('.gk-chat-fab,'), 'accessibility.css handles high-contrast and print hiding for Phase 5 UI');

const htmlPages = ['index.html', 'schemes.html', 'scheme-detail.html', 'eligibility.html', 'facilitator.html', 'centers.html', 'profile.html'];
htmlPages.forEach(page => {
  const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
  assert(html.includes('href="/facilitator.html"') && html.includes('src="/js/chat-assistant.js"'), `${page} includes Facilitator Mode nav link and chat-assistant.js`);
});

// Multi-Government & Multi-Sector Catalog Expansion Coverage
const centralSchemes = schemesData.filter(s => s.sponsoring_government === 'central_govt');
const stateSchemes = schemesData.filter(s => s.sponsoring_government === 'karnataka_state');
assert(schemesData.length >= 30 && centralSchemes.length >= 15 && stateSchemes.length >= 15, `Expanded catalog has ${schemesData.length} schemes (${centralSchemes.length} central, ${stateSchemes.length} state)`);
['AGRI', 'WCD', 'HOUSING', 'MSME', 'RDPR', 'EDU', 'SWD', 'HEALTH', 'ENERGY'].forEach(dept => {
  assert(schemesData.some(s => s.department?.code === dept), `Catalog covers department/sector ${dept}`);
});

console.log('\n====================================================');
console.log(`PHASE 5 TEST RESULTS: ${passedTests}/${totalTests} Passed`);
console.log('====================================================');
process.exit(failedTests > 0 ? 1 : 0);
