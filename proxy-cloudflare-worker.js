/* Proxy mínimo para que la web pueda consultar Centro Sider (hace lo mismo que hace el programa de escritorio en Python).
   NO hace falta subirlo a GitHub Pages: se pega en un Worker gratis de Cloudflare (ver README, sección «Si la búsqueda no anda»).
   Solo deja pasar consultas GET al catálogo de productos; no sirve de proxy para nada más. */
export default {
  async fetch(req, env) {
    const origen = req.headers.get("Origin") || "";
    const permitido = env.ORIGEN_PERMITIDO || "*";            // opcional: https://TUUSUARIO.github.io
    const cors = {"Access-Control-Allow-Origin": permitido === "*" ? "*" : permitido, "Access-Control-Allow-Methods": "GET, OPTIONS", "Vary": "Origin"};
    if (req.method === "OPTIONS") return new Response(null, {headers: cors});
    if (req.method !== "GET") return new Response("Método no permitido", {status: 405, headers: cors});
    if (permitido !== "*" && origen && origen !== permitido) return new Response("Origen no permitido", {status: 403, headers: cors});
    const destino = new URL("https://centrosider.com.ar/wp-json/wc/store/v1/products");
    destino.search = new URL(req.url).search;                 // mismos parámetros que manda la app (search, per_page, include, parent…)
    const r = await fetch(destino, {headers: {"User-Agent": "HerreriaLDA-Presupuestos/1.0 (uso personal)", "Accept": "application/json"}, cf: {cacheTtl: 300, cacheEverything: true}});
    return new Response(r.body, {status: r.status, headers: {...cors, "Content-Type": r.headers.get("Content-Type") || "application/json", "Cache-Control": "public, max-age=300"}});
  }
};
