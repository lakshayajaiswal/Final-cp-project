/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Service Worker (sw.js)
 * Implements Cache-First for App Shell and Stale-While-Revalidate for Scheme Catalog.
 * Guarantees zero-network offline functionality for rural low-connectivity areas.
 */

const CACHE_NAME = 'gramkalyan-shell-v11';

const APP_SHELL_FILES = [
  '/',
  '/index.html',
  '/schemes.html',
  '/scheme-detail.html',
  '/eligibility.html',
  '/facilitator.html',
  '/centers.html',
  '/profile.html',
  '/css/main.css',
  '/css/components.css',
  '/css/accessibility.css',
  '/css/print.css',
  '/js/i18n.js',
  '/js/config.js',
  '/js/app.js',
  '/js/catalog.js',
  '/js/scheme-detail.js',
  '/js/eligibility-engine.js',
  '/js/facilitator.js',
  '/js/chat-assistant.js',
  '/js/checklist-manager.js',
  '/js/voice.js',
  '/js/centers.js',
  '/js/supabase-client.js',
  '/js/notifications.js',
  '/js/profile.js',
  '/data/schemes.json',
  '/data/centers.json',
  '/data/helplines.json',
  '/manifest.json',
  '/assets/icons/icon.svg',
  '/assets/icons/favicon.svg'
];

// 1. Installation: Pre-cache App Shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[GramKalyan SW] Precaching app shell...');
      return cache.addAll(APP_SHELL_FILES);
    }).then(() => self.skipWaiting())
  );
});

// 2. Activation: Clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(
        keyList.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[GramKalyan SW] Deleting stale cache:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 3. Fetch Strategy:
// For /data/*.json -> Stale-While-Revalidate
// For app shell assets -> Cache-First with Network fallback
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Ignore non-GET requests
  if (event.request.method !== 'GET') return;

  // Stale-While-Revalidate for catalog, centers, and helplines data
  if (url.pathname.endsWith('.json') && url.pathname.includes('/data/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cachedResponse = await cache.match(event.request);
        const fetchPromise = fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              cache.put(event.request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);

        return cachedResponse || fetchPromise;
      })
    );
    return;
  }

  // Cache-First for all static app assets
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });
        return networkResponse;
      }).catch(() => {
        // Fallback for HTML navigation requests when completely offline
        if (event.request.headers.get('accept')?.includes('text/html')) {
          return caches.match('/index.html');
        }
      });
    })
  );
});

// 4. Web Push Notification Listener (FEAT-17)
self.addEventListener('push', (event) => {
  let payload = {
    title: 'ಗ್ರಾಮ ಕಲ್ಯಾಣ / GramKalyan',
    body: 'ನಿಮ್ಮ ಯೋಜನೆಗಳ ಕುರಿತು ಹೊಸ ನೆನಪಿಸುವಿಕೆ ಇದೆ.',
    url: '/profile.html'
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = Object.assign(payload, parsed);
    } catch (_) {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/assets/icons/icon.svg',
      badge: '/assets/icons/favicon.svg',
      data: { url: payload.url || '/profile.html' }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/profile.html';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(targetUrl) && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
