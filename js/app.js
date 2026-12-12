/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Main Application Script
 * Manages Service Worker, Network Status, Interstitial Modal & Accessibility.
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize Localization
  if (window.i18n) {
    window.i18n.init();
  }

  // 2. Initialize Service Worker for Offline PWA
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          reg.update();
          console.log('[GramKalyan SW] Registered successfully, scope:', reg.scope);
        })
        .catch((err) => {
          console.warn('[GramKalyan SW] Registration failed:', err);
        });
    });
  }

  // 3. Online / Offline Network Monitoring
  const offlineBanner = document.getElementById('offlineBanner');
  function updateOnlineStatus() {
    if (!navigator.onLine) {
      if (offlineBanner) offlineBanner.classList.add('is-active');
    } else {
      if (offlineBanner) offlineBanner.classList.remove('is-active');
    }
  }
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  updateOnlineStatus(); // Initial check

  // 4. Interstitial Security Modal for External Government Portal Links
  initInterstitialModal();

  // 5. Accessibility Controls (High Contrast & Font Sizing)
  initAccessibilityControls();
});

/**
 * Interstitial Modal Security Guard
 * Warns citizens before navigating out to external .gov.in domains
 * Reminding them never to share OTPs or banking passwords.
 */
function initInterstitialModal() {
  const modal = document.getElementById('securityModal');
  const modalProceedBtn = document.getElementById('modalProceedBtn');
  const modalCancelBtn = document.getElementById('modalCancelBtn');
  let pendingExternalUrl = null;

  // Intercept all clicks on links marked as .official-link or [data-external-portal]
  document.addEventListener('click', (e) => {
    const targetLink = e.target.closest('a.official-link, [data-external-portal]');
    if (targetLink) {
      const url = targetLink.getAttribute('href') || targetLink.getAttribute('data-external-portal');
      if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
        e.preventDefault();
        pendingExternalUrl = url;
        if (modal) {
          const hostEl = document.getElementById('modalTargetHost');
          if (hostEl) {
            try {
              hostEl.textContent = new URL(url).hostname;
            } catch (_) {
              hostEl.textContent = url;
            }
          }
          modal.classList.add('is-open');
          modal.setAttribute('aria-hidden', 'false');
          if (modalProceedBtn) modalProceedBtn.focus();
        } else {
          // Fallback if modal DOM is absent
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      }
    }
  });

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        pendingExternalUrl = null;
        closeModal();
      }
    });
  }

  if (modalProceedBtn) {
    modalProceedBtn.addEventListener('click', () => {
      if (pendingExternalUrl) {
        window.open(pendingExternalUrl, '_blank', 'noopener,noreferrer');
        pendingExternalUrl = null;
      }
      closeModal();
    });
  }

  if (modalCancelBtn) {
    modalCancelBtn.addEventListener('click', () => {
      pendingExternalUrl = null;
      closeModal();
    });
  }

  // Close modal on escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('is-open')) {
      closeModal();
    }
  });

  function closeModal() {
    if (modal) {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
    }
  }
}

/**
 * Accessibility Controls
 * High Contrast and Font Resizing with localStorage persistence
 */
function initAccessibilityControls() {
  const contrastBtn = document.getElementById('toggleContrastBtn');
  const fontBtn = document.getElementById('toggleFontBtn');

  // Load saved preferences
  const savedContrast = localStorage.getItem('gk_contrast') === 'high';
  const savedFontScale = localStorage.getItem('gk_font_scale') || 'normal';

  if (savedContrast) {
    document.body.classList.add('theme-high-contrast');
    if (contrastBtn) contrastBtn.setAttribute('aria-pressed', 'true');
  }

  if (savedFontScale === 'large') {
    document.body.classList.add('text-large');
  } else if (savedFontScale === 'xlarge') {
    document.body.classList.add('text-xlarge');
  }

  // Contrast toggle click
  if (contrastBtn) {
    contrastBtn.addEventListener('click', () => {
      const isHigh = document.body.classList.toggle('theme-high-contrast');
      contrastBtn.setAttribute('aria-pressed', isHigh ? 'true' : 'false');
      localStorage.setItem('gk_contrast', isHigh ? 'high' : 'normal');
    });
  }

  // Font resize click cycle: normal -> large -> xlarge -> normal
  if (fontBtn) {
    fontBtn.addEventListener('click', () => {
      if (document.body.classList.contains('text-xlarge')) {
        document.body.classList.remove('text-large', 'text-xlarge');
        localStorage.setItem('gk_font_scale', 'normal');
      } else if (document.body.classList.contains('text-large')) {
        document.body.classList.remove('text-large');
        document.body.classList.add('text-xlarge');
        localStorage.setItem('gk_font_scale', 'xlarge');
      } else {
        document.body.classList.add('text-large');
        localStorage.setItem('gk_font_scale', 'large');
      }
    });
  }
}
