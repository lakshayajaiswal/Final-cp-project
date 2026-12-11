/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Grounded Bilingual AI Chat Assistant (Phase 5 / FEAT-18)
 *
 * Strictly enforces TC-SEC-08 Privacy Boundary:
 *   - Request body sent to /functions/v1/chat-gemini contains ONLY { message, language }.
 *   - Never reads or attaches eligibility wizard answers, profile state, or checklist data.
 *   - Displays AI & privacy disclosure upfront and works gracefully offline with direct
 *     links to the offline Eligibility Wizard and All Schemes directory.
 */

(function initGramKalyanChatWidget() {
  if (typeof document === 'undefined') return;

  const MAX_MESSAGE_CHARS = 500;

  function getLang() {
    if (window.i18n && typeof window.i18n.getLang === 'function') {
      return window.i18n.getLang() === 'en' ? 'en' : 'kn';
    }
    return 'kn';
  }

  function t(key, fallbackKn, fallbackEn) {
    if (window.i18n && typeof window.i18n.t === 'function') {
      const val = window.i18n.t(key);
      if (val && val !== key) return val;
    }
    return getLang() === 'en' ? fallbackEn : fallbackKn;
  }

  function getSupabaseEndpoints() {
    const cfg = window.GRAMKALYAN_CONFIG || {};
    const url = (cfg.SUPABASE_URL || localStorage.getItem('gk_supabase_url') || '').trim().replace(/\/+$/, '');
    const key = (cfg.SUPABASE_ANON_KEY || localStorage.getItem('gk_supabase_anon_key') || '').trim();
    return { url, key };
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = String(text || '');
    return div.innerHTML;
  }

  class GramKalyanChatWidget {
    constructor() {
      this.isOpen = false;
      this.isBusy = false;
      this.recognition = null;
      this.isListening = false;
      this.buildDOM();
      this.bindEvents();
      this.refreshLocaleStrings();
    }

    buildDOM() {
      if (document.getElementById('gkChatFab')) return;

      this.fab = document.createElement('button');
      this.fab.id = 'gkChatFab';
      this.fab.type = 'button';
      this.fab.className = 'gk-chat-fab';
      this.fab.setAttribute('aria-haspopup', 'dialog');
      this.fab.setAttribute('aria-expanded', 'false');
      this.fab.setAttribute('aria-controls', 'gkChatDrawer');

      this.drawer = document.createElement('section');
      this.drawer.id = 'gkChatDrawer';
      this.drawer.className = 'gk-chat-drawer';
      this.drawer.setAttribute('role', 'dialog');
      this.drawer.setAttribute('aria-modal', 'false');
      this.drawer.setAttribute('aria-labelledby', 'gkChatTitle');
      this.drawer.hidden = true;

      this.drawer.innerHTML = `
        <div class="gk-chat-header">
          <h2 id="gkChatTitle" class="gk-chat-title"></h2>
          <button id="gkChatCloseBtn" type="button" class="gk-chat-close" aria-label="Close">✕</button>
        </div>
        <div id="gkChatDisclosure" class="gk-chat-disclosure" role="note"></div>
        <div id="gkChatChips" class="gk-chat-chips"></div>
        <div id="gkChatMessages" class="gk-chat-messages" aria-live="polite"></div>
        <form id="gkChatForm" class="gk-chat-input-row" novalidate>
          <button id="gkChatMicBtn" type="button" class="gk-chat-mic-btn" title="Voice Input" aria-label="Voice Input">🎤</button>
          <input id="gkChatInput" type="text" class="gk-chat-input" maxlength="${MAX_MESSAGE_CHARS}" autocomplete="off" />
          <button id="gkChatSendBtn" type="submit" class="gk-chat-send-btn"></button>
        </form>
      `;

      document.body.appendChild(this.fab);
      document.body.appendChild(this.drawer);

      this.titleEl = this.drawer.querySelector('#gkChatTitle');
      this.closeBtn = this.drawer.querySelector('#gkChatCloseBtn');
      this.disclosureEl = this.drawer.querySelector('#gkChatDisclosure');
      this.chipsEl = this.drawer.querySelector('#gkChatChips');
      this.messagesEl = this.drawer.querySelector('#gkChatMessages');
      this.formEl = this.drawer.querySelector('#gkChatForm');
      this.micBtn = this.drawer.querySelector('#gkChatMicBtn');
      this.inputEl = this.drawer.querySelector('#gkChatInput');
      this.sendBtn = this.drawer.querySelector('#gkChatSendBtn');

      this.appendMessage(
        t('chat.welcome', 'ನಮಸ್ಕಾರ! ಕರ್ನಾಟಕ ಕಲ್ಯಾಣ ಯೋಜನೆಗಳ ಬಗ್ಗೆ ಕೇಳಿ.', 'Namaskara! Ask any question about verified Karnataka welfare schemes.'),
        'bot'
      );
    }

    refreshLocaleStrings() {
      const lang = getLang();
      this.fab.textContent = t('chat.fab', '🤖 ಸಹಾಯಕ', '🤖 AI Helper');
      this.fab.setAttribute('aria-label', t('chat.title', 'ಗ್ರಾಮ ಕಲ್ಯಾಣ ಸಹಾಯಕ', 'GramKalyan AI Assistant'));
      this.titleEl.textContent = t('chat.title', 'ಗ್ರಾಮ ಕಲ್ಯಾಣ ಸಹಾಯಕ', 'GramKalyan AI Assistant');
      this.closeBtn.setAttribute('aria-label', t('chat.close', 'ಮುಚ್ಚಿ', 'Close'));
      this.disclosureEl.textContent = t(
        'chat.disclosure',
        'ಗಮನಿಸಿ: ಇದು ಪರಿಶೀಲಿಸಿದ ಯೋಜನೆಗಳ ಆಧಾರದ ಮೇಲೆ ಮಾತ್ರ ಉತ್ತರಿಸುವ ಸ್ವಯಂಚಾಲಿತ ಸಹಾಯಕ. ಆಧಾರ್, ಬ್ಯಾಂಕ್ ಅಥವಾ ರಹಸ್ಯ ಸಂಖ್ಯೆಗಳನ್ನು ಟೈಪ್ ಮಾಡಬೇಡಿ.',
        'AI Notice: Answers are grounded strictly in verified GramKalyan schemes. Do NOT enter Aadhaar, bank, or phone numbers.'
      );
      this.inputEl.placeholder = t('chat.placeholder', 'ಯೋಜನೆ ಬಗ್ಗೆ ಪ್ರಶ್ನೆ ಕೇಳಿ...', 'Ask about a welfare scheme...');
      this.sendBtn.textContent = t('chat.send', 'ಕಳುಹಿಸಿ', 'Send');
      this.micBtn.setAttribute('aria-label', t('chat.mic', 'ಧ್ವನಿ', 'Voice Input'));

      const samplePrompts = lang === 'en'
        ? [
            'Who can get Gruha Lakshmi?',
            'Sandhya Suraksha age & documents',
            'PM-KISAN installment details'
          ]
        : [
            'ಗೃಹ ಲಕ್ಷ್ಮಿ ಯೋಜನೆಗೆ ಯಾರು ಅರ್ಹರು?',
            'ಸಂಧ್ಯಾ ಸುರಕ್ಷಾ ವಯಸ್ಸು ಮತ್ತು ದಾಖಲೆಗಳು',
            'ಪಿಎಂ ಕಿಸಾನ್ ಸಹಾಯಧನ ವಿವರ'
          ];

      this.chipsEl.innerHTML = '';
      samplePrompts.forEach((prompt) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'gk-chat-chip';
        chip.textContent = prompt;
        chip.addEventListener('click', () => {
          this.inputEl.value = prompt;
          this.sendMessage(prompt);
        });
        this.chipsEl.appendChild(chip);
      });
    }

    bindEvents() {
      this.fab.addEventListener('click', () => this.toggle());
      this.closeBtn.addEventListener('click', () => this.close());
      this.formEl.addEventListener('submit', (e) => {
        e.preventDefault();
        this.sendMessage(this.inputEl.value);
      });
      this.micBtn.addEventListener('click', () => this.toggleVoiceInput());

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.isOpen) {
          this.close();
        }
      });

      window.addEventListener('languageChanged', () => {
        this.refreshLocaleStrings();
      });
    }

    toggle() {
      if (this.isOpen) {
        this.close();
      } else {
        this.open();
      }
    }

    open() {
      this.isOpen = true;
      this.drawer.hidden = false;
      this.fab.setAttribute('aria-expanded', 'true');
      setTimeout(() => this.inputEl.focus(), 20);
    }

    close() {
      this.isOpen = false;
      this.drawer.hidden = true;
      this.fab.setAttribute('aria-expanded', 'false');
      this.fab.focus();
    }

    appendMessage(text, role, citations = [], extraLinks = null) {
      const bubble = document.createElement('div');
      bubble.className = `gk-chat-bubble ${role === 'user' ? 'gk-chat-bubble-user' : 'gk-chat-bubble-bot'}`;
      bubble.innerHTML = `<p style="margin:0;">${escapeHtml(text)}</p>`;

      if (Array.isArray(citations) && citations.length > 0) {
        const citWrap = document.createElement('div');
        citWrap.className = 'gk-chat-citations';
        const label = getLang() === 'en' ? 'Verified sources:' : 'ಪರಿಶೀಲಿಸಿದ ಮೂಲಗಳು:';
        const head = document.createElement('strong');
        head.textContent = label;
        citWrap.appendChild(head);

        citations.forEach((cit) => {
          const item = document.createElement('div');
          const safeSlug = encodeURIComponent(cit.slug || '');
          const link = document.createElement('a');
          link.className = 'gk-chat-citation-link';
          link.href = `/scheme-detail.html?slug=${safeSlug}`;
          link.textContent = cit.title || cit.slug || 'Scheme';
          item.appendChild(link);

          const metaParts = [];
          if (cit.gazette_no) metaParts.push(cit.gazette_no);
          if (cit.verification_date) metaParts.push(cit.verification_date);
          if (metaParts.length > 0) {
            const span = document.createElement('span');
            span.textContent = ` (${metaParts.join(' • ')})`;
            item.appendChild(span);
          }
          citWrap.appendChild(item);
        });
        bubble.appendChild(citWrap);
      }

      if (extraLinks) {
        bubble.appendChild(extraLinks);
      }

      this.messagesEl.appendChild(bubble);
      this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
      return bubble;
    }

    buildOfflineFallbackLinks() {
      const wrap = document.createElement('div');
      wrap.className = 'gk-chat-citations';
      const wiz = document.createElement('a');
      wiz.className = 'gk-chat-citation-link';
      wiz.href = '/eligibility.html';
      wiz.textContent = getLang() === 'en' ? '→ Open Offline Eligibility Wizard' : '→ ಆಫ್‌ಲೈನ್ ಅರ್ಹತಾ ಪರಿಶೀಲಕ ತೆರೆಯಿರಿ';
      const dir = document.createElement('a');
      dir.className = 'gk-chat-citation-link';
      dir.href = '/schemes.html';
      dir.textContent = getLang() === 'en' ? '→ Browse All Verified Schemes' : '→ ಎಲ್ಲಾ ಪರಿಶೀಲಿಸಿದ ಯೋಜನೆಗಳನ್ನು ನೋಡಿ';
      wrap.appendChild(wiz);
      wrap.appendChild(dir);
      return wrap;
    }

    toggleVoiceInput() {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRec) {
        this.appendMessage(
          getLang() === 'en'
            ? 'Voice input is not supported in this browser. Please type your question below.'
            : 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
          'bot'
        );
        return;
      }

      if (this.isListening && this.recognition) {
        this.recognition.stop();
        return;
      }

      const rec = new SpeechRec();
      this.recognition = rec;
      rec.lang = getLang() === 'en' ? 'en-IN' : 'kn-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        this.isListening = true;
        this.micBtn.classList.add('is-listening');
      };

      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          this.inputEl.value = transcript.slice(0, MAX_MESSAGE_CHARS);
          this.inputEl.focus();
        }
      };

      rec.onerror = () => {
        this.isListening = false;
        this.micBtn.classList.remove('is-listening');
      };

      rec.onend = () => {
        this.isListening = false;
        this.micBtn.classList.remove('is-listening');
      };

      try {
        rec.start();
      } catch (_err) {
        this.isListening = false;
        this.micBtn.classList.remove('is-listening');
      }
    }

    async sendMessage(rawText) {
      const message = String(rawText || '').trim().slice(0, MAX_MESSAGE_CHARS);
      if (!message || this.isBusy) return;

      this.inputEl.value = '';
      this.appendMessage(message, 'user');

      const lang = getLang();

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        this.appendMessage(
          t('chat.offline', 'ನೀವು ಪ್ರಸ್ತುತ ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ. ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಅರ್ಹತಾ ಪರಿಶೀಲಕ ಬಳಸಿ.', 'You are currently offline. Use the offline Eligibility Wizard or All Schemes directory.'),
          'bot',
          [],
          this.buildOfflineFallbackLinks()
        );
        return;
      }

      const { url, key } = getSupabaseEndpoints();
      if (!url || !key) {
        this.appendMessage(
          lang === 'en'
            ? 'AI service is not configured yet. Browse verified schemes directly below:'
            : 'ಸಹಾಯಕ ಸೇವೆ ಪ್ರಸ್ತುತ ಸಂಪರ್ಕಗೊಂಡಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗಿನ ಲಿಂಕ್‌ಗಳಿಂದ ಯೋಜನೆಗಳನ್ನು ನೋಡಿ:',
          'bot',
          [],
          this.buildOfflineFallbackLinks()
        );
        return;
      }

      this.isBusy = true;
      this.sendBtn.disabled = true;
      const loadingBubble = this.appendMessage(
        t('chat.thinking', 'ಉತ್ತರವನ್ನು ಹುಡುಕಲಾಗುತ್ತಿದೆ...', 'Checking verified schemes...'),
        'bot'
      );

      try {
        // STRICT TC-SEC-08 Privacy Boundary: Send ONLY { message, language }.
        const payload = {
          message,
          language: lang
        };

        const response = await fetch(`${url}/functions/v1/chat-gemini`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': key
          },
          body: JSON.stringify(payload)
        });

        const data = await response.json().catch(() => ({}));
        loadingBubble.remove();

        if (!response.ok) {
          const fallbackMsg = data.error || (
            response.status === 429
              ? (lang === 'en'
                  ? 'Too many questions sent quickly. Please wait a minute and try again.'
                  : 'ಸ್ವಲ್ಪ ಸಮಯದಲ್ಲಿ ಹೆಚ್ಚಿನ ಪ್ರಶ್ನೆಗಳನ್ನು ಕಳುಹಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು 1 ನಿಮಿಷ ಕಾಯಿರಿ.')
              : (lang === 'en'
                  ? 'Unable to reach AI assistant right now. Please use our verified catalog below.'
                  : 'ಸಹಾಯಕ ಸೇವೆ ಈಗ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗಿನ ಪರಿಶೀಲಿಸಿದ ಪಟ್ಟಿಯನ್ನು ಬಳಸಿ.')
          );
          this.appendMessage(fallbackMsg, 'bot', [], this.buildOfflineFallbackLinks());
          return;
        }

        this.appendMessage(data.reply || '', 'bot', data.citations || []);
      } catch (_err) {
        loadingBubble.remove();
        this.appendMessage(
          t('chat.offline', 'ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ದೋಷ. ದಯವಿಟ್ಟು ಆಫ್‌ಲೈನ್ ಪಟ್ಟಿಯನ್ನು ಬಳಸಿ.', 'Network unavailable. Please use our offline Eligibility Wizard and All Schemes directory.'),
          'bot',
          [],
          this.buildOfflineFallbackLinks()
        );
      } finally {
        this.isBusy = false;
        this.sendBtn.disabled = false;
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.gramKalyanChat = new GramKalyanChatWidget();
  });
})();
