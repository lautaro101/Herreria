/* Service worker: la app funciona sin conexión. Las consultas a la tienda NO se guardan. */
importScripts("version.js");
const V = "herreria-lda-v" + self.APP_VERSION;
const SHELL = ["./", "./version.js", "./extras.js", "./precios.js", "./chapas.js", "./combos.js", "./comparar.js", "./sync.js", "./ayuda.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("herreria-lda-") && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const IMG = "lda-img", MAX_IMG = 300;   // fotos de la tienda: caché propia (no se borra al subir de versión)
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method === "GET" && e.request.destination === "image" && u.origin !== location.origin) {
    e.respondWith(caches.open(IMG).then(async c => {
      const hit = await c.match(e.request);
      const red = fetch(e.request).then(async r => {
        if (r && (r.ok || r.type === "opaque")) { await c.put(e.request, r.clone()); const ks = await c.keys(); for (const k of ks.slice(0, Math.max(0, ks.length - MAX_IMG))) await c.delete(k); }
        return r;
      }).catch(() => hit);
      return hit || red;                     // si ya está guardada se ve al instante, también sin internet
    }));
    return;
  }
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.includes("/api/")) return;   // /api/: precios, siempre directo a internet   // tienda y demás: directo a internet
  e.respondWith(fetch(e.request).then(r => { const k = r.clone(); caches.open(V).then(c => c.put(e.request, k)); return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true})));            // red primero, caché si no hay internet
});
