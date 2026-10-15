/* Sofreh service worker: one job — when a page can't load because the device is offline, show the offline page. */
const CACHE = "sofreh-offline-v1";
const PAGES = ["/en/offline", "/fa/offline"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PAGES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(async () => {
      const fa = new URL(event.request.url).pathname.startsWith("/fa");
      return (await caches.match(fa ? "/fa/offline" : "/en/offline")) || Response.error();
    }),
  );
});
