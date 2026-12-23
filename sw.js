const CACHE = 'horda-eterna-v14';
const FILES = ['./', './index.html', './styles.css', './game.js', './engine.js', './ui.js', './cards.js', './battle-view.js', './scene-controller.js', './sprites.js', './pixel-art.js', './pixel-scene.js', './assets/icon.png', './manifest.webmanifest', './kenney_micro-roguelike/Tilemap/colored_tilemap_packed.png', './assets/fonts/silkscreen-latin.woff2', './assets/fonts/silkscreen-latin-ext.woff2'];

function network(request) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('horda-eterna-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (!self.navigator.onLine) {
    event.respondWith(caches.match(event.request).then(cached => cached || (event.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
    return;
  }
  event.respondWith(network(event.request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(event.request, copy)));
    }
    return response;
  }).catch(async () => {
    const cached = await caches.match(event.request);
    if (cached) return cached;
    if (event.request.mode === 'navigate') return caches.match('./index.html');
    return Response.error();
  }));
});
