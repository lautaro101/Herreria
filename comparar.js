/* Versión 0.11: «Comparar en todos los proveedores».
   Busca el mismo material en cada proveedor (aunque se llame distinto: tubo = caño, chapa = plancha, etc.), arma grupos de
   «el mismo producto» (misma forma y mismas medidas) y muestra los precios lado a lado, del más barato al más caro. */
"use strict";
(function () {
  const sa = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const STOP = new Set(["de", "del", "la", "el", "los", "las", "en", "para", "con", "y", "a", "por", "un", "una", "mm", "m", "mt", "mts", "mtr", "mtrs", "metro", "metros", "pulg", "x", "espesor", "esp", "largo", "cod", "codigo", "tipo", "medida", "medidas"]);
  /* Palabras que son lo mismo para un herrero: todas se reducen a la primera. */
  const SIN = {cano: "tubo", tubular: "tubo", plancha: "chapa", lamina: "chapa", pletina: "planchuela", flat: "planchuela", angular: "angulo",
    varilla: "hierro", barra: "hierro", expandido: "desplegado", sima: "malla", redonda: "redondo", cuadrada: "cuadrado", rectangulo: "rectangular",
    lisa: "liso", acanalada: "acanalado", galvanizada: "galvanizado", negra: "negro", trapezoidal: "trapezoidal"};
  /* Cómo se puede llamar en la búsqueda de cada tienda (WooCommerce busca por las palabras tal cual). */
  const BUSCA = {tubo: ["tubo", "caño"], chapa: ["chapa", "plancha"], planchuela: ["planchuela", "pletina"], hierro: ["hierro", "varilla", "barra"], desplegado: ["desplegado", "expandido"]};
  /* Palabras que definen «qué producto es»; el resto (marca, proceso, etc.) no separa grupos. */
  const FORMA = new Set(["tubo", "chapa", "planchuela", "angulo", "hierro", "malla", "desplegado", "perfil", "redondo", "cuadrado", "rectangular", "liso", "acanalado", "galvanizado", "negro", "trapezoidal"]);

  const stem = w => { if (w.length > 5 && w.endsWith("es")) w = w.slice(0, -2); else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1); return SIN[w] || w; };

  /* Medidas comerciales en pulgadas, pasadas a mm (3/4" = 19,05 mm). Un número cercano se toma como esa medida: 19 = 3/4", 38 = 1 1/2", 51 = 2".
     Cerca = hasta 0,1 mm si es menor a 10 (para no mezclar espesores como 3 y 3,2), 0,45 mm hasta 30 y 0,6 mm de ahí en adelante. */
  const NOMINAL = [3.175, 4.76, 6.35, 7.94, 9.53, 12.7, 15.88, 19.05, 22.23, 25.4, 28.58, 31.75, 34.93, 38.1, 44.45, 50.8, 57.15, 63.5, 76.2, 88.9, 101.6, 114.3, 127, 139.7, 152.4];
  const medida = p => {
    const n = parseFloat(p), tol = n < 10 ? 0.1 : n < 30 ? 0.45 : 0.6;
    const c = NOMINAL.find(x => Math.abs(x - n) <= tol); if (c !== undefined) return String(c);
    return String(n >= 10 && Math.abs(n - Math.round(n)) <= 0.15 ? Math.round(n) : n);
  };
  const aMm = n => " " + +(n * 25.4).toFixed(2) + " ";
  const pulgadasAMm = s => s                                              // 1 1/2 · 3/4 · 2" · 2 pulg → mm
    .replace(/(\d+)\s+(\d+)\/(\d+)\s*(?:"|''|”|pulgadas?|pulg\.?)?/g, (m, a, b, c) => aMm(+a + b / c))
    .replace(/(\d+)\/(\d+)\s*(?:"|''|”|pulgadas?|pulg\.?)?/g, (m, b, c) => aMm(b / c))
    .replace(/(\d+(?:\.\d+)?)\s*(?:"|''|”|pulgadas?|pulg\.?)(?![a-z])/g, (m, n) => aMm(+n));

  /* Descompone un nombre: palabras (ya unificadas), números (medidas, espesor) y largo en metros si lo dice. */
  function analizar(texto) {
    let s = sa(texto).replace(/\[[^\]]*\]/g, " ").replace(/(\d),(\d)/g, "$1.$2"), lg = null;
    s = s.replace(/(\d+(?:\.\d+)?)\s*(?:m|mt|mts|mtr|mtrs|metros?)\b/g, (m, n) => { if (lg === null) lg = parseFloat(n); return " "; });
    s = pulgadasAMm(s).replace(/(\d)\s*x\s*(\d)/g, "$1x$2").replace(/(\d)\s*x\s*(\d)/g, "$1x$2").replace(/(\d(?:\.\d+)?)\s*(?:mm|milimetros?)\b/g, "$1");
    const pal = new Set(), nums = [];
    for (let t of s.split(/[^a-z0-9./]+/)) {
      t = t.replace(/^[./]+|[./]+$/g, ""); if (!t) continue;
      if (/^\d+(\.\d+)?(x\d+(\.\d+)?)*$/.test(t)) for (const p of t.split("x")) nums.push(medida(p));
      else if (/^[a-z]+$/.test(t)) { if (!STOP.has(t)) pal.add(stem(t)); }
      else pal.add(t);
    }
    nums.sort();
    return {pal, nums, lg};
  }
  const cuenta = a => a.reduce((m, x) => (m[x] = (m[x] || 0) + 1, m), {});
  function coincide(a, q, sinNums) {            // ¿el producto «a» tiene todas las palabras y medidas de la búsqueda «q»?
    for (const w of q.pal) if (!a.pal.has(w)) return false;
    if (sinNums) return true;
    const c = cuenta(a.nums); for (const [k, v] of Object.entries(cuenta(q.nums))) if ((c[k] || 0) < v) return false;
    return true;
  }
  const clave = a => [...[...a.pal].filter(w => FORMA.has(w)).sort(), ...a.nums].join("|");

  /* Variantes de lo que escribió, con los otros nombres del mismo material (máx. 4). */
  function consultas(q) {
    let toks = q.trim().split(/\s+/).filter(Boolean); const sinNum = toks.filter(t => !/\d/.test(t)); if (sinNum.length) toks = sinNum;   // se busca por palabras: las medidas se filtran después, porque muchas tiendas las tienen en las variantes
    let out = [toks];
    toks.forEach((tk, i) => {
      const alts = BUSCA[stem(sa(tk))]; if (!alts) return;
      const n = []; for (const o of out) for (const a of alts) { const c = o.slice(); c[i] = a; n.push(c); } out = n;
    });
    return [...new Set([toks.join(" "), ...out.map(o => o.join(" "))])].slice(0, 4);
  }

  const mediana = v => { const s = v.slice().sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  /* Junta las ofertas de todos los proveedores en grupos de «el mismo producto». Por proveedor queda su oferta más barata. */
  function agrupar(ofertas) {
    const mapa = new Map();
    for (const o of ofertas) { if (!mapa.has(o.clave)) mapa.set(o.clave, []); mapa.get(o.clave).push(o); }
    const grupos = [], masBarata = (lista, met) => { const m = new Map(); for (const o of lista) { const x = m.get(o.tienda); if (!x || met(o) < met(x)) m.set(o.tienda, o); } return m; };
    for (const [k, lista] of mapa) {
      const conPM = lista.filter(o => o.pm != null), porMetro = conPM.length === lista.length || new Set(conPM.map(o => o.tienda)).size >= 2;   // si hay largos, se compara por metro
      const met = o => porMetro ? o.pm : o.precio, mejor = masBarata(porMetro ? conPM : lista, met);
      const aparte = porMetro ? [...masBarata(lista.filter(o => !mejor.has(o.tienda)), o => o.precio).values()] : [];   // de otro proveedor, sin largo: no se puede comparar
      const filas = [...mejor.values()].sort((a, b) => met(a) - met(b) || a.nombre.localeCompare(b.nombre)), vals = filas.map(met), min = vals[0], med = mediana(vals);
      filas.forEach(f => { f.metrica = met(f); f.sobre = min ? (met(f) / min - 1) * 100 : 0; f.veredicto = filas.length >= 3 ? (met(f) <= med * 0.92 ? "barato" : met(f) >= med * 1.08 ? "caro" : "normal") : ""; });
      grupos.push({clave: k, titulo: lista.slice().sort((a, b) => a.nombre.length - b.nombre.length)[0].nombre, filas, aparte, porMetro, min, max: vals[vals.length - 1], med});
    }
    return grupos.sort((a, b) => b.filas.length - a.filas.length || a.min - b.min);
  }

  window.COMPARAR = {analizar, coincide, clave, consultas, agrupar, stem};
  if (typeof $ !== "function" || typeof tienda !== "function") return;     // (solo para pruebas fuera del navegador)

  async function buscarEn(t, qs) {
    const lista = await Promise.allSettled(qs.map(q => tienda({search: q, per_page: 100}, t))), ok = lista.filter(r => r.status === "fulfilled");
    if (!ok.length) throw lista[0].reason;
    const vistos = new Map();
    for (const r of ok) for (const p of r.value) if (!vistos.has(p.id)) vistos.set(p.id, prodT(t)(p));
    return [...vistos.values()];
  }
  function oferta(p, a, extra) { return Object.assign(p, {a, clave: clave(a), pm: a.lg && p.precio != null ? p.precio / a.lg : null}, extra || {}); }
  async function deUnaTienda(t, qs, q) {
    const prods = await buscarEn(t, qs), ofertas = [], padres = [];
    for (const p of prods) {
      const a = analizar(p.nombre);
      if (p.variable) { const comun = [...q.pal].filter(w => a.pal.has(w)).length; if (comun || !q.pal.size) padres.push({p, a, comun}); }   // las medidas y la forma a veces están solo en las variantes
      else if (p.precio != null && coincide(a, q)) ofertas.push(oferta(p, a));
    }
    padres.sort((x, y) => y.comun - x.comun || x.a.pal.size - y.a.pal.size);
    await Promise.all(padres.slice(0, 4).map(async ({p}) => {
      let vs = []; try { vs = await variantesDe(p, t); } catch (e) { /* esa medida no se pudo traer: se sigue con el resto */ }
      for (const v of vs) { const a = analizar(p.nombre + " " + v.nombre); if (v.precio != null && coincide(a, q)) ofertas.push(oferta(v, a)); }
    }));
    window.PRECIOS?.registrar(ofertas);
    return ofertas;
  }

  let cmpO = [];
  const money = n => "$ " + fmt(cent(n));
  function pintar(grupos, estado, q) {
    cmpO = []; const LIM = 25;
    const est = estado.map(e => `${ESC(TIENDAS[e.t].nombre)}: ${e.err ? "no respondió" : e.n ? e.n + (e.n === 1 ? " producto" : " productos") : "sin coincidencias"}`).join(" · ");
    const colores = {barato: "#2e9e5b", caro: "#d1493f", normal: "var(--mut)"};
    const html = grupos.slice(0, LIM).map(g => {
      const unidad = g.porMetro ? " por metro" : "";
      const cab = g.filas.length > 1 ? `<small>${g.filas.length} proveedores · de ${money(g.min)} a ${money(g.max)}${unidad}${g.filas.length >= 3 ? " · en el medio: " + money(g.med) : ""}</small>` : "<small>Solo en un proveedor</small>";
      const filas = g.filas.map((f, i) => {
        cmpO.push(f); const ix = cmpO.length - 1;
        const etiqueta = g.filas.length < 2 ? "" : i === 0 ? '<b style="color:#2e9e5b">Más barato</b>' : `<span style="color:var(--mut)">+${Math.round(f.sobre)}%</span>`;
        const ver = f.veredicto ? ` <small style="color:${colores[f.veredicto]};font-weight:600">${f.veredicto === "barato" ? "Barato" : f.veredicto === "caro" ? "Caro" : "Precio normal"}</small>` : "";
        return `<div class="res"><div class="rl">${imgTag(f.imagen, f.nombre)}<div><b>${ESC(TIENDAS[f.tienda].nombre)}</b> ${etiqueta}${ver}<br><small>${/^https?:/.test(f.url || "") ? `<a href="${ESC(f.url)}" target="_blank" rel="noopener">${ESC(f.nombre)}</a>` : ESC(f.nombre)}</small><br><span>${money(f.precio)}</span>${f.pm != null ? ` <small>(${money(f.pm)} por metro)</small>` : ""}</div></div><button class="mini" data-c="${ix}">Agregar</button></div>`;
      }).join("") + (g.aparte.length ? '<small style="display:block;margin-top:4px">Sin el largo informado (no se pueden comparar):</small>' + g.aparte.map(f => { cmpO.push(f); return `<div class="res"><div class="rl">${imgTag(f.imagen, f.nombre)}<div><b>${ESC(TIENDAS[f.tienda].nombre)}</b><br><small>${ESC(f.nombre)}</small><br><span>${money(f.precio)}</span></div></div><button class="mini" data-c="${cmpO.length - 1}">Agregar</button></div>`; }).join("") : "");
      return `<div style="border-top:2px solid var(--line);margin-top:8px;padding-top:6px"><b>${ESC(g.titulo)}</b><br>${cab}${filas}</div>`;
    }).join("");
    $("res").innerHTML = (grupos.length ? "" : `<div class="msg">No encontré «${ESC(q)}» en ningún proveedor. Probá con menos palabras o sin la medida.</div>`) + html
      + (grupos.length > LIM ? `<div class="msg">Hay ${grupos.length - LIM} resultados más: sumá la medida a la búsqueda (por ejemplo 40x40) para afinar.</div>` : "")
      + `<div class="msg" style="margin-top:8px">${est}.${grupos.some(g => g.filas.length > 1) ? " Los productos se comparan por forma y medidas aunque cada proveedor los llame distinto. Si una oferta muestra el precio por metro, se compara por metro; si no, por el precio publicado (puede ser por barra o por unidad), así que mirá el largo antes de decidir." : ""}</div>`;
  }

  async function comparar() {
    const boton = $("bBuscar");
    const texto = $("q").value.trim(); if (!texto) { $("msgQ").className = "msg"; $("msgQ").textContent = "Escribí qué material querés comparar."; return; }
    const q = analizar(texto), qs = consultas(texto), ts = Object.keys(TIENDAS);
    $("msgQ").className = "msg"; $("msgQ").textContent = "Comparando en " + ts.length + " proveedores…"; boton.disabled = true;
    try {
      const rs = await Promise.allSettled(ts.map(t => deUnaTienda(t, qs, q))), todas = [], estado = [];
      rs.forEach((r, i) => { if (r.status === "fulfilled") { todas.push(...r.value); estado.push({t: ts[i], n: r.value.length}); } else estado.push({t: ts[i], n: 0, err: true}); });
      pintar(agrupar(todas), estado, texto); $("msgQ").textContent = estado.every(e => e.err) ? errTienda(rs[0].reason, ts[0]) : "";
      if (estado.every(e => e.err)) $("msgQ").className = "msg err";
    } finally { boton.disabled = false; }
  }
  window.COMPARAR.comparar = comparar;
  $("res").addEventListener("click", e => { const i = e.target.dataset.c; if (i !== undefined && cmpO[i]) agregarProd(cmpO[i]); });
})();
