const CACHE_NAME = "aura-finance-v1";
const ASSETS_TO_CACHE = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icon.svg"
];

// Install Event: cache core app assets
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("[Service Worker] Pre-caching offline asset shell");
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

// Activate Event: clear old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log("[Service Worker] Removing obsolete cache:", key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event: network-first fallback to cache for document assets, normal proxy for API routes
self.addEventListener("fetch", (event) => {
  const requestUrl = new URL(event.request.url);

  // Bypass service worker check for /api/ backend integrations
  if (requestUrl.pathname.startsWith("/api/")) {
    return;
  }

  // Bypass caching inside development sandbox environments to ensure live changes are instantly loaded
  const isDev = requestUrl.hostname.includes("run.app") || requestUrl.hostname.includes("localhost") || requestUrl.hostname.includes("127.0.0.1");
  if (isDev) {
    return;
  }

  // Handle local application shell requests with stale-while-revalidate strategy
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Fetch fresh content in the background to update cache
        fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, networkResponse));
            }
          })
          .catch(() => { /* mute background error when offline */ });
        return cachedResponse;
      }

      return fetch(event.request).catch(() => {
        // Fallback to cached index.html for navigation actions
        if (event.request.mode === "navigate") {
          return caches.match("/");
        }
      });
    })
  );
});
