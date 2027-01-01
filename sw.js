// Clearway UK - Service Worker
// Cache-first for the app shell, sign images and question data.

const CACHE_NAME = 'clearway-v24';
const BASE = '/uk-theory-test/';

const APP_SHELL = [
  BASE,
  BASE + 'index.html',
  BASE + 'pages/categories.html',
  BASE + 'pages/quiz.html',
  BASE + 'pages/results.html',
  BASE + 'pages/hazard.html',
  BASE + 'pages/dashboard.html',
  BASE + 'pages/highway-code.html',
  BASE + '404.html',
  BASE + 'data/highway-code.js',
  BASE + 'assets/css/style.css',
  BASE + 'assets/fonts/googlesans-normal-latin.woff2',
  BASE + 'assets/fonts/googlesans-italic-latin.woff2',
  BASE + 'assets/js/quiz.js',
  BASE + 'assets/js/storage.js',
  BASE + 'assets/js/analytics.js',
  BASE + 'data/questions.js',
  BASE + 'data/questions.json',
  BASE + 'manifest.json',
  BASE + 'favicon.svg',
  BASE + 'preview.svg',
  BASE + 'assets/icons/icon-192.png',
  BASE + 'assets/icons/icon-512.png'
];

// Sign images, precached so road-sign questions work offline.
const SIGN_ASSETS = [
  'bend-to-left.svg',
  'bend-to-right.svg',
  'crossroads.svg',
  'give-way.svg',
  'level-crossing-with-barrier.svg',
  'level-crossing-without-barrier.svg',
  'motorway-start.svg',
  'national-speed-limit.svg',
  'no-entry.svg',
  'no-left-turn.svg',
  'no-motor-vehicles.svg',
  'no-overtaking.svg',
  'no-right-turn.svg',
  'no-stopping.svg',
  'one-way-traffic.svg',
  'parking.svg',
  'pedestrian-crossing.svg',
  'road-works.svg',
  'roundabout.svg',
  'school-crossing.svg',
  'slippery-road.svg',
  'speed-limit-20.svg',
  'speed-limit-30.svg',
  'speed-limit-40.svg',
  'speed-limit-50.svg',
  'speed-limit-60.svg',
  'speed-limit-70.svg',
  'stop.svg',
  't-junction.svg',
  'traffic-signals.svg',
  'wild-animals.svg',
].map(name => BASE + 'assets/signs/' + name);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Cache local files in small batches so one missing file cannot void the lot.
    for (const batch of [APP_SHELL, SIGN_ASSETS]) {
      await Promise.all(batch.map(async url => {
        try { await cache.add(url); } catch (e) { /* skip a missing asset */ }
      }));
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  if (!event.request.url.startsWith('http')) return;

  // Pages: network first, so a fresh deploy is never hidden behind an old cache.
  // Offline, match the page by path (query strings such as ?mode=mock are read
  // client-side), then fall back to the standalone 404 page with absolute assets.
  if (event.request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request);
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      } catch (err) {
        const url = new URL(event.request.url);
        const pagePath = url.origin + url.pathname;
        return (await caches.match(pagePath))
          || (await caches.match(event.request, { ignoreSearch: true }))
          || (await caches.match(BASE + '404.html'))
          || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    })());
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        if (!response || response.status !== 200) return response;
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        return response;
      }).catch(() => {
        if (event.request.mode === 'navigate') {
          return caches.match(BASE + 'index.html');
        }
        return new Response('Offline', { status: 503 });
      });
    })
  );
});

self.addEventListener('sync', event => {
  if (event.tag === 'sync-progress') event.waitUntil(Promise.resolve());
});
