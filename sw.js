// Service worker: primero la red y, si falla, la copia guardada. Permite jugar sin conexión.
const CACHE = 'monstertren-v1';
// La lista completa la escribe tools/build.mjs al publicar (todos los archivos menos las voces, que
// se guardan según se van oyendo).
const FILES = ['./', 'index.html'];
const VOICES = 'monstertren-voces-2'; // se conserva entre versiones; sube si se vuelve a grabar una frase

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== VOICES).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Las voces no cambian: primero la copia guardada.
  if (new URL(event.request.url).pathname.includes('/voices/')) {
    event.respondWith(caches.open(VOICES).then((cache) => cache.match(event.request).then((hit) => hit || fetch(event.request).then((response) => {
      if (response.ok) cache.put(event.request, response.clone());
      return response;
    }))));
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('index.html'))),
  );
});
