// Service worker: makes the installed app (editor and viewer) work offline.
// Network first (so updates arrive by themselves), cache as fallback when offline.
// Only same-origin requests: Firestore data and the Firebase login library are not cached here
// (the viewer keeps its own copy of opened setlists in localStorage).
const V = 'omega-b4df78a9be';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  'viewer/', 'viewer/index.html', 'viewer/manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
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
