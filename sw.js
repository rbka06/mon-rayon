// Version du cache
const CACHE = 'mon-rayon-v5';

// Fichiers à conserver hors connexion
const FILES = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './comparaison.js',
    './manifest.json',
    './icon.png',
    './icon512.png'
];

// Installation du nouveau cache
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE)
            .then(cache => cache.addAll(FILES))
            .then(() => self.skipWaiting())
    );
});

// Suppression des anciens caches Mon Rayon
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys
                    .filter(key =>
                        key.startsWith('mon-rayon-') &&
                        key !== CACHE
                    )
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

// Utilisation du réseau en priorité
self.addEventListener('fetch', event => {
    if (
        event.request.method === 'GET' &&
        new URL(event.request.url).origin === self.location.origin
    ) {
        event.respondWith(
            fetch(event.request)
                .catch(() => caches.match(event.request))
        );
    }
});