const CACHE_NAME = 'nikhil-raghav-pwa-v3';

const CDN_HOSTS = new Set([
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdnjs.cloudflare.com'
]);

const PRECACHE_URLS = [
  './',
  './index.html',
  './stats.html',
  './services.html',
  './terminal.html',
  './contact.html',
  './it-consulting.html',
  './web-development.html',
  './system-administration.html',
  './network-solutions.html',
  './tech-support.html',
  './manifest.json',
  './css/dark-theme.css',
  './js/pwa.js',
  './images/logo_transparent.png',
  './images/nikhil_raghav.png',
  './images/nikhil_raghav.jpg',
  './images/icon-192.png',
  './images/icon-512.png',
  './images/icon-512-maskable.png',
  './images/apple-touch-icon.png',
  './images/shortcut-terminal.png',
  './images/shortcut-services.png',
  './images/shortcut-contact.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const requestUrl = new URL(event.request.url);
  const isSameOrigin = requestUrl.origin === self.location.origin;
  const isAllowedCdn = CDN_HOSTS.has(requestUrl.hostname);

  if (!isSameOrigin && !isAllowedCdn) return;

  // Network-first for HTML page navigations, with cache fallback for offline support
  if (isSameOrigin && event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(event.request, { ignoreSearch: true })
            .then((cached) => cached || caches.match('./index.html'))
        )
    );
    return;
  }

  // Stale-while-revalidate for static assets and allowed font/icon CDNs
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const networkFetch = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse || Response.error());

      return cachedResponse || networkFetch;
    })
  );
});
