/* Service worker: keeps the app and the dashboard data available offline. */
const SHELL = "fwg-shell-v4";
const DATAC = "fwg-data-v1";
const TILES = "fwg-tiles-v1";
const SHELL_FILES = [
  "./", "index.html", "privacy.html", "app.css", "app.js", "i18n.js", "content.js", "manifest.webmanifest",
  "vendor/leaflet/leaflet.js", "vendor/leaflet/leaflet.css",
  "vendor/leaflet/images/marker-icon.png", "vendor/leaflet/images/marker-icon-2x.png", "vendor/leaflet/images/marker-shadow.png",
  "fonts/noto-serif-latin-400-normal.woff2", "fonts/noto-serif-latin-700-normal.woff2",
  "fonts/noto-serif-latin-ext-400-normal.woff2", "fonts/noto-serif-latin-ext-700-normal.woff2",
  "fonts/noto-serif-ethiopic-ethiopic-400-normal.woff2", "fonts/noto-serif-ethiopic-ethiopic-700-normal.woff2",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"
];
const DATA_FILES = ["data/woredas.json", "data/woreda_stats.json", "data/raster_bounds.json", "data/recommendations.json", "data/current.png"];
const TILE_HOSTS = ["server.arcgisonline.com", "tile.openstreetmap.org"];
const TILE_MAX = 600;

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    // cache: "reload" skips the browser's HTTP cache, so a new version never stores old files
    await (await caches.open(SHELL)).addAll(SHELL_FILES.map((u) => new Request(u, { cache: "reload" })));
    const d = await caches.open(DATAC);
    await Promise.all(DATA_FILES.map((u) => d.add(new Request(u, { cache: "reload" })).catch(() => null)));
    self.skipWaiting();
  })());
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keep = [SHELL, DATAC, TILES];
    for (const k of await caches.keys()) if (!keep.includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});
async function trimTiles() {
  const c = await caches.open(TILES); const keys = await c.keys();
  for (let i = 0; i < keys.length - TILE_MAX; i++) await c.delete(keys[i]);
}
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (TILE_HOSTS.includes(url.hostname)) {            // background map: network first, cached copy offline
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        if (r && (r.ok || r.type === "opaque")) { const c = await caches.open(TILES); c.put(req, r.clone()); trimTiles(); }
        return r;
      } catch (err) { const m = await caches.match(req); return m || Response.error(); }
    })());
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/data/")) {                // dashboard data: cache first, refresh in background
    e.respondWith((async () => {
      const c = await caches.open(DATAC);
      const hit = await c.match(req, { ignoreSearch: true });
      const net = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      const r = await net; return r || Response.error();
    })());
    return;
  }
  e.respondWith((async () => {                          // app shell: cache first, then network
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try { const r = await fetch(req); if (r.ok) (await caches.open(SHELL)).put(req, r.clone()); return r; }
    catch (err) { if (req.mode === "navigate") return caches.match("index.html"); return Response.error(); }
  })());
});
