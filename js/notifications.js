/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — In-Site Notification Bell (TASK-4.4)
 * Renders an accessible notification bell in `.header-actions` across all pages
 * with unread count badge, Kannada/English alert list, and mark-as-read action.
 */

'use strict';

class NotificationBellWidget {
  constructor() {
    this.reminders = [];
    this.isOpen = false;
  }

  init() {
    const actionsEl = document.querySelector('.header-actions');
    if (!actionsEl || document.getElementById('gkNotifBellWrapper')) return;

    const wrapper = document.createElement('div');
    wrapper.id = 'gkNotifBellWrapper';
    wrapper.className = 'notif-bell-wrapper';

    wrapper.innerHTML = `
      <button
        id="gkNotifBellBtn"
        type="button"
        class="a11y-btn notif-bell-btn"
        aria-label="ಅಧಿಸೂಚನೆಗಳು"
        aria-expanded="false"
        aria-haspopup="true"
        title="ಅಧಿಸೂಚನೆಗಳು">
        🔔<span id="gkNotifBadge" class="notif-badge" style="display:none;">0</span>
      </button>
      <div id="gkNotifPanel" class="notif-panel" role="region" aria-label="ಅಧಿಸೂಚನೆಗಳ ಪಟ್ಟಿ" style="display:none;">
        <div class="notif-panel-header">
          <strong id="gkNotifPanelTitle">ಅಧಿಸೂಚನೆಗಳು</strong>
          <button type="button" id="gkNotifCloseBtn" class="notif-close-btn" aria-label="ಮುಚ್ಚಿ">✕</button>
        </div>
        <div id="gkNotifList" class="notif-panel-list"></div>
        <div class="notif-panel-footer">
          <a href="/profile.html" id="gkNotifSettingsLink">ಸೂಚನೆ ಸೆಟ್ಟಿಂಗ್ಸ್ →</a>
        </div>
      </div>
    `;

    actionsEl.insertBefore(wrapper, actionsEl.firstChild);

    const bellBtn = document.getElementById('gkNotifBellBtn');
    const closeBtn = document.getElementById('gkNotifCloseBtn');
    const panel = document.getElementById('gkNotifPanel');

    bellBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      this.isOpen = !this.isOpen;
      panel.style.display = this.isOpen ? 'block' : 'none';
      bellBtn.setAttribute('aria-expanded', this.isOpen ? 'true' : 'false');
      if (this.isOpen) {
        await this.refresh();
      }
    });

    closeBtn.addEventListener('click', () => this.close());

    document.addEventListener('click', (e) => {
      if (this.isOpen && !wrapper.contains(e.target)) {
        this.close();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        this.close();
      }
    });

    window.addEventListener('gkAuthStateChanged', () => this.refresh());
    window.addEventListener('gkRemindersChanged', () => this.refresh());
    window.addEventListener('languageChanged', () => this.render());

    this.refresh();
  }

  close() {
    this.isOpen = false;
    const panel = document.getElementById('gkNotifPanel');
    const bellBtn = document.getElementById('gkNotifBellBtn');
    if (panel) panel.style.display = 'none';
    if (bellBtn) bellBtn.setAttribute('aria-expanded', 'false');
  }

  async refresh() {
    if (!window.gkAuth || !window.gkAuth.isAuthenticated()) {
      this.reminders = [];
      this.render();
      return;
    }

    try {
      this.reminders = await window.gkAuth.getReminders();
    } catch (err) {
      console.warn('[NotificationBell] Failed to fetch reminders:', err);
      this.reminders = [];
    }
    this.render();
  }

  render() {
    const badge = document.getElementById('gkNotifBadge');
    const listEl = document.getElementById('gkNotifList');
    const titleEl = document.getElementById('gkNotifPanelTitle');
    const settingsLink = document.getElementById('gkNotifSettingsLink');
    const lang = window.i18n ? window.i18n.getLang() : 'kn';

    if (titleEl) {
      titleEl.textContent = lang === 'kn' ? 'ಅಧಿಸೂಚನೆಗಳು ಮತ್ತು ನೆನಪುಗಳು' : 'Reminders & Alerts';
    }
    const bellBtn = document.getElementById('gkNotifBellBtn');
    if (bellBtn) {
      const bellLabel = lang === 'kn' ? 'ಅಧಿಸೂಚನೆಗಳು' : 'Notifications';
      bellBtn.setAttribute('aria-label', bellLabel);
      bellBtn.setAttribute('title', bellLabel);
    }
    const panel = document.getElementById('gkNotifPanel');
    if (panel) {
      panel.setAttribute('aria-label', lang === 'kn' ? 'ಅಧಿಸೂಚನೆಗಳ ಪಟ್ಟಿ' : 'Notifications List');
    }
    const closeBtn = document.getElementById('gkNotifCloseBtn');
    if (closeBtn) {
      closeBtn.setAttribute('aria-label', lang === 'kn' ? 'ಮುಚ್ಚಿ' : 'Close');
    }
    if (settingsLink) {
      settingsLink.textContent = lang === 'kn' ? 'ಖಾತೆ & ಸೂಚನೆ ಸೆಟ್ಟಿಂಗ್ಸ್ →' : 'Profile & Alert Settings →';
    }

    const unreadCount = (this.reminders || []).filter(r => !r.is_read).length;
    if (badge) {
      if (unreadCount > 0) {
        badge.textContent = unreadCount > 9 ? '9+' : String(unreadCount);
        badge.style.display = 'inline-flex';
      } else {
        badge.style.display = 'none';
      }
    }

    if (!listEl) return;

    if (!window.gkAuth || !window.gkAuth.isAuthenticated()) {
      listEl.innerHTML = `
        <p class="notif-empty">
          ${lang === 'kn'
            ? 'ಯೋಜನೆಗಳ ಕೊನೆ ದಿನಾಂಕದ ನೆನಪುಗಳನ್ನು ಪಡೆಯಲು <a href="/profile.html">ನನ್ನ ಖಾತೆ</a>ಯಲ್ಲಿ ಲಾಗಿನ್ ಆಗಿ.'
            : 'Sign in on <a href="/profile.html">My Profile</a> to view your scheme deadline reminders.'}
        </p>
      `;
      return;
    }

    if (!this.reminders.length) {
      listEl.innerHTML = `
        <p class="notif-empty">
          ${lang === 'kn' ? 'ಪ್ರಸ್ತುತ ಯಾವುದೇ ಅಧಿಸೂಚನೆಗಳಿಲ್ಲ.' : 'No reminders yet.'}
        </p>
      `;
      return;
    }

    const escNotif = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    listEl.innerHTML = this.reminders.map(rem => {
      const unreadClass = rem.is_read ? '' : 'is-unread';
      const safeTitle = escNotif(rem.reminder_title);
      const safeId = escNotif(rem.id);
      const safeDate = escNotif(rem.target_date);
      const markLabel = lang === 'kn' ? 'ಓದಿದ್ದೇನೆ' : 'Mark read';
      return `
        <div class="notif-item ${unreadClass}" data-rem-id="${safeId}">
          <div class="notif-item-title">${safeTitle}</div>
          <div class="notif-item-meta">
            <span>📅 ${safeDate}</span>
            ${!rem.is_read ? `<button type="button" class="notif-read-btn" data-mark-read="${safeId}">${markLabel}</button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('.notif-read-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-mark-read');
        if (id && window.gkAuth) {
          await window.gkAuth.markReminderRead(id);
        }
      });
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.gkNotifBell = new NotificationBellWidget();
  window.gkNotifBell.init();
});
