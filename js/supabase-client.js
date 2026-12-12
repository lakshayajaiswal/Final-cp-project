/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Supabase Client & Cloud Profile Manager (Phase 4)
 * Handles voluntary DPDP-compliant citizen authentication, guest-to-cloud
 * checklist synchronization, cross-device bookmarks, multi-channel reminders,
 * Web Push subscriptions, and protected feedback submissions.
 *
 * Gracefully falls back to Demo/Local Mode when live Supabase credentials are not configured
 * or when browsing offline in rural low-connectivity areas.
 */

'use strict';

class GramKalyanAuthManager {
  constructor() {
    this.supabaseUrl = (window.GRAMKALYAN_CONFIG?.SUPABASE_URL || localStorage.getItem('gk_supabase_url') || '').trim();
    this.supabaseAnonKey = (window.GRAMKALYAN_CONFIG?.SUPABASE_ANON_KEY || localStorage.getItem('gk_supabase_anon_key') || '').trim();
    this.vapidPublicKey = (window.GRAMKALYAN_CONFIG?.VAPID_PUBLIC_KEY || localStorage.getItem('gk_vapid_public_key') || '').trim();
    this.isLive = Boolean(this.supabaseUrl && this.supabaseAnonKey && window.supabase);
    this.client = null;
    this.currentUser = null;

    if (this.isLive) {
      try {
        this.client = window.supabase.createClient(this.supabaseUrl, this.supabaseAnonKey);
      } catch (e) {
        console.warn('[GramKalyan Auth] Failed to initialize Supabase client:', e);
        this.isLive = false;
      }
    }

    if (!this.isLive) {
      const demoUserJson = localStorage.getItem('gk_demo_user');
      if (demoUserJson) {
        try {
          this.currentUser = JSON.parse(demoUserJson);
        } catch (_) {
          this.currentUser = null;
        }
      }
    }
  }

  async ensureSdk() {
    if (window.supabase) return true;
    if (!this.hasCredentials() || !navigator.onLine) return false;

    return new Promise((resolve) => {
      let script = document.getElementById('supabaseJsCdn');
      if (!script) {
        script = document.createElement('script');
        script.id = 'supabaseJsCdn';
        script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
        script.async = true;
        document.head.appendChild(script);
      }
      script.addEventListener('load', () => resolve(Boolean(window.supabase)), { once: true });
      script.addEventListener('error', () => resolve(false), { once: true });
      setTimeout(() => resolve(Boolean(window.supabase)), 4000);
    });
  }

  async init() {
    if (this.hasCredentials() && !window.supabase) {
      await this.ensureSdk();
      if (window.supabase) {
        try {
          this.client = window.supabase.createClient(this.supabaseUrl, this.supabaseAnonKey);
          this.isLive = true;
        } catch (e) {
          console.warn('[GramKalyan Auth] Failed to initialize Supabase client:', e);
        }
      }
    }

    if (this.isLive && this.client) {
      try {
        const { data: { session } } = await this.client.auth.getSession();
        this.currentUser = session ? session.user : null;

        this.client.auth.onAuthStateChange(async (event, session) => {
          this.currentUser = session ? session.user : null;
          if (event === 'SIGNED_IN') {
            await this.syncGuestChecklistToCloud();
          }
          window.dispatchEvent(new CustomEvent('gkAuthStateChanged', { detail: { user: this.currentUser, event } }));
        });
      } catch (err) {
        console.warn('[GramKalyan Auth] Session check failed (offline?):', err);
      }
    }
    return this.currentUser;
  }

  isConfigured() {
    return this.isLive;
  }

  hasCredentials() {
    return Boolean(this.supabaseUrl && this.supabaseAnonKey);
  }

  async configureLiveCredentials(url, anonKey, vapidKey = '') {
    if (url && anonKey) {
      const cleanedUrl = url.trim().replace(/\/+$/, '');
      let parsed;
      try {
        parsed = new URL(cleanedUrl);
      } catch (_) {
        throw new Error('Invalid Supabase Project URL.');
      }
      if (parsed.protocol !== 'https:' || !parsed.hostname.endsWith('.supabase.co')) {
        throw new Error('Supabase URL must use HTTPS and end with .supabase.co.');
      }

      this.supabaseUrl = cleanedUrl;
      this.supabaseAnonKey = anonKey.trim();
      localStorage.setItem('gk_supabase_url', this.supabaseUrl);
      localStorage.setItem('gk_supabase_anon_key', this.supabaseAnonKey);

      if (vapidKey) {
        this.vapidPublicKey = vapidKey.trim();
        localStorage.setItem('gk_vapid_public_key', this.vapidPublicKey);
      }

      await this.ensureSdk();
      if (window.supabase) {
        this.client = window.supabase.createClient(this.supabaseUrl, this.supabaseAnonKey);
        this.isLive = true;
        localStorage.removeItem('gk_demo_user');
        this.currentUser = null;
        await this.init();
      }
      return true;
    }
    return false;
  }

  clearLiveCredentials() {
    localStorage.removeItem('gk_supabase_url');
    localStorage.removeItem('gk_supabase_anon_key');
    localStorage.removeItem('gk_vapid_public_key');
    this.supabaseUrl = '';
    this.supabaseAnonKey = '';
    this.vapidPublicKey = '';
    this.client = null;
    this.isLive = false;
    this.currentUser = null;
    window.dispatchEvent(new CustomEvent('gkAuthStateChanged', { detail: { user: null, event: 'CREDENTIALS_CLEARED' } }));
  }

  getUser() {
    return this.currentUser;
  }

  isAuthenticated() {
    return Boolean(this.currentUser);
  }

  /**
   * User Signup
   */
  async signUp(email, password) {
    email = (email || '').trim();
    if (!email || !password) throw new Error('Email and password are required.');

    if (this.isLive && this.client) {
      const { data, error } = await this.client.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin + '/profile.html',
          data: { preferred_language: window.i18n ? window.i18n.getLang() : 'kn' }
        }
      });
      if (error) throw error;
      if (data.session && data.session.user) {
        this.currentUser = data.session.user;
        await this.syncGuestChecklistToCloud();
        window.dispatchEvent(new CustomEvent('gkAuthStateChanged', { detail: { user: this.currentUser, event: 'SIGNED_IN' } }));
        return { user: data.user, session: data.session, confirmationRequired: false };
      }
      // Respect Supabase email confirmation state: do not mark user authenticated without a valid session JWT
      this.currentUser = null;
      return { user: data.user, session: null, confirmationRequired: true };
    } else {
      const user = {
        id: 'demo-user-' + Date.now(),
        email: email,
        created_at: new Date().toISOString()
      };
      this.currentUser = user;
      localStorage.setItem('gk_demo_user', JSON.stringify(user));
      await this.syncGuestChecklistToCloud();
      window.dispatchEvent(new CustomEvent('gkAuthStateChanged', { detail: { user, event: 'SIGNED_IN' } }));
      return { user, session: { access_token: 'demo_token' } };
    }
  }

  /**
   * User Sign In
   */
  async signIn(email, password) {
    email = (email || '').trim();
    if (!email || !password) throw new Error('Email and password are required.');

    if (this.isLive && this.client) {
      const { data, error } = await this.client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      this.currentUser = data.user;
      await this.syncGuestChecklistToCloud();
      return { user: data.user, session: data.session };
    } else {
      const user = {
        id: 'demo-user-12345',
        email: email,
        created_at: new Date().toISOString()
      };
      this.currentUser = user;
      localStorage.setItem('gk_demo_user', JSON.stringify(user));
      await this.syncGuestChecklistToCloud();
      window.dispatchEvent(new CustomEvent('gkAuthStateChanged', { detail: { user, event: 'SIGNED_IN' } }));
      return { user, session: { access_token: 'demo_token' } };
    }
  }

  /**
   * User Sign Out
   */
  async signOut() {
    if (this.isLive && this.client) {
      await this.client.auth.signOut();
    } else {
      localStorage.removeItem('gk_demo_user');
    }
    this.currentUser = null;
    window.dispatchEvent(new CustomEvent('gkAuthStateChanged', { detail: { user: null, event: 'SIGNED_OUT' } }));
  }

  /**
   * Password Reset
   */
  async resetPassword(email) {
    email = (email || '').trim();
    if (!email) throw new Error('Email is required.');
    if (this.isLive && this.client) {
      const { error } = await this.client.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + '/profile.html'
      });
      if (error) throw error;
    }
    return true;
  }

  /**
   * Guest to Cloud Checklist Synchronizer (TASK-4.3)
   * Merges local checklist states without blindly overwriting cloud-checked items.
   */
  async syncGuestChecklistToCloud() {
    if (!this.currentUser) return;

    const localChecklistKeys = Object.keys(localStorage).filter(k => k.startsWith('gk_checklist_'));
    if (!localChecklistKeys.length) return;

    for (const key of localChecklistKeys) {
      const schemeSlug = key.replace('gk_checklist_', '');
      try {
        const localState = JSON.parse(localStorage.getItem(key) || '{}');
        const docCodes = Object.keys(localState).filter(code => localState[code] === true);
        if (!docCodes.length) continue;

        if (this.isLive && this.client) {
          const { data: scheme } = await this.client
            .from('schemes')
            .select('id')
            .eq('slug', schemeSlug)
            .maybeSingle();

          if (scheme) {
            for (const docCode of docCodes) {
              await this.client
                .from('user_checklists')
                .upsert({
                  user_id: this.currentUser.id,
                  scheme_id: scheme.id,
                  document_code: docCode,
                  is_checked: true,
                  updated_at: new Date().toISOString()
                }, { onConflict: 'user_id,scheme_id,document_code' });
            }
          }
        } else {
          const cloudMockKey = `gk_cloud_checklist_${this.currentUser.id}`;
          const currentCloud = JSON.parse(localStorage.getItem(cloudMockKey) || '{}');
          currentCloud[schemeSlug] = Object.assign(currentCloud[schemeSlug] || {}, localState);
          localStorage.setItem(cloudMockKey, JSON.stringify(currentCloud));
        }
      } catch (err) {
        console.warn('[GramKalyan Auth] Checklist sync error for', schemeSlug, err);
      }
    }
  }

  /**
   * Sync a single checklist toggle immediately when authenticated
   */
  async syncChecklistItemToCloud(schemeSlug, docCode, isChecked) {
    if (!this.currentUser) return;
    if (this.isLive && this.client) {
      try {
        const { data: scheme } = await this.client
          .from('schemes')
          .select('id')
          .eq('slug', schemeSlug)
          .maybeSingle();
        if (scheme) {
          await this.client
            .from('user_checklists')
            .upsert({
              user_id: this.currentUser.id,
              scheme_id: scheme.id,
              document_code: docCode,
              is_checked: Boolean(isChecked),
              updated_at: new Date().toISOString()
            }, { onConflict: 'user_id,scheme_id,document_code' });
        }
      } catch (err) {
        console.warn('[GramKalyan Auth] Item checklist sync error:', err);
      }
    } else {
      const cloudMockKey = `gk_cloud_checklist_${this.currentUser.id}`;
      const currentCloud = JSON.parse(localStorage.getItem(cloudMockKey) || '{}');
      currentCloud[schemeSlug] = currentCloud[schemeSlug] || {};
      currentCloud[schemeSlug][docCode] = Boolean(isChecked);
      localStorage.setItem(cloudMockKey, JSON.stringify(currentCloud));
    }
  }

  /**
   * Saved Schemes (Bookmarks)
   */
  async getSavedSchemes() {
    if (!this.currentUser) return [];

    if (this.isLive && this.client) {
      const { data, error } = await this.client
        .from('saved_schemes')
        .select('scheme_id, schemes(id, slug, title_kn, title_en, benefits_kn, benefits_en)')
        .eq('user_id', this.currentUser.id);
      if (error) throw error;
      return (data || []).map(row => row.schemes).filter(Boolean);
    } else {
      return JSON.parse(localStorage.getItem(`gk_saved_schemes_${this.currentUser.id}`) || '[]');
    }
  }

  async isSchemeSaved(schemeSlug) {
    if (!this.currentUser || !schemeSlug) return false;
    try {
      const saved = await this.getSavedSchemes();
      return saved.some(s => s.slug === schemeSlug);
    } catch {
      return false;
    }
  }

  async saveScheme(scheme) {
    if (!this.currentUser) throw new Error('Please sign in to save schemes to your account.');

    const normalized = {
      slug: scheme.slug,
      title_kn: scheme.title_kn || scheme.title?.kn || scheme.slug,
      title_en: scheme.title_en || scheme.title?.en || scheme.slug,
      benefits_kn: scheme.benefits_kn || scheme.benefits?.description_kn || '',
      benefits_en: scheme.benefits_en || scheme.benefits?.description_en || ''
    };

    if (this.isLive && this.client) {
      const { data: dbScheme, error: lookupErr } = await this.client
        .from('schemes')
        .select('id')
        .eq('slug', normalized.slug)
        .maybeSingle();

      if (lookupErr) throw lookupErr;
      if (!dbScheme) {
        throw new Error('This scheme is not published in the live cloud catalog yet.');
      }

      const { error } = await this.client
        .from('saved_schemes')
        .insert({ user_id: this.currentUser.id, scheme_id: dbScheme.id });
      if (error && error.code !== '23505') throw error;
    } else {
      const key = `gk_saved_schemes_${this.currentUser.id}`;
      const saved = JSON.parse(localStorage.getItem(key) || '[]');
      if (!saved.some(s => s.slug === normalized.slug)) {
        saved.push(normalized);
        localStorage.setItem(key, JSON.stringify(saved));
      }
    }

    window.dispatchEvent(new CustomEvent('gkSavedSchemesChanged', { detail: { slug: normalized.slug, saved: true } }));
    return true;
  }

  async removeSavedScheme(schemeSlug) {
    if (!this.currentUser) return;

    if (this.isLive && this.client) {
      const { data: scheme } = await this.client
        .from('schemes')
        .select('id')
        .eq('slug', schemeSlug)
        .maybeSingle();

      if (scheme) {
        await this.client
          .from('saved_schemes')
          .delete()
          .eq('user_id', this.currentUser.id)
          .eq('scheme_id', scheme.id);
      }
    } else {
      const key = `gk_saved_schemes_${this.currentUser.id}`;
      let saved = JSON.parse(localStorage.getItem(key) || '[]');
      saved = saved.filter(s => s.slug !== schemeSlug);
      localStorage.setItem(key, JSON.stringify(saved));
    }

    window.dispatchEvent(new CustomEvent('gkSavedSchemesChanged', { detail: { slug: schemeSlug, saved: false } }));
  }

  /**
   * In-Site Reminders & Multi-Channel Alerts (TASK-4.4)
   */
  async getReminders() {
    if (!this.currentUser) return [];

    if (this.isLive && this.client) {
      const { data, error } = await this.client
        .from('user_reminders')
        .select('id, scheme_id, reminder_title, reminder_type, target_date, is_sent, is_read, created_at')
        .eq('user_id', this.currentUser.id)
        .order('target_date', { ascending: true });
      if (error) throw error;
      return data || [];
    } else {
      const key = `gk_reminders_${this.currentUser.id}`;
      let list = JSON.parse(localStorage.getItem(key) || 'null');
      if (list === null) {
        // Seed one non-scheme-specific seasonal awareness reminder for demo UX
        list = [
          {
            id: 'demo-rem-welcome',
            scheme_slug: 'sandhya-suraksha',
            reminder_title: 'Jeevan Pramaan / ಪಿಂಚಣಿ ವಾರ್ಷಿಕ ಜೀವಿತ ಪ್ರಮಾಣಪತ್ರ ನೆನಪಿಸುವಿಕೆ',
            reminder_type: 'annual_renewal',
            target_date: new Date().toISOString().split('T')[0],
            is_sent: true,
            is_read: false,
            created_at: new Date().toISOString()
          }
        ];
        localStorage.setItem(key, JSON.stringify(list));
      }
      return list;
    }
  }

  async addReminder({ schemeSlug, title, reminderType = 'deadline', targetDate }) {
    if (!this.currentUser) throw new Error('Sign in required to create reminders.');
    if (!title || !targetDate) throw new Error('Title and target date are required.');

    if (this.isLive && this.client) {
      const { data: scheme } = await this.client
        .from('schemes')
        .select('id')
        .eq('slug', schemeSlug)
        .maybeSingle();
      if (!scheme) throw new Error('Scheme not found in live catalog.');

      const { data, error } = await this.client
        .from('user_reminders')
        .insert({
          user_id: this.currentUser.id,
          scheme_id: scheme.id,
          reminder_title: title,
          reminder_type: reminderType,
          target_date: targetDate
        })
        .select()
        .single();
      if (error) throw error;
      window.dispatchEvent(new CustomEvent('gkRemindersChanged'));
      return data;
    } else {
      const key = `gk_reminders_${this.currentUser.id}`;
      const list = await this.getReminders();
      const item = {
        id: 'demo-rem-' + Date.now(),
        scheme_slug: schemeSlug || '',
        reminder_title: title,
        reminder_type: reminderType,
        target_date: targetDate,
        is_sent: false,
        is_read: false,
        created_at: new Date().toISOString()
      };
      list.push(item);
      localStorage.setItem(key, JSON.stringify(list));
      window.dispatchEvent(new CustomEvent('gkRemindersChanged'));
      return item;
    }
  }

  async markReminderRead(reminderId) {
    if (!this.currentUser || !reminderId) return;

    if (this.isLive && this.client) {
      await this.client
        .from('user_reminders')
        .update({ is_read: true })
        .eq('id', reminderId)
        .eq('user_id', this.currentUser.id);
    } else {
      const key = `gk_reminders_${this.currentUser.id}`;
      const list = await this.getReminders();
      const updated = list.map(r => (r.id === reminderId ? Object.assign({}, r, { is_read: true }) : r));
      localStorage.setItem(key, JSON.stringify(updated));
    }
    window.dispatchEvent(new CustomEvent('gkRemindersChanged'));
  }

  /**
   * Web Push API Subscription with VAPID Key (TASK-4.4)
   */
  urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  async subscribeToWebPush(vapidKeyOverride = '') {
    if (!this.currentUser) throw new Error('Please sign in first.');
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      return { supported: false, reason: 'Web Push is not supported by this browser.' };
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      throw new Error('Notification permission was denied in browser settings.');
    }

    const vapidKey = (vapidKeyOverride || this.vapidPublicKey || '').trim();

    if (this.isLive && this.client && vapidKey) {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(vapidKey)
      });

      const subJson = subscription.toJSON();
      const { error } = await this.client
        .from('push_subscriptions')
        .upsert({
          user_id: this.currentUser.id,
          endpoint: subJson.endpoint,
          p256dh: subJson.keys?.p256dh || '',
          auth_key: subJson.keys?.auth || ''
        }, { onConflict: 'endpoint' });

      if (error) throw error;
      return { supported: true, mode: 'live', endpoint: subJson.endpoint };
    } else {
      // Demo / Local fallback subscription record when VAPID key isn't configured yet
      localStorage.setItem(`gk_push_sub_${this.currentUser.id}`, JSON.stringify({
        endpoint: 'demo://push.local/' + this.currentUser.id,
        subscribed_at: new Date().toISOString()
      }));
      return { supported: true, mode: 'demo', endpoint: 'demo://push.local/' + this.currentUser.id };
    }
  }

  async unsubscribeFromWebPush() {
    if (!this.currentUser) return;
    if (this.isLive && this.client && 'serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          const endpoint = sub.endpoint;
          await sub.unsubscribe();
          await this.client
            .from('push_subscriptions')
            .delete()
            .eq('user_id', this.currentUser.id)
            .eq('endpoint', endpoint);
        }
      } catch (err) {
        console.warn('[GramKalyan Push] Unsubscribe warning:', err);
      }
    }
    localStorage.removeItem(`gk_push_sub_${this.currentUser.id}`);
  }

  /**
   * Notification Preferences (DPDP Act Explicit Opt-in)
   */
  async getPreferences() {
    if (!this.currentUser) return null;

    if (this.isLive && this.client) {
      const { data, error } = await this.client
        .from('user_profiles')
        .select('*')
        .eq('id', this.currentUser.id)
        .single();
      if (error) return null;
      return data;
    } else {
      const key = `gk_prefs_${this.currentUser.id}`;
      return JSON.parse(localStorage.getItem(key) || JSON.stringify({
        preferred_language: 'kn',
        notify_email_deadlines: false,
        notify_email_renewals: false,
        notify_push_deadlines: false,
        notify_push_renewals: false,
        notify_in_site: true
      }));
    }
  }

  async updatePreferences(prefs) {
    if (!this.currentUser) return;

    const nowIso = new Date().toISOString();
    const payload = Object.assign({}, prefs, { updated_at: nowIso });
    if (prefs.notify_email_deadlines || prefs.notify_email_renewals) {
      payload.email_opted_in_at = nowIso;
    }
    if (prefs.notify_push_deadlines || prefs.notify_push_renewals) {
      payload.push_opted_in_at = nowIso;
    }

    if (this.isLive && this.client) {
      const { data: { session } } = await this.client.auth.getSession();
      if (!session) {
        this.currentUser = null;
        window.dispatchEvent(new CustomEvent('gkAuthStateChanged', { detail: { user: null, event: 'SESSION_EXPIRED' } }));
        throw new Error('Your session is not active (confirm your email or sign in again).');
      }
      const { error } = await this.client
        .from('user_profiles')
        .update(payload)
        .eq('id', this.currentUser.id);
      if (error) throw error;
    } else {
      const key = `gk_prefs_${this.currentUser.id}`;
      const current = await this.getPreferences() || {};
      localStorage.setItem(key, JSON.stringify(Object.assign(current, payload)));
    }
  }

  /**
   * One-Click Account Deletion (DPDP Act Compliance)
   */
  async deleteAccount() {
    if (!this.currentUser) return;

    if (this.isLive && this.client) {
      const session = (await this.client.auth.getSession()).data.session;
      const res = await fetch(`${this.supabaseUrl}/functions/v1/delete-user-account`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session?.access_token || ''}`,
          'apikey': this.supabaseAnonKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ confirm: true })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to delete account.');
      }
      await this.client.auth.signOut().catch(() => {});
    } else {
      const id = this.currentUser.id;
      localStorage.removeItem('gk_demo_user');
      localStorage.removeItem(`gk_cloud_checklist_${id}`);
      localStorage.removeItem(`gk_saved_schemes_${id}`);
      localStorage.removeItem(`gk_prefs_${id}`);
      localStorage.removeItem(`gk_reminders_${id}`);
      localStorage.removeItem(`gk_push_sub_${id}`);
    }

    this.currentUser = null;
    window.dispatchEvent(new CustomEvent('gkAuthStateChanged', { detail: { user: null, event: 'ACCOUNT_DELETED' } }));
  }

  /**
   * Protected Feedback Submission Gateway
   */
  async submitFeedback({ reportType, message, schemeId, phone }) {
    if (this.isLive && this.supabaseUrl) {
      const res = await fetch(`${this.supabaseUrl}/functions/v1/submit-feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': this.supabaseAnonKey
        },
        body: JSON.stringify({
          report_type: reportType,
          message: message,
          scheme_id: schemeId || null,
          reporter_phone: phone || null
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit report.');
      }
      return data;
    } else {
      return {
        success: true,
        report_id: 'demo-report-' + Date.now(),
        message_en: 'Feedback submitted (Demo Mode). Thank you!',
        message_kn: 'ವರದಿ ಸಲ್ಲಿಕೆಯಾಗಿದೆ (ಡೆಮೊ ಮೋಡ್). ಧನ್ಯವಾದಗಳು!'
      };
    }
  }
}

window.gkAuth = new GramKalyanAuthManager();
document.addEventListener('DOMContentLoaded', () => {
  window.gkAuth.init();
});
