// Service worker: makes the installed app (editor and viewer) work offline.
// Network first (so updates arrive by themselves), cache as fallback when offline.
// Only static files. Never store Firestore responses or login requests here.
const V = 'omega-cb0d6cd92b';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  'viewer/', 'viewer/index.html', 'viewer/manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('omega-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method === 'GET' && /^https:\/\/www\.gstatic\.com\/firebasejs\/10\.14\.1\/firebase-(app|auth|firestore)\.js$/.test(r.url)) {
    e.respondWith((async () => {
      const c = await caches.open('viewer-sdk-10.14.1');
      const hit = await c.match(r);
      if (hit) return hit;
      const res = await fetch(r);
      if (res.ok) await c.put(r, res.clone());
      return res;
    })());
    return;
  }
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(V);
    try {
      const res = await Promise.race([fetch(r), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 5000))]);
      if (res.ok) c.put(r, res.clone());
      return res;
    } catch (err) {
      const hit = await c.match(r, { ignoreSearch: true });
      if (hit) return hit;
      if (r.mode === 'navigate') {
        const idx = await c.match(new URL(r.url).pathname.includes('/viewer/') ? 'viewer/index.html' : 'index.html');
        if (idx) return idx;
      }
      throw err;
    }
  })());
});
