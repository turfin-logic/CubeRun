const CACHE_NAME = 'cuberun-v55';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './style.css',
    './game.js',
    './i18n.js',
    './version.json',
    './terms.html',
    './privacy.html',
    './legal.css',
    './legal-region.js',
    './style.css?v=41',
    './i18n.js?v=42',
    './game.js?v=51',
    './manifest.json',
    './icon-192.png',
    './icon-512.png',
    './assets/ui/vector/ic_system_pause-in-ring_01.svg',
    './assets/ui/vector/ic_system_gear-ring.svg',
    './assets/ui/vector/ic_media_volume-on_01.svg',
    './assets/ui/vector/ic_media_volume-off_01.svg',
    './assets/ui/vector/ic_haptics-on_01.svg',
    './assets/ui/vector/ic_haptics-off_01.svg'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            console.log('SW: Pre-caching offline assets');
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cache => {
                    if (cache !== CACHE_NAME) {
                        console.log('SW: Clearing old cache');
                        return caches.delete(cache);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    
    // External APIs, trackers, and live config should bypass cache
    if (event.request.url.includes('gamedistribution')) {
        event.respondWith(fetch(event.request).catch(() => new Response('Ad SDK unavailable.', {
            status: 503,
            statusText: 'Service Unavailable'
        })));
        return;
    }

    if (event.request.url.includes('google') || event.request.url.includes('events_config.json') || event.request.url.includes('version.json')) {
        event.respondWith(fetch(event.request).catch(() => new Response('{}', { status: 200 }))); // Fail gracefully
        return;
    }

    if (event.request.mode === 'navigate') {
        event.respondWith(
            fetch(event.request).then(networkResponse => {
                if (networkResponse.ok) {
                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(event.request, networkResponse.clone());
                    });
                }
                return networkResponse;
            }).catch(() => caches.match(event.request).then(cachedResponse => {
                if (cachedResponse) return cachedResponse;
                return caches.match('./index.html').then(appShell => {
                    if (appShell) return appShell;
                    return new Response('This asset is unavailable offline.', {
                        status: 503,
                        statusText: 'Service Unavailable'
                    });
                });
            }))
        );
        return;
    }

    event.respondWith(
        caches.match(event.request).then(cachedResponse => {
            // Stale-While-Revalidate Strategy
            const fetchPromise = fetch(event.request).then(networkResponse => {
                if (networkResponse && networkResponse.ok) {
                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(event.request, networkResponse.clone());
                    });
                }
                return networkResponse;
            }).catch(() => {
                console.log('SW: Network failed, relying on cache');
                if (cachedResponse) return cachedResponse;
                if (event.request.mode === 'navigate') {
                    return caches.match('./index.html').then(appShell => {
                        if (appShell) return appShell;
                        return new Response('This asset is unavailable offline.', {
                            status: 503,
                            statusText: 'Service Unavailable'
                        });
                    });
                }
                return new Response('This asset is unavailable offline.', {
                    status: 503,
                    statusText: 'Service Unavailable'
                });
            });
            return cachedResponse || fetchPromise;
        })
    );
});
