/* Sanchaari service worker v10.
   Install: take over at once. Activate: delete every old cache (all earlier
   versions), then claim open pages. HTML is always network-first so a deploy
   shows up on the next load; versioned static assets are cache-first.
   Supabase, Google Fonts and Pexels requests are never touched. */
const CACHE = 'sanchaari-v10';
const STATIC = /^\/(app\/app\.(js|css)|landing\.(js|css)|icon-192\.png|icon-512\.png|maskable-512\.png|apple-touch-icon\.png|favicon\.svg|manifest\.webmanifest)$/;

self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;

  const isHTML = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  if (isHTML) {
    event.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-store' });
        if (res && res.ok && res.type === 'basic') {
          const c = await caches.open(CACHE);
          c.put(req, res.clone());
        }
        return res;
      } catch (e) {
        const hit = await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><body style="font-family:system-ui,sans-serif;padding:24px;color:#14201F;background:#FAF8F3"><h1 style="font-size:22px">You are offline</h1><p>Check your connection and try again.</p></body>',
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  if (STATIC.test(url.pathname)) {
    // Cache-first when the URL carries a version query (?v=...), so a new
    // build with a new query is fetched fresh. Without a query we serve the
    // cached copy but refresh it in the background (stale-while-revalidate),
    // so an unversioned file can never stay stale for more than one load.
    const versioned = url.search.length > 1;
    event.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match(req);
      const refresh = fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') c.put(req, res.clone());
        return res;
      });
      if (hit) {
        if (!versioned) event.waitUntil(refresh.catch(() => {}));
        return hit;
      }
      return refresh;
    })());
  }
});
