// Always prefer the live version, so updates show up on the next open.
// Fall back to the saved copy when offline or when the network is slow.
const CACHE = 'mahjong';
const FILES = ['./', 'style.css', 'engine.js', 'faces.js', 'tips.js', 'coach.js', 'app.js', 'manifest.webmanifest', 'icon-180.png'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const live = fetch(e.request.url, { cache: 'no-cache' }).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(e.request.url, res.clone());
    return res;
  });
  const saved = () => caches.match(e.request.url, { ignoreSearch: true });
  const slow = new Promise(r => setTimeout(r, 4000)).then(saved).then(r => r || live);
  e.respondWith(Promise.race([live, slow]).catch(() => saved().then(r => r || Response.error())));
  e.waitUntil(live.catch(() => {}));
});
