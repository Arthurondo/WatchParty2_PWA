/**
 * service-worker.js — WatchParty PWA
 * Cache-first pour l'interface, réseau pour les données Firebase/vidéos
 */

const CACHE_NAME = 'watchparty-v1.2';
const CACHE_URLS = [
  '/',
  '/index.html',
  '/style.css',
  '/app.js',
  '/tv-channels.js',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  'https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;1,300&display=swap'
];

// ── Install : mise en cache des ressources statiques
self.addEventListener('install', (event) => {
  console.log('[SW] Install v1.2');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CACHE_URLS).catch(err => {
        console.warn('[SW] Certaines ressources non mises en cache :', err);
      });
    })
  );
  self.skipWaiting();
});

// ── Activate : suppression des anciens caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activate');
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// ── Fetch : stratégie par type de ressource
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Ignorer les requêtes Firebase, YouTube, HLS
  const bypass = [
    'firebaseio.com',
    'googleapis.com',
    'youtube.com',
    'youtu.be',
    '.m3u8',
    'm3u',
    'akamaized.net',
    'akamaihd.net'
  ];
  if (bypass.some(b => url.href.includes(b))) {
    return; // Laisser passer sans intercepter
  }

  // Stratégie : Cache-first pour les ressources statiques
  if (event.request.method === 'GET') {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request)
          .then((response) => {
            if (response.ok && url.origin === self.location.origin) {
              const clone = response.clone();
              caches.open(CACHE_NAME).then(c => c.put(event.request, clone));
            }
            return response;
          })
          .catch(() => {
            // Fallback hors-ligne : retourner index.html
            if (event.request.headers.get('accept')?.includes('text/html')) {
              return caches.match('/index.html');
            }
          });
      })
    );
  }
});

// ── Message : forcer la mise à jour
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
