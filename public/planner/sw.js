/* Service worker du Planner : tout est mis en cache à l'installation, pour un
 * usage hors ligne. Incrémenter CACHE_NAME quand une photo, une icône ou une
 * police change. Les caches de Mes Budgets (même origine) ne sont pas touchés. */
const CACHE_NAME = 'planner-foyer-v1';
const PHOTOS = ['m01', 'm02', 'm03', 'm04', 'm05', 'm06', 'm07', 'm08', 'm09', 'm10', 'm11', 'm12', 'mer', 'montagne', 'moto', 'outils'];
const FILES = [
  './',
  'manifest.json',
  'icons/icon.png',
  'icons/apple.png',
  ...['300', '400', '500', '700'].map((w) => `fonts/zen-${w}.woff2`),
  ...PHOTOS.map((p) => `${p}.jpg`),
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('planner-foyer-') && k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  // Page : réseau d'abord (mises à jour), cache en secours (hors ligne).
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put('./', copy)));
          }
          return response;
        })
        .catch(() => caches.open(CACHE_NAME).then((cache) => cache.match('./'))),
    );
    return;
  }

  // Photos, polices, icônes : cache d'abord.
  event.respondWith(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.match(request))
      .then((cached) => cached || fetch(request)),
  );
});
