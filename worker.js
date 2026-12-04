/* Cloudflare Workers (proyecto conectado a GitHub): sirve la página y, en /api/productos, hace de intermediario con las tiendas
   (lo mismo que hace Python en la versión de escritorio). Como la página y el intermediario son del mismo sitio, el navegador no bloquea nada.
     /api/productos             → Centro Sider (como siempre)
     /api/productos/ferroscarp  → Ferroscarp
   Solo se puede pedir a las tiendas de esta lista: la dirección de destino nunca la elige quien hace el pedido. */
const TIENDAS = {
  centrosider: "https://centrosider.com.ar/wp-json/wc/store/v1/products",
  ferroscarp: "https://ferroscarp.com.ar/wp-json/wc/store/v1/products"
};
async function productos(url, tienda) {
  const base = TIENDAS[tienda]; if (!base) return new Response("Tienda desconocida", {status: 404});
  const destino = new URL(base);
  destino.search = url.search;                                  // search, per_page, include, parent, type…
  const r = await fetch(destino, {headers: {"User-Agent": "HerreriaLDA-Presupuestos/1.0 (uso personal)", Accept: "application/json"}, cf: {cacheTtl: 300, cacheEverything: true}});
  return new Response(r.body, {status: r.status, headers: {"Content-Type": r.headers.get("Content-Type") || "application/json", "Cache-Control": "public, max-age=300"}});
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = /^\/api\/productos(?:\/([a-z0-9-]+))?\/?$/.exec(url.pathname);
    if (m) return req.method === "GET" ? productos(url, m[1] || "centrosider") : new Response("Método no permitido", {status: 405});
    return env.ASSETS.fetch(req);                               // todo lo demás: los archivos de la página
  }
};
