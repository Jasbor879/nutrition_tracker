
const CACHE_NAME = "hunter-fitness-v2";

const APP_FILES = [
    "./index.html",
    "./style.css",
    "./app.js",
    "./manifest.json"
];

const APP_URL = new URL("./index.html", self.registration.scope);


// INSTALL: Cache the application files

self.addEventListener("install", event => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(CACHE_NAME);

            for (const file of APP_FILES) {
                const url = new URL(file, self.registration.scope);

                const response = await fetch(url);

                if (!response.ok) {
                    throw new Error("Could not cache: " + file);
                }

                await cache.put(url, response);
            }

            await self.skipWaiting();
        })()
    );
});


// ACTIVATE: Remove old application caches

self.addEventListener("activate", event => {
    event.waitUntil(
        (async () => {
            const keys = await caches.keys();

            await Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("hunter-fitness-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            );

            await self.clients.claim();
        })()
    );
});


// FETCH: Serve cached files when offline

self.addEventListener("fetch", event => {
    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    // Only handle this application's own files.
    if (url.origin !== self.location.origin) return;

    // Navigation requests
    if (request.mode === "navigate") {
        event.respondWith(
            (async () => {
                try {
                    const response = await fetch(request);

                    if (response.ok) {
                        const cache = await caches.open(CACHE_NAME);
                        await cache.put(request, response.clone());
                    }

                    return response;

                } catch (error) {
                    const cached =
                        await caches.match(request) ||
                        await caches.match(APP_URL.href);

                    if (cached) return cached;

                    return new Response(
                        "The app is not available offline yet. Connect to the internet once and reopen it.",
                        {
                            headers: {
                                "Content-Type": "text/plain"
                            }
                        }
                    );
                }
            })()
        );

        return;
    }

    // Application assets: cache first
    event.respondWith(
        (async () => {
            const cached = await caches.match(request);

            if (cached) return cached;

            try {
                const response = await fetch(request);

                if (response.ok) {
                    const cache = await caches.open(CACHE_NAME);
                    await cache.put(request, response.clone());
                }

                return response;

            } catch (error) {
                return new Response("Resource unavailable offline.", {
                    status: 503
                });
            }
        })()
    );
});
