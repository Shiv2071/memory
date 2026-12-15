const CACHE = 'cute-v14';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './photos/1.jpg', './photos/2.jpg', './photos/3.jpg', './photos/4.jpg', './photos/5.jpg', './photos/6.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

// network first (so updates show up); fall back to cache when offline or if the site is down.
// Only good (200) responses are cached, so an error page never replaces the saved copy.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request, { cache: 'no-store' }).then(res => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      }
      return caches.match(e.request).then(hit => hit || res);
    }).catch(() => caches.match(e.request))
  );
});
