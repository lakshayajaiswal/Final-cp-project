/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Service Worker (sw.js)
 * Implements Cache-First for App Shell and Stale-While-Revalidate for Scheme Catalog.
 * Guarantees zero-network offline functionality for rural low-connectivity areas.
 */

const CACHE_NAME = 'gramkalyan-shell-v14';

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

/**
 * Clones any redirected Response into a clean non-redirected Response
 * so Chromium/Brave navigation requests (redirect: 'manual') never abort with ERR_FAILED
 * when Cloudflare Pages issues 308 clean-URL redirects.
 */
async function toCleanResponse(response) {
  if (!response || !response.redirected) return response;
  const body = await response.arrayBuffer();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: new Headers(response.headers)
  });
}

// 1. Installation: Pre-cache App Shell safely (stripping redirect flags)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      console.log('[GramKalyan SW] Precaching app shell...');
      await Promise.allSettled(
        APP_SHELL_FILES.map(async (url) => {
          try {
            const res = await fetch(url, { redirect: 'follow', cache: 'no-cache' });
            if (res && res.ok) {
              const clean = await toCleanResponse(res);
              await cache.put(url, clean);
            }
          } catch (err) {
            console.warn('[GramKalyan SW] Precache skipped:', url, err);
          }
        })
      );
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
// - Navigation requests -> Network-First (with follow + cleanResponse) + Cache fallback
// - /data/*.json -> Stale-While-Revalidate
// - Static assets -> Cache-First with Network fallback
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Ignore non-GET requests or external origins
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Navigation requests (prevents ERR_FAILED on Cloudflare Pages 308 .html -> clean URL redirects)
  if (event.request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const netRes = await fetch(event.request.url, { redirect: 'follow' });
        if (netRes && netRes.ok) {
          const clean = await toCleanResponse(netRes);
          await cache.put(url.pathname, clean.clone());
          return clean;
        }
      } catch (_err) {
        // Offline or network unreachable — fall through to cache
      }

      const cached =
        (await cache.match(url.pathname, { ignoreSearch: true })) ||
        (await cache.match(url.pathname + '.html', { ignoreSearch: true })) ||
        (await cache.match('/index.html')) ||
        (await cache.match('/'));

      if (cached) {
        return toCleanResponse(cached);
      }
      return new Response('<h1>Offline</h1><p>Please check your internet connection.</p>', {
        status: 503,
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
    })());
    return;
  }

  // Stale-While-Revalidate for catalog, centers, and helplines data
  if (url.pathname.endsWith('.json') && url.pathname.includes('/data/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cachedResponse = await cache.match(event.request);
        const fetchPromise = fetch(event.request)
          .then(async (networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const clean = await toCleanResponse(networkResponse.clone());
              await cache.put(event.request, clean);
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
    caches.match(event.request).then(async (cachedResponse) => {
      if (cachedResponse) {
        return toCleanResponse(cachedResponse);
      }
      try {
        const networkResponse = await fetch(event.request);
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }
        const clean = await toCleanResponse(networkResponse);
        const cache = await caches.open(CACHE_NAME);
        await cache.put(event.request, clean.clone());
        return clean;
      } catch (_err) {
        return new Response('', { status: 504, statusText: 'Offline' });
      }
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
