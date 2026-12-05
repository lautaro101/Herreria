/* Proxy mínimo para que la web pueda consultar las tiendas (hace lo mismo que hace el programa de escritorio en Python).
   NO hace falta subirlo a GitHub Pages: se pega en un Worker gratis de Cloudflare (ver README, sección «Si la búsqueda no anda»).
   Solo deja pasar consultas GET al catálogo de productos de las tiendas de la lista; no sirve de proxy para nada más.
   La app agrega ?tienda=ferroscarp para elegir proveedor; sin ese parámetro contesta Centro Sider. */
const TIENDAS = {
  centrosider: "https://centrosider.com.ar/wp-json/wc/store/v1/products",
  ferroscarp: "https://ferroscarp.com.ar/wp-json/wc/store/v1/products",
  prensadora: "https://prensadoraquilmes.com/wp-json/wc/store/v1/products",
  herrajescm: "https://herrajescm.com/wp-json/wc/store/v1/products"
};
export default {
  async fetch(req, env) {
    const origen = req.headers.get("Origin") || "";
    const permitido = env.ORIGEN_PERMITIDO || "*";            // opcional: https://TUUSUARIO.github.io
    const cors = {"Access-Control-Allow-Origin": permitido === "*" ? "*" : permitido, "Access-Control-Allow-Methods": "GET, OPTIONS", "Vary": "Origin"};
    if (req.method === "OPTIONS") return new Response(null, {headers: cors});
    if (req.method !== "GET") return new Response("Método no permitido", {status: 405, headers: cors});
    if (permitido !== "*" && origen && origen !== permitido) return new Response("Origen no permitido", {status: 403, headers: cors});
    const url = new URL(req.url), base = TIENDAS[url.searchParams.get("tienda") || "centrosider"];
    if (!base) return new Response("Tienda desconocida", {status: 404, headers: cors});
    url.searchParams.delete("tienda");
    const destino = new URL(base);
    destino.search = url.search;                              // mismos parámetros que manda la app (search, per_page, include, parent…)
    const r = await fetch(destino, {headers: {"User-Agent": "HerreriaLDA-Presupuestos/1.0 (uso personal)", "Accept": "application/json"}, cf: {cacheTtl: 300, cacheEverything: true}});
    return new Response(r.body, {status: r.status, headers: {...cors, "Content-Type": r.headers.get("Content-Type") || "application/json", "Cache-Control": "public, max-age=300"}});
  }
};
