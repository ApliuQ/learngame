const cacheName = 'word-arena-offline-v3';
const scope = new URL(self.registration.scope);
const assets = ['./', './index.html', './style.css', './icon.svg', './manifest.webmanifest',
  './src/app.js', './src/data.js', './src/engine.js', './src/storage.js', './src/audio.js', './src/practice.js', './src/subjects.js',
  './src/games.js'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key =>
    key.startsWith('word-arena-offline-') && key !== cacheName).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(scope.href)) return;
  const key = event.request.mode === 'navigate' ? new URL('./', scope).href : url.href;
  if (!assets.some(asset => new URL(asset, scope).href === key)) return;
  event.respondWith(fetch(event.request).catch(async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(key)) || Response.error();
  }));
});
