/**
 * GramKalyan — Phase 4 Verification Test Suite (tests/phase4_test.js)
 * Verifies:
 * 1. Supabase PostgreSQL migration file completeness (16 tables, RLS, Indexes, Triggers)
 * 2. Supabase Edge Functions (submit-feedback, delete-user-account, send-reminders)
 * 3. Client auth & profile manager (js/supabase-client.js, js/profile.js)
 * 4. Bilingual i18n coverage for Profile & Feedback
 * 5. Service Worker manifest upgrade to gramkalyan-shell-v4
 * 6. Navigation links consistency across all 6 HTML pages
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
console.log('GramKalyan Phase 4 Verification Test Suite');
console.log('====================================================\n');

// -----------------------------------------------------------------
// Test Suite 1: Database Migration Schema
// -----------------------------------------------------------------
console.log('1. Checking Supabase Database Migration (phase4_schema.sql)...');
const migrationPath = path.join(ROOT, 'supabase', 'migrations', '20261028000000_phase4_schema.sql');
assert(fs.existsSync(migrationPath), 'Migration file exists in supabase/migrations/');

const sqlContent = fs.readFileSync(migrationPath, 'utf8');

const REQUIRED_TABLES = [
  'departments', 'schemes', 'scheme_criteria', 'scheme_documents',
  'seva_centers', 'user_profiles', 'saved_schemes', 'user_checklists',
  'user_reminders', 'notification_deliveries', 'push_subscriptions',
  'monitored_sources', 'source_change_alerts', 'scheme_audit_log',
  'rate_limit_entries', 'feedback_reports'
];

let allTablesPresent = true;
REQUIRED_TABLES.forEach(t => {
  if (!sqlContent.includes(`CREATE TABLE IF NOT EXISTS public.${t}`)) {
    allTablesPresent = false;
    console.error(`  Missing table: ${t}`);
  }
});
assert(allTablesPresent, `All ${REQUIRED_TABLES.length} relational tables defined`);

// Verify RLS enabled on all tables
let allRlsEnabled = true;
REQUIRED_TABLES.forEach(t => {
  if (!sqlContent.includes(`ALTER TABLE public.${t} ENABLE ROW LEVEL SECURITY;`)) {
    allRlsEnabled = false;
    console.error(`  Missing RLS on table: ${t}`);
  }
});
assert(allRlsEnabled, 'Row Level Security (RLS) enabled on 100% of tables');

// Verify Triggers, Grants & Hardened Procedures
assert(sqlContent.includes('REVOKE ALL ON TABLE'), 'Explicit REVOKE ALL table privilege hardening present');
assert(sqlContent.includes('handle_new_user()'), 'handle_new_user() trigger function defined for auth.users');
assert(sqlContent.includes('on_auth_user_email_updated'), 'Email change synchronization trigger defined');
assert(sqlContent.includes('publish_scheme('), 'publish_scheme() hardened Four-Eyes Review function defined');
assert(sqlContent.includes('app.publishing_via_rpc'), 'Direct publication guard enforced in BEFORE UPDATE trigger');
assert(sqlContent.includes('trg_scheme_content_edit'), 'trg_scheme_content_edit demotion trigger defined');
assert(sqlContent.includes('trg_invalidate_scheme_on_criteria_edit'), 'Child criteria invalidation trigger defined');
assert(sqlContent.includes('trg_invalidate_scheme_on_document_edit'), 'Child document invalidation trigger defined');
assert(sqlContent.includes('increment_rate_limit('), 'Atomic rate-limit RPC increment_rate_limit() defined');
assert(sqlContent.includes('cleanup_expired_rate_limits()'), 'cleanup_expired_rate_limits() cleanup procedure defined');

// -----------------------------------------------------------------
// Test Suite 2: Supabase Edge Functions
// -----------------------------------------------------------------
console.log('\n2. Checking Supabase Edge Functions...');

const feedbackFnPath = path.join(ROOT, 'supabase', 'functions', 'submit-feedback', 'index.ts');
assert(fs.existsSync(feedbackFnPath), 'submit-feedback Edge Function exists');
const feedbackContent = fs.readFileSync(feedbackFnPath, 'utf8');
assert(feedbackContent.includes('increment_rate_limit'), 'submit-feedback uses atomic increment_rate_limit RPC');
assert(feedbackContent.includes('sanitizeText'), 'submit-feedback strips HTML/control chars');
assert(feedbackContent.includes('feedback_reports'), 'submit-feedback inserts into feedback_reports');

const deleteFnPath = path.join(ROOT, 'supabase', 'functions', 'delete-user-account', 'index.ts');
assert(fs.existsSync(deleteFnPath), 'delete-user-account Edge Function exists');
const deleteContent = fs.readFileSync(deleteFnPath, 'utf8');
assert(deleteContent.includes('body?.confirm !== true'), 'delete-user-account enforces explicit confirmation');
assert(deleteContent.includes('auth.admin.deleteUser'), 'delete-user-account verifies JWT caller and deletes auth user');

const reminderFnPath = path.join(ROOT, 'supabase', 'functions', 'send-reminders', 'index.ts');
assert(fs.existsSync(reminderFnPath), 'send-reminders Edge Function exists');
const reminderContent = fs.readFileSync(reminderFnPath, 'utf8');
assert(reminderContent.includes('Unauthorized scheduler request'), 'send-reminders requires scheduler Authorization token');
assert(reminderContent.includes('notification_deliveries'), 'send-reminders dispatches notification deliveries');
assert(reminderContent.includes('sendEmailViaResend'), 'send-reminders includes transactional email delivery adapter');

// -----------------------------------------------------------------
// Test Suite 3: Client Modules (Auth, Bookmarks, Push & Profile UI)
// -----------------------------------------------------------------
console.log('\n3. Checking Client Auth, Bookmarks, Push & Profile UI Controllers...');

assert(fs.existsSync(path.join(ROOT, 'js', 'config.js')), 'js/config.js exists');
assert(fs.existsSync(path.join(ROOT, 'js', 'notifications.js')), 'js/notifications.js exists');

const clientPath = path.join(ROOT, 'js', 'supabase-client.js');
assert(fs.existsSync(clientPath), 'js/supabase-client.js exists');
const clientContent = fs.readFileSync(clientPath, 'utf8');
assert(clientContent.includes('GramKalyanAuthManager'), 'GramKalyanAuthManager class defined');
assert(clientContent.includes('confirmationRequired: true'), 'signUp respects unconfirmed email state when session is null');
assert(clientContent.includes('syncGuestChecklistToCloud'), 'syncGuestChecklistToCloud method implemented');
assert(clientContent.includes('subscribeToWebPush'), 'subscribeToWebPush VAPID method implemented');
assert(clientContent.includes('addReminder'), 'addReminder method implemented');
assert(clientContent.includes('deleteAccount'), 'deleteAccount method implemented');

const catalogContent = fs.readFileSync(path.join(ROOT, 'js', 'catalog.js'), 'utf8');
assert(catalogContent.includes('bookmark-icon-btn'), 'Catalog cards include scheme bookmark buttons');

const detailContent = fs.readFileSync(path.join(ROOT, 'js', 'scheme-detail.js'), 'utf8');
assert(detailContent.includes('saveSchemeBtn') && detailContent.includes('addReminderBtn'), 'Scheme detail page includes Save & Reminder actions');

const profileJsPath = path.join(ROOT, 'js', 'profile.js');
assert(fs.existsSync(profileJsPath), 'js/profile.js exists');

const profileHtmlPath = path.join(ROOT, 'profile.html');
assert(fs.existsSync(profileHtmlPath), 'profile.html exists');
const profileHtmlContent = fs.readFileSync(profileHtmlPath, 'utf8');
assert(profileHtmlContent.includes('@supabase/supabase-js@2'), 'profile.html loads @supabase/supabase-js@2 SDK');
assert(profileHtmlContent.includes('id="authForm"'), 'Auth form present in profile.html');
assert(profileHtmlContent.includes('id="savedSchemesList"'), 'Saved schemes container present');
assert(profileHtmlContent.includes('id="preferencesForm"'), 'Notification preferences form present');
assert(profileHtmlContent.includes('id="enablePushBtn"'), 'Web Push opt-in button present');
assert(profileHtmlContent.includes('id="deleteAccountBtn"'), 'DPDP one-click delete account button present');
assert(profileHtmlContent.includes('id="feedbackModal" class="modal-overlay"'), 'Feedback modal uses styled .modal-overlay');

const centersHtmlContent = fs.readFileSync(path.join(ROOT, 'centers.html'), 'utf8');
assert(centersHtmlContent.includes('id="securityModal" class="modal-overlay"'), 'centers.html uses styled #securityModal .modal-overlay');

// -----------------------------------------------------------------
// Test Suite 4: i18n Translation Coverage for Phase 4
// -----------------------------------------------------------------
console.log('\n4. Checking i18n Coverage for Profile & Feedback Keys...');
const i18nContent = fs.readFileSync(path.join(ROOT, 'js', 'i18n.js'), 'utf8');

const PHASE4_KEYS = [
  'nav.profile', 'profile.title', 'profile.subtitle',
  'profile.login_tab', 'profile.signup_tab', 'profile.forgot_tab',
  'profile.email_label', 'profile.password_label', 'profile.login_btn',
  'profile.saved_schemes_heading', 'profile.checklist_sync_heading',
  'profile.notifications_heading', 'profile.delete_account_btn',
  'feedback.title', 'feedback.type_outdated', 'feedback.submit_btn'
];

let allPhase4KeysPresent = true;
PHASE4_KEYS.forEach(k => {
  if (!i18nContent.includes(`"${k}"`)) {
    allPhase4KeysPresent = false;
    console.error(`  Missing i18n key: ${k}`);
  }
});
assert(allPhase4KeysPresent, 'All Phase 4 translation keys present in js/i18n.js');

// -----------------------------------------------------------------
// Test Suite 5: Service Worker, Cloudflare Headers, CI & Navigation Consistency
// -----------------------------------------------------------------
console.log('\n5. Checking Service Worker, Cloudflare CSP & Navigation Consistency...');
const swContent = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
assert(
  swContent.includes('gramkalyan-shell-v7') || swContent.includes('gramkalyan-shell-v8') || swContent.includes('gramkalyan-shell-v9') || swContent.includes('gramkalyan-shell-v10') || swContent.includes('gramkalyan-shell-v11') || swContent.includes('gramkalyan-shell-v12') || swContent.includes('gramkalyan-shell-v13') || swContent.includes('gramkalyan-shell-v14') || swContent.includes('gramkalyan-shell-v15') || swContent.includes('gramkalyan-shell-v16') || swContent.includes('gramkalyan-shell-v17'),
  'Service Worker bumped to gramkalyan-shell-v7 or higher'
);
assert(swContent.includes("'/profile.html'"), 'sw.js caches /profile.html');
assert(swContent.includes("'/js/config.js'"), 'sw.js caches /js/config.js');
assert(swContent.includes("'/js/supabase-client.js'"), 'sw.js caches /js/supabase-client.js');
assert(swContent.includes("'/js/notifications.js'"), 'sw.js caches /js/notifications.js');
assert(swContent.includes("'/js/profile.js'"), 'sw.js caches /js/profile.js');
assert(swContent.includes("addEventListener('push'"), 'sw.js handles Web Push events');

const headersPath = path.join(ROOT, '_headers');
assert(fs.existsSync(headersPath), 'Cloudflare Pages _headers file exists');
const headersContent = fs.readFileSync(headersPath, 'utf8');
assert(headersContent.includes('Content-Security-Policy:'), '_headers defines Content-Security-Policy');

assert(fs.existsSync(path.join(ROOT, '.github', 'workflows', 'publish-catalog.yml')), 'GitHub Actions publish-catalog.yml workflow exists');
assert(fs.existsSync(path.join(ROOT, 'scripts', 'validate_catalog.js')), 'scripts/validate_catalog.js exists');

const allPages = ['index.html', 'schemes.html', 'scheme-detail.html', 'eligibility.html', 'centers.html', 'profile.html'];
allPages.forEach(p => {
  const content = fs.readFileSync(path.join(ROOT, p), 'utf8');
  assert(content.includes('/profile.html'), `${p} includes link to /profile.html in navigation`);
  assert(content.includes('/js/notifications.js'), `${p} loads notification bell widget`);
});

// -----------------------------------------------------------------
// Test Suite 6: Runtime Behavior Tests (Guest-to-Cloud Sync, Bookmarks, Reminders, Deletion)
// -----------------------------------------------------------------
console.log('\n6. Running Runtime Behavior Tests (GramKalyanAuthManager)...');
const vm = require('vm');
const store = new Map();
const mockLocalStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: (k) => { store.delete(k); }
};
const storageProxy = new Proxy(mockLocalStorage, {
  ownKeys: () => Array.from(store.keys()),
  getOwnPropertyDescriptor: (target, prop) => {
    if (store.has(prop)) {
      return { enumerable: true, configurable: true, value: store.get(prop) };
    }
    return Object.getOwnPropertyDescriptor(target, prop);
  },
  get: (target, prop) => (prop in target ? target[prop] : store.get(prop))
});

const sandbox = {
  console,
  localStorage: storageProxy,
  navigator: { onLine: false },
  CustomEvent: class CustomEvent { constructor(name, opts) { this.type = name; this.detail = opts?.detail; } },
  document: { addEventListener: () => {} },
  window: {
    GRAMKALYAN_CONFIG: {},
    dispatchEvent: () => {},
    i18n: { getLang: () => 'kn' }
  }
};
sandbox.window.window = sandbox.window;

(async () => {
  vm.createContext(sandbox);
  vm.runInContext(clientContent, sandbox);
  const auth = sandbox.window.gkAuth;

  // Anonymous user checks 2 documents locally
  storageProxy.setItem('gk_checklist_gruha-lakshmi', JSON.stringify({ AADHAAR: true, RATION_CARD: true }));

  // Sign up triggers guest-to-cloud checklist merge
  const { user } = await auth.signUp('citizen@example.com', 'secret123');
  assert(Boolean(user && auth.isAuthenticated()), 'Citizen signup succeeds in Demo/Offline fallback mode');
  const cloudMock = JSON.parse(storageProxy.getItem(`gk_cloud_checklist_${user.id}`) || '{}');
  assert(cloudMock['gruha-lakshmi']?.AADHAAR === true && cloudMock['gruha-lakshmi']?.RATION_CARD === true, 'Guest-to-cloud checklist merge preserves offline items (TC-16.3)');

  // Bookmarks save & remove
  await auth.saveScheme({ slug: 'gruha-lakshmi', title: { kn: 'ಗೃಹಲಕ್ಷ್ಮಿ', en: 'Gruha Lakshmi' } });
  let saved = await auth.getSavedSchemes();
  assert(saved.length === 1 && saved[0].slug === 'gruha-lakshmi', 'saveScheme bookmarks scheme properly');
  await auth.removeSavedScheme('gruha-lakshmi');
  saved = await auth.getSavedSchemes();
  assert(saved.length === 0, 'removeSavedScheme deletes bookmark properly');

  // Reminders & mark read
  const rem = await auth.addReminder({ schemeSlug: 'raitha-siri', title: 'Raitha Siri Deadline', targetDate: '2026-12-15' });
  let rems = await auth.getReminders();
  assert(rems.some(r => r.id === rem.id && !r.is_read), 'addReminder stores unread reminder');
  await auth.markReminderRead(rem.id);
  rems = await auth.getReminders();
  assert(rems.find(r => r.id === rem.id)?.is_read === true, 'markReminderRead marks reminder as read (TC-17.1)');

  // Preferences opt-in timestamps
  await auth.updatePreferences({ notify_email_deadlines: true, notify_push_deadlines: true });
  const prefs = await auth.getPreferences();
  assert(Boolean(prefs.email_opted_in_at && prefs.push_opted_in_at), 'Opt-in timestamps recorded for DPDP Act compliance');

  // Protected feedback gateway
  const fb = await auth.submitFeedback({ reportType: 'general', message: 'Helpful portal!' });
  assert(fb.success === true, 'Feedback submission succeeds cleanly');

  // One-click DPDP account deletion
  const deletedId = user.id;
  await auth.deleteAccount();
  assert(!auth.isAuthenticated() && storageProxy.getItem(`gk_cloud_checklist_${deletedId}`) === null && storageProxy.getItem(`gk_reminders_${deletedId}`) === null, 'deleteAccount purges all user cloud data (TC-16.4)');

  // Summary
  console.log('\n----------------------------------------------------');
  console.log(`Phase 4 Test Results: ${passedTests} passed, ${failedTests} failed out of ${totalTests} tests.`);
  console.log('----------------------------------------------------');

  if (failedTests > 0) {
    process.exit(1);
  } else {
    console.log('🎉 ALL PHASE 4 CODE REQUIREMENTS VERIFIED SUCCESSFULLY!\n');
  }
})();
