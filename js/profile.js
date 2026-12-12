/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Profile & Feedback Controller (Phase 4)
 * Drives profile.html UI interactions, auth flows, bookmarks display,
 * checklist sync notifications, and protected feedback reports.
 */

'use strict';

class ProfileController {
  constructor() {
    this.activeTab = 'login'; // 'login' | 'signup' | 'forgot'
  }

  async init() {
    this.setupTabs();
    this.setupAuthForm();
    this.setupPreferencesForm();
    this.setupPushButton();
    this.setupCloudConfigForm();
    this.setupDeleteAccount();
    this.setupFeedbackModal();
    this.setupAuthStateListener();

    // Initial render based on existing session
    await this.refreshUI();

    // Re-render strings when language changes
    window.addEventListener('languageChanged', () => {
      this.refreshUI();
    });
  }

  isEn() {
    return window.i18n ? window.i18n.getLang() === 'en' : false;
  }

  t(key, fallback = '') {
    return window.i18n ? window.i18n.t(key, fallback) : (fallback || key);
  }

  setupTabs() {
    const tabLogin = document.getElementById('tabLoginBtn');
    const tabSignup = document.getElementById('tabSignupBtn');
    const tabForgot = document.getElementById('tabForgotBtn');
    const passGroup = document.getElementById('passwordGroup');
    const submitBtn = document.getElementById('authSubmitBtn');

    const setTab = (tab) => {
      this.activeTab = tab;
      [tabLogin, tabSignup, tabForgot].forEach(btn => btn?.classList.remove('active'));

      if (tab === 'login') {
        tabLogin?.classList.add('active');
        if (passGroup) passGroup.style.display = 'flex';
        if (submitBtn) submitBtn.textContent = this.t('profile.login_btn', 'Sign In');
      } else if (tab === 'signup') {
        tabSignup?.classList.add('active');
        if (passGroup) passGroup.style.display = 'flex';
        if (submitBtn) submitBtn.textContent = this.t('profile.signup_btn', 'Create Account');
      } else if (tab === 'forgot') {
        tabForgot?.classList.add('active');
        if (passGroup) passGroup.style.display = 'none';
        if (submitBtn) submitBtn.textContent = this.t('profile.reset_btn', 'Send Password Reset Link');
      }
    };

    tabLogin?.addEventListener('click', (e) => { e.preventDefault(); setTab('login'); });
    tabSignup?.addEventListener('click', (e) => { e.preventDefault(); setTab('signup'); });
    tabForgot?.addEventListener('click', (e) => { e.preventDefault(); setTab('forgot'); });
  }

  setupAuthForm() {
    const form = document.getElementById('authForm');
    const emailInput = document.getElementById('authEmail');
    const passInput = document.getElementById('authPassword');
    const alertBox = document.getElementById('authAlert');

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = emailInput?.value.trim();
      const password = passInput?.value;

      this.showAlert('', 'none');

      try {
        if (this.activeTab === 'login') {
          await window.gkAuth.signIn(email, password);
          this.showAlert(this.isEn() ? 'Signed in successfully.' : 'ಯಶಸ್ವಿಯಾಗಿ ಲಾಗಿನ್ ಆಗಿದೆ.', 'success');
        } else if (this.activeTab === 'signup') {
          const signUpRes = await window.gkAuth.signUp(email, password);
          if (signUpRes?.confirmationRequired) {
            this.showAlert(this.isEn()
              ? 'Account created! Please click the confirmation link sent to your email, then sign in.'
              : 'ಖಾತೆ ರಚನೆಯಾಗಿದೆ! ದಯವಿಟ್ಟು ನಿಮ್ಮ ಇಮೇಲ್‌ನಲ್ಲಿರುವ ದೃಢೀಕರಣ ಲಿಂಕ್ ಅನ್ನು ಕ್ಲಿಕ್ ಮಾಡಿ, ನಂತರ ಲಾಗಿನ್ ಆಗಿ.', 'info');
          } else {
            this.showAlert(this.isEn() ? 'Account created successfully.' : 'ಖಾತೆ ಯಶಸ್ವಿಯಾಗಿ ರಚನೆಯಾಗಿದೆ.', 'success');
          }
        } else if (this.activeTab === 'forgot') {
          await window.gkAuth.resetPassword(email);
          this.showAlert(this.isEn() ? 'Reset link sent to your email.' : 'ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸುವ ಲಿಂಕ್ ಕಳುಹಿಸಲಾಗಿದೆ.', 'info');
        }
        await this.refreshUI();
      } catch (err) {
        this.showAlert(err.message || (this.isEn() ? 'Authentication error' : 'ಲಾಗಿನ್ ದೋಷ'), 'error');
      }
    });

    const signOutBtn = document.getElementById('signOutBtn');
    signOutBtn?.addEventListener('click', async () => {
      await window.gkAuth.signOut();
      this.showAlert(this.isEn() ? 'Signed out.' : 'ಲಾಗ್‌ಔಟ್ ಮಾಡಲಾಗಿದೆ.', 'info');
      await this.refreshUI();
    });
  }

  showAlert(message, type) {
    const box = document.getElementById('authAlert');
    if (!box) return;
    if (type === 'none' || !message) {
      box.style.display = 'none';
      return;
    }

    box.style.display = 'block';
    box.textContent = message;

    if (type === 'error') {
      box.style.backgroundColor = '#fee2e2';
      box.style.color = '#991b1b';
      box.style.border = '1px solid #f87171';
    } else if (type === 'success') {
      box.style.backgroundColor = '#dcfce7';
      box.style.color = '#166534';
      box.style.border = '1px solid #86efac';
    } else {
      box.style.backgroundColor = '#e0f2fe';
      box.style.color = '#075985';
      box.style.border = '1px solid #7dd3fc';
    }
  }

  setupAuthStateListener() {
    window.addEventListener('gkAuthStateChanged', async () => {
      await this.refreshUI();
    });
  }

  async refreshUI() {
    const isAuth = window.gkAuth.isAuthenticated();
    const user = window.gkAuth.getUser();

    const unauthSection = document.getElementById('unauthSection');
    const authDashboard = document.getElementById('authDashboard');
    const userEmailDisplay = document.getElementById('userEmailDisplay');

    const submitBtn = document.getElementById('authSubmitBtn');
    if (submitBtn) {
      if (this.activeTab === 'signup') submitBtn.textContent = this.t('profile.signup_btn', 'Create Account');
      else if (this.activeTab === 'forgot') submitBtn.textContent = this.t('profile.reset_btn', 'Send Password Reset Link');
      else submitBtn.textContent = this.t('profile.login_btn', 'Sign In');
    }

    if (isAuth && user) {
      if (unauthSection) unauthSection.style.display = 'none';
      if (authDashboard) authDashboard.style.display = 'block';
      if (userEmailDisplay) userEmailDisplay.textContent = user.email || 'Citizen User';

      await this.renderSavedSchemes();
      await this.renderSyncedChecklists();
      await this.loadPreferences();
    } else {
      if (unauthSection) unauthSection.style.display = 'block';
      if (authDashboard) authDashboard.style.display = 'none';
    }
  }

  async renderSavedSchemes() {
    const container = document.getElementById('savedSchemesList');
    if (!container) return;

    const saved = await window.gkAuth.getSavedSchemes();
    const lang = window.i18n ? window.i18n.getLang() : 'kn';

    if (!saved || saved.length === 0) {
      container.innerHTML = `
        <p style="font-size: var(--font-size-sm); color: var(--color-text-muted);">
          ${this.t('profile.no_saved_schemes', 'No saved schemes yet.')}
        </p>
      `;
      return;
    }

    const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const html = saved.map(scheme => {
      const title = esc(lang === 'kn' ? (scheme.title_kn || scheme.title_en) : scheme.title_en);
      const rawSlug = String(scheme.slug || '');
      const urlSlug = encodeURIComponent(rawSlug);
      const attrSlug = esc(rawSlug);
      return `
        <div style="display: flex; justify-content: space-between; align-items: center; padding: var(--space-3); border: 1px solid var(--color-border); border-radius: var(--radius-md); margin-bottom: var(--space-2); background: #ffffff;">
          <div>
            <strong style="color: var(--color-primary-dark); font-size: var(--font-size-sm);">${title}</strong>
          </div>
          <div style="display: flex; gap: var(--space-2);">
            <a href="/scheme-detail.html?slug=${urlSlug}" class="btn btn-outline" style="min-height: 36px; padding: 4px 10px; font-size: var(--font-size-xs);">
              ${lang === 'kn' ? 'ವಿವರ' : 'View'}
            </a>
            <button class="btn btn-outline remove-saved-btn" data-slug="${attrSlug}" style="min-height: 36px; padding: 4px 10px; font-size: var(--font-size-xs); color: #dc2626; border-color: #fca5a5;">
              ✕
            </button>
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = html;

    container.querySelectorAll('.remove-saved-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const slug = btn.getAttribute('data-slug');
        if (slug) {
          await window.gkAuth.removeSavedScheme(slug);
          await this.renderSavedSchemes();
        }
      });
    });
  }

  async renderSyncedChecklists() {
    const container = document.getElementById('syncedChecklistBadges');
    if (!container) return;

    const localChecklistKeys = Object.keys(localStorage).filter(k => k.startsWith('gk_checklist_'));
    if (!localChecklistKeys.length) {
      container.innerHTML = `<span style="font-size: var(--font-size-xs); color: var(--color-text-muted);">${this.isEn() ? 'No local checklists found.' : 'ಯಾವುದೇ ಸ್ಥಳೀಯ ಪರಿಶೀಲನಾ ಪಟ್ಟಿ ಕಂಡುಬಂದಿಲ್ಲ.'}</span>`;
      return;
    }

    const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const html = localChecklistKeys.map(k => {
      const slug = esc(k.replace('gk_checklist_', ''));
      let data = {};
      try { data = JSON.parse(localStorage.getItem(k) || '{}'); } catch (_) { data = {}; }
      const count = Object.values(data).filter(Boolean).length;
      const readyLabel = this.isEn() ? `${count} docs ready` : `${count} ದಾಖಲೆಗಳು ಸಿದ್ಧವಾಗಿವೆ`;
      return `
        <span class="badge badge--success" style="font-size: var(--font-size-xs); padding: 4px 8px;">
          ✓ ${slug}: ${readyLabel}
        </span>
      `;
    }).join('');

    container.innerHTML = html;
  }

  async loadPreferences() {
    const prefs = await window.gkAuth.getPreferences();
    if (!prefs) return;

    const inSite = document.getElementById('prefInSite');
    const email = document.getElementById('prefEmail');
    const push = document.getElementById('prefPush');

    if (inSite) inSite.checked = Boolean(prefs.notify_in_site);
    if (email) email.checked = Boolean(prefs.notify_email_deadlines);
    if (push) push.checked = Boolean(prefs.notify_push_deadlines);
  }

  setupPreferencesForm() {
    const form = document.getElementById('preferencesForm');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const inSite = document.getElementById('prefInSite')?.checked;
      const email = document.getElementById('prefEmail')?.checked;
      const push = document.getElementById('prefPush')?.checked;

      try {
        await window.gkAuth.updatePreferences({
          notify_in_site: inSite,
          notify_email_deadlines: email,
          notify_email_renewals: email,
          notify_push_deadlines: push,
          notify_push_renewals: push
        });
        this.showAlert(this.isEn() ? 'Preferences saved.' : 'ಆಯ್ಕೆಗಳನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ.', 'success');
      } catch (err) {
        this.showAlert(err.message || (this.isEn() ? 'Failed to save preferences' : 'ಆಯ್ಕೆಗಳನ್ನು ಉಳಿಸಲು ವಿಫಲವಾಗಿದೆ'), 'error');
      }
    });
  }

  setupPushButton() {
    const pushBtn = document.getElementById('enablePushBtn');
    const statusText = document.getElementById('pushStatusText');
    pushBtn?.addEventListener('click', async () => {
      try {
        const res = await window.gkAuth.subscribeToWebPush();
        const pushBox = document.getElementById('prefPush');
        if (pushBox) pushBox.checked = true;
        await window.gkAuth.updatePreferences({
          notify_push_deadlines: true,
          notify_push_renewals: true
        });
        if (statusText) {
          statusText.textContent = res.mode === 'live'
            ? (this.isEn() ? '✓ Web Push active.' : '✓ ಪುಶ್ ಅಧಿಸೂಚನೆ ಸಕ್ರಿಯವಾಗಿದೆ.')
            : (this.isEn() ? '✓ Web Push permission granted (Demo Mode).' : '✓ ಪುಶ್ ಅನುಮತಿ ನೀಡಲಾಗಿದೆ (ಡೆಮೊ ಮೋಡ್).');
        }
        this.showAlert(this.isEn() ? 'Web Push notifications enabled.' : 'ಪುಶ್ ಅಧಿಸೂಚನೆ ಸಕ್ರಿಯಗೊಂಡಿದೆ.', 'success');
      } catch (err) {
        if (statusText) statusText.textContent = '⚠ ' + (err.message || (this.isEn() ? 'Unable to enable push.' : 'ಪುಶ್ ಸಕ್ರಿಯಗೊಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.'));
        this.showAlert(err.message || (this.isEn() ? 'Web Push error' : 'ಪುಶ್ ದೋಷ'), 'error');
      }
    });
  }

  setupCloudConfigForm() {
    const badge = document.getElementById('cloudModeBadge');
    const urlInput = document.getElementById('cfgSupabaseUrl');
    const keyInput = document.getElementById('cfgSupabaseKey');
    const vapidInput = document.getElementById('cfgVapidKey');
    const form = document.getElementById('cloudConfigForm');
    const resetBtn = document.getElementById('resetCloudCfgBtn');

    const updateStatus = () => {
      if (badge) {
        if (window.gkAuth.isConfigured()) {
          badge.textContent = this.isEn() ? 'Live Supabase Connected' : 'ಲೈವ್ ಸುಪಾಬೇಸ್ ಸಂಪರ್ಕಿತವಾಗಿದೆ';
        } else if (window.gkAuth.hasCredentials()) {
          badge.textContent = this.isEn() ? 'Credentials Saved (Offline/Demo)' : 'ವಿವರಗಳು ಉಳಿದಿವೆ (ಆಫ್‌ಲೈನ್)';
        } else {
          badge.textContent = this.isEn() ? 'Demo Mode (Local)' : 'ಲೋಕಲ್ ಡೆಮೊ ಮೋಡ್';
        }
      }
      if (urlInput) urlInput.value = window.gkAuth.supabaseUrl || '';
      if (keyInput) keyInput.value = window.gkAuth.supabaseAnonKey || '';
      if (vapidInput) vapidInput.value = window.gkAuth.vapidPublicKey || '';
    };

    updateStatus();
    window.addEventListener('languageChanged', updateStatus);

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const url = urlInput?.value.trim();
      const key = keyInput?.value.trim();
      const vapid = vapidInput?.value.trim();
      if (!url || !key) {
        this.showAlert(this.isEn() ? 'Supabase URL and Anon Key are required for live mode.' : 'ಲೈವ್ ಮೋಡ್‌ಗೆ ಸುಪಾಬೇಸ್ ಯುಆರ್‌ಎಲ್ ಮತ್ತು ಸಾರ್ವಜನಿಕ ಕೀ ಅಗತ್ಯವಿದೆ.', 'error');
        return;
      }
      await window.gkAuth.configureLiveCredentials(url, key, vapid);
      updateStatus();
      this.showAlert(this.isEn() ? '☁️ Live Supabase credentials configured! Reloading session...' : '☁️ ಸುಪಾಬೇಸ್ ಸಂಪರ್ಕ ಉಳಿಸಲಾಗಿದೆ! ಮರುಲೋಡ್ ಆಗುತ್ತಿದೆ...', 'success');
      await this.refreshUI();
    });

    resetBtn?.addEventListener('click', async () => {
      window.gkAuth.clearLiveCredentials();
      updateStatus();
      this.showAlert(this.isEn() ? 'Switched back to Demo Mode (Local).' : 'ಲೋಕಲ್ ಡೆಮೊ ಮೋಡ್‌ಗೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.', 'info');
      await this.refreshUI();
    });
  }

  setupDeleteAccount() {
    const btn = document.getElementById('deleteAccountBtn');
    btn?.addEventListener('click', async () => {
      const confirmMsg = this.t('profile.delete_confirm', 'Are you sure you want to permanently delete your account?');
      if (window.confirm(confirmMsg)) {
        try {
          await window.gkAuth.deleteAccount();
          this.showAlert(this.isEn() ? 'Account successfully deleted.' : 'ಖಾತೆ ಶಾಶ್ವತವಾಗಿ ಅಳಿಸಲ್ಪಟ್ಟಿದೆ.', 'info');
          await this.refreshUI();
        } catch (err) {
          this.showAlert(err.message || (this.isEn() ? 'Deletion error' : 'ಅಳಿಸುವಲ್ಲಿ ದೋಷ'), 'error');
        }
      }
    });
  }

  setupFeedbackModal() {
    const openBtn = document.getElementById('openFeedbackBtn');
    const modal = document.getElementById('feedbackModal');
    const cancelBtn = document.getElementById('fbCancelBtn');
    const form = document.getElementById('feedbackForm');

    const openModal = () => {
      if (modal) {
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.getElementById('fbMessage')?.focus();
      }
    };

    const closeModal = () => {
      if (modal) {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
      }
    };

    openBtn?.addEventListener('click', openModal);
    cancelBtn?.addEventListener('click', closeModal);
    modal?.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal?.classList.contains('is-open')) {
        closeModal();
      }
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const type = document.getElementById('fbType')?.value;
      const message = document.getElementById('fbMessage')?.value;
      const phone = document.getElementById('fbPhone')?.value;

      try {
        const res = await window.gkAuth.submitFeedback({
          reportType: type,
          message,
          phone
        });

        alert(this.isEn()
          ? (res.message_en || 'Report submitted. Thank you!')
          : (res.message_kn || 'ವರದಿ ಸಲ್ಲಿಕೆಯಾಗಿದೆ. ಧನ್ಯವಾದಗಳು!'));
        closeModal();
        form.reset();
      } catch (err) {
        alert((this.isEn() ? 'Submission failed: ' : 'ಸಲ್ಲಿಕೆ ವಿಫಲವಾಗಿದೆ: ') + (err.message || (this.isEn() ? 'Error' : 'ದೋಷ')));
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.profileCtrl = new ProfileController();
  window.profileCtrl.init();
});
