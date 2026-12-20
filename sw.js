/* Precache everything so the app runs with no network at all. Bump VERSION on any change. */
const VERSION = 'zoey-v11';
const ASSETS = [
  './', './index.html', './style.css', './core.js', './games1.js', './games2.js', './games3.js', './world.js', './deep1.js', './deep2.js', './deep3.js', './app.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './voice/index.json',
];
const fresh = (u) => new Request(u, { cache: 'reload' });
async function fetchRetry(u, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(fresh(u)); if (r.ok) return r; } catch (e) {}
    await new Promise((res) => setTimeout(res, 400 * (i + 1)));
  }
  return null;
}
self.addEventListener('install', (e) => {
  // cache: 'reload' skips the browser's HTTP cache, so an update never re-saves stale files.
  // Core files must all arrive (each retried); a voice clip that still fails is fetched later on first use.
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    for (const u of ASSETS) {
      const r = await fetchRetry(u);
      if (!r) throw new Error('missing ' + u);
      await c.put(u, r);
    }
    const voice = await (await c.match('./voice/index.json')).json();
    let sfx = [];
    try { const r = await fetchRetry('./sfx/index.json'); if (r) { await c.put('./sfx/index.json', r.clone()); sfx = await r.json(); } } catch (err) {}
    const urls = voice.map((k) => './voice/' + k + '.m4a').concat(sfx.map((k) => './sfx/' + k + '.m4a'));
    for (let i = 0; i < urls.length; i += 12) {
      await Promise.all(urls.slice(i, i + 12).map(async (u) => { const r = await fetchRetry(u); if (r) await c.put(u, r); }));
    }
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
