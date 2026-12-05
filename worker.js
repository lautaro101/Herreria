/* Cloudflare Workers (proyecto conectado a GitHub): sirve la página y, en /api/productos, hace de intermediario con las tiendas
   (lo mismo que hace Python en la versión de escritorio). Como la página y el intermediario son del mismo sitio, el navegador no bloquea nada.
     /api/productos             → Centro Sider (como siempre)
     /api/productos/ferroscarp  → Ferroscarp
     /api/productos/prensadora  → Prensadora Quilmes
     /api/productos/herrajescm  → Herrajes CM
   Solo se puede pedir a las tiendas de esta lista: la dirección de destino nunca la elige quien hace el pedido.
   0.10.0: /api/sync guarda y devuelve los presupuestos y combos para sincronizar el celu con la PC (ver README). */
const TIENDAS = {
  centrosider: "https://centrosider.com.ar/wp-json/wc/store/v1/products",
  ferroscarp: "https://ferroscarp.com.ar/wp-json/wc/store/v1/products",
  prensadora: "https://prensadoraquilmes.com/wp-json/wc/store/v1/products",
  herrajescm: "https://herrajescm.com/wp-json/wc/store/v1/products"
};
async function productos(url, tienda) {
  const base = TIENDAS[tienda]; if (!base) return new Response("Tienda desconocida", {status: 404});
  const destino = new URL(base);
  destino.search = url.search;                                  // search, per_page, include, parent, type…
  const r = await fetch(destino, {headers: {"User-Agent": "HerreriaLDA-Presupuestos/1.0 (uso personal)", Accept: "application/json"}, cf: {cacheTtl: 300, cacheEverything: true}});
  return new Response(r.body, {status: r.status, headers: {"Content-Type": r.headers.get("Content-Type") || "application/json", "Cache-Control": "public, max-age=300"}});
}

/* ---------- sincronización ---------- */
const MAX_CUERPO = 3000000, MAX_ITEM = 120000;                  // bytes: lo que entra en un pedido / en un presupuesto
const json = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {"Content-Type": "application/json", "Cache-Control": "no-store"}});
async function mismaClave(a, b) {                               // se comparan los hashes, sin cortar en la primera diferencia
  const enc = new TextEncoder(), [x, y] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(a)), crypto.subtle.digest("SHA-256", enc.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y); let d = 0; for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i]; return d === 0;
}
async function sincronizar(req, env) {
  if (!env.SYNC_CLAVE) return json({error: "sin_clave"}, 503);  // falta crear el secreto SYNC_CLAVE en Cloudflare
  if (!env.SYNC) return json({error: "sin_almacen"}, 503);      // falta el Durable Object (wrangler.jsonc)
  if (!(await mismaClave(req.headers.get("X-Sync-Key") || "", String(env.SYNC_CLAVE)))) return json({error: "clave"}, 401);
  if (req.method !== "GET" && req.method !== "PUT") return json({error: "metodo"}, 405);
  return env.SYNC.get(env.SYNC.idFromName("herreria")).fetch(req);
}

/* Un solo objeto guarda todo. Cada elemento («p:<id>» = presupuesto, «c:<nombre>» = combo) lleva m (la hora en que se cambió),
   d (los datos, o null si se borró) y r (el número de cambio del servidor, para que cada dispositivo pida solo lo nuevo). */
export class Sync {
  constructor(state) { this.s = state.storage; }
  async fetch(req) { return req.method === "GET" ? this.leer(new URL(req.url)) : this.escribir(req); }
  async leer(url) {
    const rev = (await this.s.get("rev")) || 0; let desde = parseInt(url.searchParams.get("desde"), 10) || 0, reinicio = false;
    if (desde > rev) { desde = 0; reinicio = true; }             // el servidor empezó de cero: se manda todo
    const items = {};
    for (const [k, v] of await this.s.list({prefix: "i:"})) if (v.r > desde) items[k.slice(2)] = v;
    return json({rev, num: (await this.s.get("num")) || 0, items, reinicio});
  }
  async escribir(req) {
    const txt = await req.text(); if (txt.length > MAX_CUERPO) return json({error: "grande"}, 413);
    let b; try { b = JSON.parse(txt); } catch (e) { return json({error: "json"}, 400); }
    const entrada = b && b.items && typeof b.items === "object" ? b.items : {}, claves = Object.keys(entrada).filter(k => /^[pc]:.{1,200}$/s.test(k)).slice(0, 2000);
    const actuales = new Map();
    for (let i = 0; i < claves.length; i += 100) for (const [k, v] of await this.s.get(claves.slice(i, i + 100).map(k => "i:" + k))) actuales.set(k.slice(2), v);
    let rev = (await this.s.get("rev")) || 0; const nuevo = rev + 1, grabar = {}, rechazados = [], grandes = [];
    for (const k of claves) {
      const it = entrada[k], act = actuales.get(k);
      if (!it || typeof it.m !== "number" || !isFinite(it.m) || (it.d !== null && typeof it.d !== "object")) continue;
      if (act && act.m > it.m) { rechazados.push(k); continue; }  // en el servidor hay algo más nuevo: gana lo más nuevo
      if (act && act.m === it.m) continue;                        // ya está igual
      if (JSON.stringify(it.d).length > MAX_ITEM) { grandes.push(k); continue; }
      grabar["i:" + k] = {m: it.m, r: nuevo, d: it.d};
    }
    const ks = Object.keys(grabar), cambio = ks.length > 0;
    for (let i = 0; i < ks.length; i += 100) await this.s.put(Object.fromEntries(ks.slice(i, i + 100).map(k => [k, grabar[k]])));
    if (cambio) { rev = nuevo; await this.s.put("rev", rev); }
    const numAct = (await this.s.get("num")) || 0, num = Math.max(numAct, parseInt(b.num, 10) || 0); if (num !== numAct) await this.s.put("num", num);
    return json({rev, num, cambio, rechazados, grandes});
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = /^\/api\/productos(?:\/([a-z0-9-]+))?\/?$/.exec(url.pathname);
    if (m) return req.method === "GET" ? productos(url, m[1] || "centrosider") : new Response("Método no permitido", {status: 405});
    if (url.pathname === "/api/sync") return sincronizar(req, env);
    return env.ASSETS.fetch(req);                               // todo lo demás: los archivos de la página
  }
};
