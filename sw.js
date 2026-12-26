/* Mein Training 3.0: versioned offline cache, network-first for app code and catalog data. */
const CACHE = 'meintraining-v477';
const ASSETS = [
  './', './index.html', './manifest.webmanifest', './bond-voice.js',
  './css/style.css',
  './data/exercises.json', './data/plans.json', './data/translations.json', './data/mind.json',
  './js/loader.js', './js/app.js', './js/features.js',
  './js/tracking-advanced.js', './js/v27.js', './js/v28.js', './js/v282.js',
  './js/v3_tracking.js', './js/v3_workout.js', './js/v3_progression.js',
  './js/v3_ux.js', './js/v3_admin.js',
  './js/v3_mind.js', './js/v3_widget_bridge.js', './js/v3_layout.js',
  './js/v3_backup.js', './js/v3_ich.js', './js/v3_outdoor.js', './js/v3_fitness_test.js', './js/v3_cognitive.js', './js/v3_focus_guard.js', './js/v3_steps.js', './js/v3_tour.js', './js/v3_modern.js', './js/bond-icons.js', './js/web-support.js',
  './assets/icon.png', './assets/apple-touch-icon.png', './assets/favicon-32.png',
  './assets/icon-192.png', './assets/icon-512.png',
  './assets/icon-petrol-32.png', './assets/icon-petrol-192.png',
  './assets/icon-gold-32.png', './assets/icon-gold-192.png',
  './assets/icon-orange-32.png', './assets/icon-orange-192.png',
  './assets/icon-pearl-32.png', './assets/icon-pearl-192.png',
  './assets/icon-slate-32.png', './assets/icon-slate-192.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Do not abort service-worker installation because one optional icon is absent.
    await Promise.all(ASSETS.map(async path => {
      try {
        const response = await fetch(path, { cache: 'reload' });
        if (response.ok) await cache.put(path, response);
      } catch (err) {
        console.warn('Offline asset unavailable:', path, err);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(k => k.startsWith('meintraining-v') && k !== CACHE)
        .map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Externe Remote-JSON-Abfragen (z. B. von der APK zu GitHub Pages) direkt ans Netzwerk durchlassen
  if (
    url.origin !== self.location.origin ||
    !url.pathname.startsWith(new URL(self.registration.scope).pathname)
  ) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('./index.html')));
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request, { cache: 'no-store' });
      if (response.ok) {
        // Speichere die Antwort ohne Query-Parameter (?t=...) zusätzlich unter der Basis-URL im Cache
        await cache.put(request, response.clone());
        if (url.search && url.pathname.endsWith('.json')) {
          await cache.put(url.origin + url.pathname, response.clone());
        }
      }
      return response;
    } catch (err) {
      const cached = (await cache.match(request)) || (await cache.match(url.origin + url.pathname));
      if (cached) return cached;
      return Response.error();
    }
  })());
});
