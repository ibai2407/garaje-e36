// Generado por scripts/sw.mjs. Vuelve a generarlo al modificar la aplicación.
const scope = self.registration.scope;
const prefix = 'garaje-e36::' + scope + '::';
const cacheName = prefix + '12afb739cbc110068dd2';
const files = [
  "assets/barlow.woff2",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/inter.woff2",
  "extras.css",
  "index.html",
  "js/app.js",
  "js/chat.css",
  "js/chat.js",
  "js/compact.js",
  "js/extras.js",
  "js/fault-guide.js",
  "js/faults-chassis.js",
  "js/faults-cooling.js",
  "js/faults-electric.js",
  "js/faults-engine.js",
  "js/faults.js",
  "js/forms.js",
  "js/icons.js",
  "js/lite.js",
  "js/maintenance.js",
  "js/media.js",
  "js/model.js",
  "js/paint.js",
  "js/parts.js",
  "js/reflections.js",
  "js/storage.js",
  "js/studio.js",
  "js/ui.js",
  "js/viewer.js",
  "js/views.js",
  "manifest.webmanifest",
  "media.css",
  "styles.css",
  "vendor/GLTFExporter.js",
  "vendor/OrbitControls.js",
  "vendor/RoomEnvironment.js",
  "vendor/three.core.min.js",
  "vendor/three.module.min.js"
];
const urls = new Set(files.map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  // Se activa cuando cierran las pestañas de la versión anterior y solo si se descargó todo.
  const requests = Array.from(urls, url => new Request(url, { cache: 'reload', redirect: 'error' }));
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(requests)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.cache === 'no-store' ||
      request.headers.has('Authorization') || request.headers.has('Range')) return;
  const url = request.url === scope ? new URL('index.html', scope).href : request.url;
  if (!urls.has(url)) return;
  event.respondWith((async () => {
    const response = await caches.match(url, { cacheName });
    return response || fetch(request);
  })());
});
