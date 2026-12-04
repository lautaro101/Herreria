/* Versión 0.3 (0.9: una caché aparte por proveedor): caché de productos (buscar sin internet), historial de precios y gráfico.
   Mismo formato que .presupuestador_precios.json del escritorio: {productos: {id: {nombre, url, parent, h: [[fecha_iso, precio]], visto}}}. */
"use strict";
(function () {
  const K = "lda_precios", MAXP = 5000, MAXH = 400;
  const kDe = t => t === "centrosider" ? K : K + "_" + t;      // Centro Sider conserva su clave de siempre; cada otro proveedor tiene la suya (los ids de una tienda no se mezclan con los de otra)
  const CS = {};
  const cache = t => { t = t || "centrosider"; if (!CS[t]) { let c = leerLS(kDe(t), {productos: {}}); if (!c || typeof c.productos !== "object") c = {productos: {}}; CS[t] = c; } return CS[t]; };
  const sa = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const hoyIso = () => new Date().toLocaleDateString("sv-SE");
  const dmy = i => String(i).split("-").reverse().join("/");

  function guardarCache(t) {
    const C = cache(t), ks = Object.keys(C.productos);
    if (ks.length > MAXP) ks.sort((a, b) => (C.productos[a].visto || "") < (C.productos[b].visto || "") ? -1 : 1).slice(0, ks.length - MAXP).forEach(k => delete C.productos[k]);
    if (!guardarLS(kDe(t), C)) {                 // almacenamiento lleno: se descartan los vistos hace más tiempo
      Object.keys(C.productos).sort((a, b) => (C.productos[a].visto || "") < (C.productos[b].visto || "") ? -1 : 1).slice(0, Math.ceil(ks.length / 2)).forEach(k => delete C.productos[k]);
      guardarLS(kDe(t), C);
    }
  }
  function punto(rec, f, pr) {                   // solo se conservan los cambios de precio
    let h = (rec.h || []).filter(x => x.length === 2 && x[0] !== f); h.push([f, Math.round(pr * 100) / 100]); h.sort((a, b) => a[0] < b[0] ? -1 : 1);
    const comp = []; for (const x of h) if (!comp.length || Math.abs(x[1] - comp[comp.length - 1][1]) > 0.004) comp.push(x);
    rec.h = comp.slice(-MAXH); rec.visto = (rec.visto || "") > f ? rec.visto : f;
  }
  function registrar(items) {                    // items: [{id, parent, nombre, url, precio, variable, tienda}]
    try {
      const f = hoyIso(), tocadas = new Set();
      for (const p of items) {
        if (!p.id || p.precio == null || p.variable) continue;
        const t = p.tienda || "centrosider", C = cache(t);
        const rec = C.productos[p.id] || (C.productos[p.id] = {nombre: "", url: "", parent: 0, h: [], visto: ""});
        if (p.nombre) rec.nombre = p.nombre; if (p.url) rec.url = p.url; if (p.imagen) rec.img = p.imagen; rec.parent = p.parent || 0;
        punto(rec, f, p.precio); tocadas.add(t);
      }
      for (const t of tocadas) guardarCache(t);
    } catch (e) { /* la caché es un extra: nunca frena nada */ }
  }
  const aProd = (k, r, t) => ({id: +k, parent: r.parent || 0, nombre: r.nombre, url: r.url || "", imagen: r.img || "", precio: r.h[r.h.length - 1][1], desde: null, hasta: null, variable: false, fecha: dmy(r.visto), tienda: t});
  function buscar(texto, lim = 30, t) {
    t = t || tiendaAct();
    const ws = sa(texto).split(/\s+/).filter(Boolean); if (!ws.length) return [];
    return Object.entries(cache(t).productos).filter(([, r]) => r.h && r.h.length && ws.every(w => sa(r.nombre).includes(w)))
      .sort((a, b) => (b[1].visto || "") < (a[1].visto || "") ? -1 : 1).slice(0, lim).map(([k, r]) => aProd(k, r, t));
  }
  const variantes = (pid, t) => { t = t || tiendaAct(); return Object.entries(cache(t).productos).filter(([, r]) => r.h && r.h.length && r.parent === pid).map(([k, r]) => aProd(k, r, t)).sort((a, b) => a.nombre < b.nombre ? -1 : 1); };
  window.PRECIOS = {registrar, buscar, variantes, img: (id, t) => (cache(t).productos[id] && cache(t).productos[id].img) || ""};

  /* ----- historial + gráfico escalonado (el precio se mantiene hasta que cambia) ----- */
  function ventana(html) {
    const d = document.createElement("dialog"); d.innerHTML = html + '<div class="row" style="margin-top:10px"><button class="sec" data-x="1">Cerrar</button></div>';
    d.addEventListener("click", e => { if (e.target.dataset.x) d.close(); }); d.addEventListener("close", () => d.remove()); document.body.appendChild(d); d.showModal();
  }
  const dia = i => Date.parse(i + "T00:00:00Z") / 864e5, corta = i => { const [a, m, d] = i.split("-"); return `${d}/${m}/${a.slice(2)}`; };
  function historial(i) {
    const l = P.lineas[i], r = cache(tiendaDe(l)).productos[l.id];
    if (!r || !r.h.length) return ventana(`<h2>Historial · ${ESC(l.nombre)}</h2><div class="msg">Todavía no hay historial de este producto. Se arma solo cada vez que consultás la tienda (buscar, agregar o «Actualizar precios»).</div>`);
    const pts = r.h.map(x => [x[0], x[1]]); if (r.visto > pts[pts.length - 1][0]) pts.push([r.visto, pts[pts.length - 1][1]]);
    const W = 600, H = 250, mi = 78, md = 16, ma = 14, mb = 34, x0 = dia(pts[0][0]), x1 = Math.max(dia(pts[pts.length - 1][0]), x0 + 1);
    let lo = Math.min(...pts.map(p => p[1])), hi = Math.max(...pts.map(p => p[1])); const pad = (hi - lo) * 0.15 || hi * 0.05 || 1; lo = Math.max(lo - pad, 0); hi += pad;
    const X = f => mi + (dia(f) - x0) / (x1 - x0) * (W - mi - md), Y = v => ma + (hi - v) / (hi - lo) * (H - ma - mb);
    let path = ""; pts.forEach((p, k) => { path += (k ? `H${X(p[0]).toFixed(1)}V${Y(p[1]).toFixed(1)}` : `M${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`); });
    const grilla = [0, 1, 2, 3].map(k => { const v = lo + (hi - lo) * k / 3, y = Y(v); return `<line x1="${mi}" x2="${W - md}" y1="${y}" y2="${y}" stroke="currentColor" opacity=".15"/><text x="${mi - 6}" y="${y + 4}" font-size="11" text-anchor="end" fill="currentColor">$ ${fmt(cent(v))}</text>`; }).join("");
    const ptsSvg = r.h.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4" fill="#e07b1a"/>`).join("");
    const filas = r.h.map((p, k) => { const a = k ? r.h[k - 1][1] : null, c = a ? (p[1] - a) / a * 100 : null;
      return `<div class="pr"><span>${dmy(p[0])}</span><span>$ ${fmt(cent(p[1]))}${c !== null ? ` <b style="color:var(--${c > 0 ? "bad" : "ok"})">${c > 0 ? "▲" : "▼"} ${Math.abs(c).toFixed(1).replace(".", ",")} %</b>` : ""}</span></div>`; }).reverse().join("");
    ventana(`<h2>Historial · ${ESC(r.nombre || l.nombre)}</h2><svg viewBox="0 0 ${W} ${H}" style="width:100%;color:var(--ink)">${grilla}<path d="${path}" fill="none" stroke="#e07b1a" stroke-width="2.5"/>${ptsSvg}
      <text x="${mi}" y="${H - 10}" font-size="11" fill="currentColor">${corta(pts[0][0])}</text><text x="${W - md}" y="${H - 10}" font-size="11" text-anchor="end" fill="currentColor">${corta(pts[pts.length - 1][0])}</text></svg>
      <div class="msg">${r.h.length === 1 ? "Por ahora hay un solo precio registrado." : r.h.length + " precios distintos registrados."}</div>${filas}`);
  }
  document.addEventListener("click", e => { if (e.target.dataset.hist !== undefined) historial(+e.target.dataset.hist); });

  /* ----- Ajustes: ver, exportar e importar los precios guardados (sirve para traer los de la PC) ----- */
  const tSel = () => ($("eProv") && $("eProv").value) || tiendaAct();     // el proveedor que está elegido en la ventana ⚙
  const info = () => { const t = tSel(); $("cacheInfo").textContent = Object.keys(cache(t).productos).length + " productos de " + TIENDAS[t].nombre + " recordados para buscar sin internet."; };
  $("bConf").addEventListener("click", info); $("eProv").addEventListener("change", info);
  $("cExp").onclick = () => { const t = tSel(); descargar(t === "centrosider" ? "precios_herreria_lda.json" : "precios_" + t + "_herreria_lda.json", JSON.stringify({productos: cache(t).productos}), "application/json"); };
  $("cImp").onclick = () => $("cFile").click();
  $("cFile").onchange = async () => {
    const f = $("cFile").files[0]; if (!f) return;
    const t = tSel(), C = cache(t);
    try {
      const d = JSON.parse(await f.text()); if (!d.productos || typeof d.productos !== "object") throw new Error("no tiene productos");
      let n = 0;
      for (const [k, r] of Object.entries(d.productos)) {
        if (!r || !Array.isArray(r.h)) continue;
        const rec = C.productos[k] || (C.productos[k] = {nombre: r.nombre || "", url: r.url || "", parent: r.parent || 0, h: [], visto: ""});
        for (const x of r.h) if (Array.isArray(x) && x.length === 2 && isFinite(x[1])) punto(rec, x[0], +x[1]);
        if (r.visto && r.visto > (rec.visto || "")) rec.visto = r.visto; if (!rec.nombre) rec.nombre = r.nombre || ""; n++;
      }
      guardarCache(t); info(); $("cacheInfo").textContent += " Se sumaron " + n + " del archivo.";
    } catch (e) { $("cacheInfo").textContent = "No pude leer ese archivo: " + e.message; }
    $("cFile").value = "";
  };
})();
