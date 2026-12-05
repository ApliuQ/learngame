const cacheName = 'word-arena-offline-v19';
const scope = new URL(self.registration.scope);
const assets = ['./', './index.html', './style.css', './icon.svg', './manifest.webmanifest',
  './src/app.js', './src/data.js', './src/engine.js', './src/storage.js', './src/audio.js', './src/practice.js',
  './src/games.js', './src/curriculum.js', './src/portraits.js', './src/arena-scene.svg'];
const onDemand = ['./src/legacy-practice.js','./src/subjects.js'].map(asset => new URL(asset,scope).href);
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
  const optional = onDemand.includes(url.href) || ['./src/grades/','./src/learning/'].some(path =>
    url.href.startsWith(new URL(path,scope).href));
  if (!optional && !assets.some(asset => new URL(asset, scope).href === key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(event.request);
      if (optional && response.ok) await cache.put(key,response.clone()).catch(() => {});
      return response;
    } catch {}
    return (await cache.match(key)) || Response.error();
  })());
});
