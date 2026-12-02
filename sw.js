// Offline support. Network first, so a new version reaches phones on the next
// open; the cache is the fallback when there is no connection (or it is slow).
// Bump VERSION when shipping changes so old caches are dropped.
const VERSION = 'easypay-v4';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'split.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];
const NETWORK_TIMEOUT_MS = 3000;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const network = fetch(e.request).then((res) => {
        if (res.ok) cache.put(e.request, res.clone());
        return res;
      });
      network.catch(() => {}); // handled below; avoids an unhandled rejection when the cache answered first
      const cached = () => cache.match(e.request, { ignoreSearch: true });
      // Slow connection: answer from cache after a few seconds, keep updating in the background.
      const timeout = new Promise((resolve) => setTimeout(() => resolve(null), NETWORK_TIMEOUT_MS)).then(cached);
      try {
        return (await Promise.race([network, timeout])) || (await network);
      } catch {
        return (await cached()) || Response.error();
      }
    })
  );
});
