const cacheName = "fitness-shell-v2.0.0";
const assets = [
  "./",
  "./index.html",
  "./style.css",
  "./model.js",
  "./app.js",
  "./moves.js",
  "./trail.svg",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const c = await caches.open(cacheName);
      await c.addAll(
        assets.map((path) => new Request(path, { cache: "reload" })),
      );
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (
          k === "training-v1" ||
          (k.startsWith("fitness-shell-") && k !== cacheName)
        )
          await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (
    request.method !== "GET" ||
    !request.url.startsWith(self.registration.scope)
  )
    return;
  e.respondWith(
    (async () => {
      const c = await caches.open(cacheName);
      return (
        (await c.match(request.mode === "navigate" ? "./index.html" : request, {
          ignoreSearch: true,
        })) || fetch(request)
      );
    })(),
  );
});
