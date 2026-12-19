/* Precache everything so the app runs with no network at all. Bump VERSION on any change. */
const VERSION = 'zoey-v6';
const ASSETS = [
  './', './index.html', './style.css', './core.js', './games1.js', './games2.js', './games3.js', './app.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './voice/index.json',
];
self.addEventListener('install', (e) => {
  // cache: 'reload' skips the browser's HTTP cache, so an update never re-saves stale files.
  // The voice clips are listed in voice/index.json, so new phrases are cached without editing this file.
  e.waitUntil((async () => {
    const voice = await fetch('./voice/index.json', { cache: 'reload' }).then((r) => r.json());
    const all = ASSETS.concat(voice.map((k) => './voice/' + k + '.m4a'));
    const c = await caches.open(VERSION);
    await c.addAll(all.map((u) => new Request(u, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit ||
      fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
