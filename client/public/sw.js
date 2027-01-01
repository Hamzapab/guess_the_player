// Minimal service worker: enables PWA installability without stale-game risk.
// Network-first for everything; cache only as offline fallback for the shell.
const CACHE = 'pitchguess-v1';
const SHELL = ['/', '/manifest.webmanifest', '/images/icon-192.png', '/images/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Never intercept API, sockets, auth or analytics.
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/socket.io/')
    || url.pathname.startsWith('/stats/') || url.pathname.startsWith('/webhooks/')) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && url.origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request).then((hit) => hit || caches.match('/')))
  );
});
