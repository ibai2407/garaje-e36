// Ejecutar con node scripts/sw.mjs después de preparar las dependencias y los iconos.
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

async function filesIn(dir) {
  const paths = [];
  for (const entry of await readdir(new URL(dir + '/', root), { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const path = dir + '/' + entry.name;
    if (entry.isDirectory()) paths.push(...(await filesIn(path)));
    else if (entry.isFile()) paths.push(path);
  }
  return paths;
}

const files = [
  'index.html',
  'styles.css',
  'extras.css',
  'media.css',
  'manifest.webmanifest',
  'js/chat.css',
  ...(await filesIn('js')).filter((path) => path.endsWith('.js')),
  ...(await filesIn('assets')),
  ...(await filesIn('vendor')).filter(
    (path) => path.endsWith('.js') && !path.endsWith('/BufferGeometryUtils.js')
  ),
].sort();

const hash = createHash('sha256').update(await readFile(new URL(import.meta.url)));
for (const path of files) {
  const content = await readFile(new URL(path, root));
  hash.update(JSON.stringify([path, content.length])).update(content);
}
const version = hash.digest('hex').slice(0, 20);

const worker = `// Generado por scripts/sw.mjs. Vuelve a generarlo al modificar la aplicación.
const scope = self.registration.scope;
const prefix = 'garaje-e36::' + scope + '::';
const cacheName = prefix + '${version}';
const files = ${JSON.stringify(files, null, 2)};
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
`;

await writeFile(new URL('service-worker.js', root), worker);
console.log(`Garaje E36 · ${files.length} archivos sin conexión · ${version}`);
