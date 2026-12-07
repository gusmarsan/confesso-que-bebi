const CACHE_PREFIX = "confesso-que-bebi-pwa-";
const CACHE_NAME = `${CACHE_PREFIX}v0.7.7-fast5`;
const APP_SHELL = [
  "./",
  "./index.html",
  "./acesso.html",
  "./reset.html",
  "./install.html",
  "./manifest.webmanifest",
  "./app-enhancements.js?v=0.7.7-fast5",
  "./app-dashboard-v06.js?v=0.7.7",
  "./history-charts-v075.js?v=0.7.7-fast5",
  "./backup-xlsx-v076.js?v=0.7.7",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const navigation = request.mode === "navigate";
  const networkUpdate = fetch(request, navigation ? {cache: "no-cache"} : undefined)
    .then(async response => {
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    });

  event.waitUntil(networkUpdate.then(() => undefined).catch(() => undefined));

  if (navigation) {
    event.respondWith(networkUpdate.catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(request)) || (await cache.match("./index.html")) || Response.error();
    }));
    return;
  }

  event.respondWith(
    caches.match(request).then(async cached => {
      if (cached) return cached;
      try {
        return await networkUpdate;
      } catch {
        return Response.error();
      }
    })
  );
});
