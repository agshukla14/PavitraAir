// PavitraAir Service Worker — Offline Resilience & Critical Smog Guidance Cache
const CACHE_NAME = 'pavitraair-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon-192.svg',
  '/icon-512.svg',
];

// Offline Emergency Smog Response Payload
const OFFLINE_EMERGENCY_DATA = {
  status: 'offline',
  alert: 'Offline Emergency Smog Advisory',
  guidance: [
    'Remain indoors and seal windows and door gaps with damp towels or masking tape.',
    'Run HEPA purifiers continuously in sealed rooms.',
    'Vulnerable individuals (children, seniors, asthmatics) must avoid all outdoor physical exposure.',
    'Use certified N95 or N99 respirators if transit is mandatory.',
  ],
};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('PWA cache addAll non-fatal warning:', err);
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Let non-GET or browser extension requests pass through
  if (event.request.method !== 'GET') return;
  if (!event.request.url.startsWith(self.location.origin)) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => {
          if (cached) return cached;
          if (event.request.headers.get('accept')?.includes('text/html')) {
            return caches.match('/index.html');
          }
          return new Response(JSON.stringify(OFFLINE_EMERGENCY_DATA), {
            headers: { 'Content-Type': 'application/json' },
          });
        });

      return cached || fetchPromise;
    })
  );
});
