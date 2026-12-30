const CACHE_NAME = "hunter-fitness-v2";

const APP_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./app.js",
    "./manifest.json"
];

/* =========================================
   INSTALL
========================================= */

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(APP_FILES))
            .then(() => self.skipWaiting())
    );
});

/* =========================================
   ACTIVATE
========================================= */

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("hunter-fitness-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

/* =========================================
   FETCH
========================================= */

self.addEventListener("fetch", event => {
    const request = event.request;

    if (request.method !== "GET") {
        return;
    }

    const url = new URL(request.url);

    if (url.origin !== self.location.origin) {
        return;
    }

    // App navigation: network first, cached page as fallback.
    if (request.mode === "navigate") {
        event.respondWith(
            fetch(request)
                .then(response => {
                    if (response.ok) {
                        const copy = response.clone();

                        caches.open(CACHE_NAME).then(cache => {
                            cache.put("./index.html", copy);
                        });
                    }

                    return response;
                })
                .catch(async () => {
                    return (
                        await caches.match("./index.html")
                    ) || Response.error();
                })
        );

        return;
    }

    // Other app files: cache first.
    event.respondWith(
        caches.match(request).then(cached => {
            if (cached) {
                return cached;
            }

            return fetch(request).then(response => {
                if (response.ok) {
                    const copy = response.clone();

                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(request, copy);
                    });
                }

                return response;
            });
        })
    );
});