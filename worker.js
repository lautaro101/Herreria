/* Cloudflare Workers (proyecto conectado a GitHub): sirve la página y, en /api/productos, hace de intermediario con Centro Sider
   (lo mismo que hace Python en la versión de escritorio). Como la página y el intermediario son del mismo sitio, el navegador no bloquea nada. */
async function productos(url) {
  const destino = new URL("https://centrosider.com.ar/wp-json/wc/store/v1/products");
  destino.search = url.search;                                  // search, per_page, include, parent, type…
  const r = await fetch(destino, {headers: {"User-Agent": "HerreriaLDA-Presupuestos/1.0 (uso personal)", Accept: "application/json"}, cf: {cacheTtl: 300, cacheEverything: true}});
  return new Response(r.body, {status: r.status, headers: {"Content-Type": r.headers.get("Content-Type") || "application/json", "Cache-Control": "public, max-age=300"}});
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/api/productos") return req.method === "GET" ? productos(url) : new Response("Método no permitido", {status: 405});
    return env.ASSETS.fetch(req);                               // todo lo demás: los archivos de la página
  }
};
