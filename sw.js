// Service worker: primero la red y, si falla, la copia guardada. Permite jugar sin conexión.
const CACHE = 'monstertren-v1';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'js/main.js',
  'js/config.js',
  'js/rng.js',
  'js/save.js',
  'js/trains.js',
  'js/snap.js',
  'js/track.js',
  'js/dirt.js',
  'js/draw.js',
  'js/drawTrain.js',
  'js/fx.js',
  'js/animals.js',
  'js/party.js',
  'js/boss.js',
  'js/worlds.js',
  'js/passengers.js',
  'js/minigames.js',
  'js/levels.js',
  'js/missions.js',
  'js/surprises.js',
  'js/drawExtras.js',
  'js/drawGadgets.js',
  'js/powers.js',
  'js/drawBosses.js',
  'js/race.js',
  'js/album.js',
  'js/comic.js',
  'js/counting.js',
  'js/drawNumbers.js',
  'js/gifts.js',
  'js/custom.js',
  'js/scenes/paint.js',
  'js/audio.js',
  'js/input.js',
  'js/scenes/index.js',
  'js/scenes/home.js',
  'js/scenes/garage.js',
  'js/scenes/build.js',
  'js/scenes/run.js',
  'js/scenes/wash.js',
  'js/scenes/fuel.js',
  'js/scenes/catch.js',
  'js/scenes/wheels.js',
  'js/scenes/chest.js',
  'js/scenes/map.js',
  'js/scenes/album.js',
  'js/scenes/numhome.js',
  'js/scenes/numbers.js',
  'js/scenes/reward.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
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
