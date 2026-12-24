/* Bump this release name whenever publishing changed files. */
const CACHE = "bouncing-dot-skybound-4.2.0";
const FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./game.js",
  "./adsgram.js",
  "./reward-config.js",
  "./manifest.webmanifest",
  "./assets/icon.svg",
  "./assets/icons.svg",
  "./assets/world.webp",
  "./assets/twilight.webp",
  "./assets/chest.webp",
  "./assets/skybound.mp3",
  "./assets/nunito.woff",
  "./assets/nunito-bold.woff",
];
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("bouncing-dot-") && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin)
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached =
        (await cache.match(req, { ignoreSearch: true })) ||
        (req.mode === "navigate" ? await cache.match("./index.html") : null);
      if (cached) return cached;
      try {
        return await fetch(req);
      } catch (_) {
        return Response.error();
      }
    })(),
  );
});
