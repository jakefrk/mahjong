// Works offline, and never mixes files from two versions.
// index.html is fetched fresh each time (or from the saved copy when offline or slow).
// Everything it loads carries ?v=VERSION, so a saved copy is always the right one.
// VERSION is filled in by stamp.sh.
const VERSION = '730ae224';
const CACHE = 'mahjong-' + VERSION;
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', ...['style.css', 'card.js', 'engine.js', 'faces.js', 'app.js'].map(f => `${f}?v=${VERSION}`)];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const saved = () => caches.match(request.url);
  if (request.url.includes('?v=')) {
    e.respondWith(saved().then(r => r || fetch(request)));
    return;
  }
  const live = fetch(request.url, { cache: 'no-cache' });
  const slow = new Promise(r => setTimeout(r, 4000)).then(saved).then(r => r || live);
  e.respondWith(Promise.race([live, slow]).catch(() => saved().then(r => r || Response.error())));
});
