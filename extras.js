/* Extras de la versión 0.2: cortes de barras, «por medidas» y anexo del PDF. Usa num/fmt/P/etc. de index.html. */
"use strict";
(function () {
  const fm = v => String(Math.round(v * 10) / 10).replace(".", ",");               // mm con coma
  const rnd = seed => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;   // azar fijo: mismo pedido, mismo plan

  /* ----- Cortes de barras (todo en décimas de mm, como la app de escritorio) ----- */
  function acomodar(orden, tam, cap) {
    const barras = [], libre = [];
    for (const i of orden) {
      let mejor = -1, resto = null;
      libre.forEach((lib, b) => { const r = lib - tam[i]; if (r >= 0 && (resto === null || r < resto)) { mejor = b; resto = r; } });
      if (mejor < 0) { barras.push([i]); libre.push(cap - tam[i]); } else { barras[mejor].push(i); libre[mejor] -= tam[i]; }
    }
    return [barras, libre];
  }
  const calidad = l => [l.length, -l.reduce((a, x) => a + x * x, 0)];
  const menor = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  function optimizar(piezas, barraMm, corteMm) {          // piezas: [[largo_mm, cantidad]]
    const barra = Math.round(barraMm * 10), corte = Math.max(Math.round(corteMm * 10), 0), largos = [];
    if (!(barra > 0)) throw new Error("El largo de la barra tiene que ser mayor a cero.");
    for (const [mm, n] of piezas) {
      const u = Math.round(mm * 10);
      if (!(u > 0) || !(n > 0)) throw new Error("Cada pieza necesita un largo y una cantidad mayores a cero.");
      if (u > barra) throw new Error("Una pieza de " + fm(mm) + " mm no entra en una barra de " + fm(barraMm) + " mm.");
      for (let k = 0; k < Math.round(n); k++) largos.push(u);
    }
    if (!largos.length) throw new Error("Agregá al menos una pieza.");
    if (largos.length > 3000) throw new Error("Son demasiadas piezas (máximo 3000).");
    const tam = largos.map(p => p + corte), cap = barra + corte, ix = tam.map((_, i) => i);
    let [mejor, lib] = acomodar([...ix].sort((a, b) => tam[b] - tam[a]), tam, cap);
    const r = rnd(2024), intentos = Math.max(20, Math.min(300, Math.floor(30000 / tam.length)));
    for (let k = 0; k < intentos; k++) {
      const w = tam.map(t => t * (1 + r() * 0.25));
      const [b, l] = acomodar([...ix].sort((a, c) => w[c] - w[a]), tam, cap);
      if (menor(calidad(l), calidad(lib))) { mejor = b; lib = l; }
    }
    const minimo = Math.max(Math.ceil(tam.reduce((a, b) => a + b, 0) / cap), tam.filter(t => t * 2 > cap).length);
    const grupos = new Map();
    for (const b of mejor) {
      const ps = b.map(i => largos[i]).sort((a, c) => c - a), usado = ps.reduce((a, x) => a + x, 0) + corte * (ps.length - 1), resto = barra - usado, sobra = resto > 0 ? Math.max(resto - corte, 0) : 0;
      const k = ps.join(",") + "|" + sobra; const g = grupos.get(k) || {cantidad: 0, piezas: ps.map(x => x / 10), sobra: sobra / 10}; g.cantidad++; grupos.set(k, g);
    }
    const patrones = [...grupos.values()].sort((a, b) => b.cantidad - a.cantidad || b.piezas.length - a.piezas.length || b.piezas[0] - a.piezas[0]);
    const piezasMm = largos.reduce((a, x) => a + x, 0) / 10, barrasMm = barra * mejor.length / 10;
    return {barras: mejor.length, minimo, patrones, desperdicio: barrasMm ? (1 - piezasMm / barrasMm) * 100 : 0, barraMm, corteMm};
  }
  function textoPlan(res, material) {
    return [material ? "Material: " + material : "", `Barra de ${fm(res.barraMm)} mm · disco de ${String(res.corteMm).replace(".", ",")} mm`,
      `Barras necesarias: ${res.barras}` + (res.barras === res.minimo ? " (es el mínimo posible)" : ` (mínimo teórico: ${res.minimo})`),
      `Desperdicio: ${res.desperdicio.toFixed(1).replace(".", ",")} %`, "",
      ...res.patrones.map(p => `${p.cantidad} x  ${p.piezas.map(fm).join(" + ")}   (sobra ${fm(p.sobra)} mm)`)].filter((x, i) => x || i > 3).join("\n");
  }

  /* ----- ventanitas ----- */
  function ventana(html) {
    const d = document.createElement("dialog"); d.innerHTML = html + '<div class="row" style="margin-top:10px"><button class="sec" data-x="1">Cerrar</button></div>';
    d.addEventListener("click", e => { if (e.target.dataset.x) d.close(); }); d.addEventListener("close", () => d.remove());
    document.body.appendChild(d); d.showModal(); return d;
  }
  function pedirCortes(i) {
    const l = P.lineas[i], pl = l.cortes || {}, ps = (pl.piezas || []).map(p => fm(p[0] * 1000) + " x " + p[1]).join("\n");
    const d = ventana(`<h2>Cortes de barras · ${ESC(l.nombre)}</h2>
      <div class="row"><div><label>Largo de barra (mm)</label><input id="cB" inputmode="decimal" value="${pl.barra ? fm(pl.barra * 1000) : "6000"}"></div>
      <div><label>Disco (mm)</label><input id="cD" inputmode="decimal" value="${String(pl.corte_mm ?? 3).replace(".", ",")}"></div></div>
      <label style="margin-top:8px">Piezas: un renglón por medida, «largo x cantidad» (mm)</label><textarea id="cP" rows="5" placeholder="1200 x 4&#10;850 x 6">${ps}</textarea>
      <div class="row" style="margin-top:8px"><button id="cGo">Calcular</button></div><pre id="cOut" class="msg" style="white-space:pre-wrap"></pre>
      <div class="row"><button class="sec" id="cUsar" hidden>Usar como cantidad</button><button class="sec" id="cCopiar" hidden>Copiar plan</button></div>`);
    let res = null, piezas = [];
    d.querySelector("#cGo").onclick = () => {
      const out = d.querySelector("#cOut"); out.className = "msg";
      try {
        piezas = d.querySelector("#cP").value.split("\n").map(s => s.trim()).filter(Boolean).map(s => { const m = s.match(/^([\d.,]+)\s*(?:[x×*]\s*(\d+))?$/i); if (!m) throw new Error("No entiendo «" + s + "». Escribilo como 1200 x 4."); return [num(m[1]), m[2] ? +m[2] : 1]; });
        res = optimizar(piezas, num(d.querySelector("#cB").value), num(d.querySelector("#cD").value, false) || 0);
        out.textContent = textoPlan(res, l.nombre); d.querySelector("#cUsar").hidden = d.querySelector("#cCopiar").hidden = false;
      } catch (e) { res = null; out.className = "msg err"; out.textContent = e.message; d.querySelector("#cUsar").hidden = d.querySelector("#cCopiar").hidden = true; }
    };
    d.querySelector("#cUsar").onclick = () => { if (!res) return; l.cantidad = res.barras; l.cortes = {barra: res.barraMm / 1000, corte_mm: res.corteMm, piezas: piezas.map(p => [Math.round(p[0] * 1000) / 1000000, p[1]])}; pintarLineas(); pintarTotales(); persistir(); d.close(); };
    d.querySelector("#cCopiar").onclick = () => { const t = textoPlan(res, l.nombre); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => d.querySelector("#cOut").textContent = t + "\n\n(Copiado)", () => {}); };
  }
  function pedirMedidas(i) {
    const l = P.lineas[i];
    const d = ventana(`<h2>Por medidas · ${ESC(l.nombre)}</h2><div class="msg">Cuántas piezas comprar según cómo las vende la tienda (metros o m²).</div>
      <label>Total que necesitás (m o m²)</label><input id="mT" inputmode="decimal"><label style="margin-top:8px">Lo que rinde cada pieza (m o m²)</label><input id="mR" inputmode="decimal">
      <label style="margin-top:8px">Desperdicio %</label><input id="mD" inputmode="decimal" value="0">
      <div class="row" style="margin-top:8px"><button id="mGo">Calcular</button><button class="sec" id="mUsar" hidden>Usar como cantidad</button></div><div id="mOut" class="msg"></div>`);
    let n = 0;
    d.querySelector("#mGo").onclick = () => {
      const t = num(d.querySelector("#mT").value, false), r = num(d.querySelector("#mR").value, false), w = num(d.querySelector("#mD").value, false) || 0, o = d.querySelector("#mOut");
      if (!(r > 0) || !(t >= 0) || w < 0) { o.className = "msg err"; o.textContent = "Revisá los valores: el rendimiento tiene que ser mayor que cero."; return; }
      n = Math.max(0, Math.ceil(Math.round(t * (1 + w / 100) / r * 1e9) / 1e9)); o.className = "msg"; o.textContent = "Tenés que comprar " + n + " pieza(s)."; d.querySelector("#mUsar").hidden = false;
    };
    d.querySelector("#mUsar").onclick = () => { l.cantidad = n; pintarLineas(); pintarTotales(); persistir(); d.close(); };
  }
  document.addEventListener("click", e => {
    if (e.target.dataset.cortes !== undefined) pedirCortes(+e.target.dataset.cortes);
    if (e.target.dataset.medidas !== undefined) pedirMedidas(+e.target.dataset.medidas);
  });

  /* ----- anexo del PDF: dibujo de cada plan de cortes de barras ----- */
  window.anexoHTML = function () {
    const out = [];
    P.lineas.forEach(l => {
      const pl = l.cortes; if (!pl || !pl.piezas || !pl.piezas.length) return;
      let res; try { res = optimizar(pl.piezas.map(p => [p[0] * 1000, p[1]]), pl.barra * 1000, pl.corte_mm || 0); } catch (e) { return; }
      const W = 900, k = W / (pl.barra * 1000);
      const dib = res.patrones.map(p => { let x = 0; const rects = p.piezas.map(m => { const w = m * k, s = `<rect x="${x}" y="2" width="${w}" height="26" fill="#d9d2c2" stroke="#222"/><text x="${x + w / 2}" y="20" font-size="11" text-anchor="middle">${fm(m)}</text>`; x += w + (pl.corte_mm || 0) * k; return s; }).join("");
        return `<div>${p.cantidad} x (sobra ${fm(p.sobra)} mm)</div><svg viewBox="0 0 ${W} 30" style="width:100%;border:1px solid #888">${rects}</svg>`; }).join("");
      out.push(`<div style="page-break-inside:avoid;margin-top:10px"><b>${ESC(l.nombre)}</b> — ${res.barras} barra(s) de ${fm(pl.barra * 1000)} mm · desperdicio ${res.desperdicio.toFixed(1).replace(".", ",")} %${dib}</div>`);
    });
    return out.length ? `<div style="page-break-before:always"><h2 style="color:#000">Anexo: plan de cortes</h2>${out.join("")}</div>` : "";
  };
})();
