/* Versión 0.4: corte de chapas (2D) con dibujo a escala, en mm. Mismo algoritmo y mismo formato guardado que el escritorio (l.chapas). */
"use strict";
(function () {
  const U = m => Math.round(m * 10), fm = v => String(Math.round(v * 10) / 10).replace(".", ",");
  const lex = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1; return 0; };
  const inter = (a, b) => !(b[0] >= a[0] + a[2] || b[0] + b[2] <= a[0] || b[1] >= a[1] + a[3] || b[1] + b[3] <= a[1]);
  const igual = (a, b) => a.every((v, i) => v === b[i]);

  function medidaDeNombre(nombre) {                     // «1,22 x 2,44 m» o «1000 x 2000 mm» → [largo, ancho] en mm
    const re = /(\d+(?:[.,]\d+)?)\s*(?:mm|m|cm)?\s*[xX×]\s*(\d+(?:[.,]\d+)?)\s*(mm|m|cm)?/g; let m;
    while ((m = re.exec(String(nombre || "")))) {
      let a = parseFloat(m[1].replace(",", ".")), b = parseFloat(m[2].replace(",", ".")); const u = m[3];
      const k = ({mm: 1, cm: 10, m: 1000})[u] || (Math.max(a, b) <= 10 ? 1000 : 1); a *= k; b *= k;
      if (Math.min(a, b) >= (u ? 100 : 300) && Math.max(a, b) <= 20000) return [Math.max(a, b), Math.min(a, b)];
    }
    return null;
  }
  function dividir(libres, u) {
    const nu = [];
    for (const r of libres) {
      if (!inter(r, u)) { nu.push(r); continue; }
      const [x, y, w, h] = r, [ux, uy, uw, uh] = u;
      if (ux > x) nu.push([x, y, ux - x, h]); if (ux + uw < x + w) nu.push([ux + uw, y, x + w - ux - uw, h]);
      if (uy > y) nu.push([x, y, w, uy - y]); if (uy + uh < y + h) nu.push([x, uy + uh, w, y + h - uy - uh]);
    }
    return nu.filter((r, i) => r[2] > 0 && r[3] > 0 && !nu.some((o, j) => j !== i && o[0] <= r[0] && o[1] <= r[1] && o[0] + o[2] >= r[0] + r[2] && o[1] + o[3] >= r[1] + r[3] && (!igual(o, r) || j < i)));
  }
  function mejorLugar(libres, w, h, rotar) {
    let mejor = null;
    for (const [x, y, fw, fh] of libres)
      for (const [pw, ph, g] of (rotar && w !== h ? [[w, h, false], [h, w, true]] : [[w, h, false]]))
        if (pw <= fw && ph <= fh) { const p = [Math.min(fw - pw, fh - ph), Math.max(fw - pw, fh - ph)]; if (!mejor || lex(p, mejor[0]) < 0) mejor = [p, x, y, pw, ph, g]; }
    return mejor;
  }
  function acomodar(W, H, items, rotar) {
    const chapas = [];
    for (const [tipo, w, h] of items) {
      let c = null, m = null;
      for (const ch of chapas) { m = mejorLugar(ch.libres, w, h, rotar); if (m) { c = ch; break; } }
      if (!c) { c = {libres: [[0, 0, W, H]], piezas: []}; m = mejorLugar(c.libres, w, h, rotar); if (!m) return null; chapas.push(c); }
      const [, x, y, pw, ph, g] = m; c.piezas.push([tipo, x, y, pw, ph, g]); c.libres = dividir(c.libres, [x, y, pw, ph]);
    }
    return chapas;
  }
  function optimizar(largoMm, anchoMm, piezas, corteMm, rotar) {           // piezas: [[largo, ancho, cantidad]] en mm
    const L = U(largoMm), A = U(anchoMm), k = Math.max(U(corteMm), 0); const items = []; let areaP = 0;
    if (L <= 0 || A <= 0) throw new Error("El largo y el ancho de la chapa tienen que ser mayores a cero.");
    piezas.forEach(([pl, pa, c], tipo) => {
      pl = U(pl); pa = U(pa); const n = Math.round(c);
      if (pl <= 0 || pa <= 0 || n <= 0) throw new Error("Cada pieza necesita largo, ancho y cantidad mayores a cero.");
      if (!((pl <= L && pa <= A) || (rotar && pl <= A && pa <= L))) throw new Error(`Una pieza de ${fm(pl / 10)} x ${fm(pa / 10)} mm no entra en una chapa de ${fm(L / 10)} x ${fm(A / 10)} mm.`);
      for (let i = 0; i < n; i++) items.push([tipo, pl, pa]); areaP += pl * pa * n;
    });
    if (!items.length) throw new Error("Agregá al menos una pieza.");
    if (items.length > 500) throw new Error("Son demasiadas piezas (máximo 500).");
    const claves = [it => [-it[1] * it[2]], it => [-Math.max(it[1], it[2]), -Math.min(it[1], it[2])], it => [-it[1], -it[2]], it => [-it[2], -it[1]]];
    let mejor = null;
    for (const clave of claves) {
      const r = acomodar(L + k, A + k, items.map(([t, w, h]) => [t, w + k, h + k]).sort((a, b) => lex(clave(a), clave(b))), rotar); if (!r) continue;
      const cal = [r.length, r[r.length - 1].piezas.reduce((a, p) => a + p[3] * p[4], 0)];
      if (!mejor || lex(cal, mejor[0]) < 0) mejor = [cal, r];
    }
    if (!mejor) throw new Error("No se pudo acomodar las piezas en la chapa.");
    const aC = L * A, chapas = mejor[1].map(c => { let usado = 0;
      const ps = [...c.piezas].sort((a, b) => a[2] - b[2] || a[1] - b[1]).map(([t, x, y, pw, ph, g]) => { usado += (pw - k) * (ph - k); return {tipo: t, x: x / 10, y: y / 10, largo: (pw - k) / 10, ancho: (ph - k) / 10, girada: g}; });
      return {piezas: ps, usado_pct: usado / aC * 100}; });
    return {n: chapas.length, chapas, usado_pct: areaP / (aC * chapas.length) * 100, minimo: Math.ceil(areaP / aC), largo: L / 10, ancho: A / 10, corte: corteMm};
  }
  function texto(res, material) {
    const o = []; if (material) o.push("Material: " + material);
    o.push(`Chapa de ${fm(res.largo)} x ${fm(res.ancho)} mm · disco de ${fm(res.corte)} mm`, `Chapas necesarias: ${res.n} (mínimo por superficie: ${res.minimo})`, `Aprovechamiento: ${res.usado_pct.toFixed(1).replace(".", ",")} %`);
    res.chapas.forEach((c, i) => { o.push("", `Chapa ${i + 1} (${c.usado_pct.toFixed(0)} % usada) - medidas desde la esquina superior izquierda:`);
      c.piezas.forEach(p => o.push(`  ${fm(p.largo)} x ${fm(p.ancho)}${p.girada ? " (girada)" : ""}  en  x=${fm(p.x)}  y=${fm(p.y)}`)); });
    return o.join("\n");
  }
  const COL = ["#e8d9b5", "#c9d9c0", "#c5d3e6", "#e6c5c5", "#d9c5e6", "#e6dcc5"];
  function dibujo(res, i, W, etiquetas) {                // chapa i dibujada a escala
    const k = W / res.largo, H = res.ancho * k;
    return `<svg viewBox="-1 -1 ${W + 2} ${H + 2}" style="width:100%;color:#000"><rect x="0" y="0" width="${W}" height="${H}" fill="#fff" stroke="#222" stroke-width="1.5"/>` + res.chapas[i].piezas.map((p, n) => {
      const w = p.largo * k, h = p.ancho * k, txt = etiquetas && w > 38 && h > 22 ? `<text x="${p.x * k + w / 2}" y="${p.y * k + h / 2 + 4}" font-size="${Math.min(12, w / 6)}" text-anchor="middle" fill="#000" style="pointer-events:none">${String.fromCharCode(65 + p.tipo)} ${fm(p.largo)}×${fm(p.ancho)}</text>` : "";
      return `<rect data-pi="${n}" x="${p.x * k}" y="${p.y * k}" width="${w}" height="${h}" fill="${COL[p.tipo % COL.length]}" stroke="#222"/>${txt}`; }).join("") + "</svg>";
  }

  function ventana(html) {
    const d = document.createElement("dialog"); d.innerHTML = html + '<div class="row" style="margin-top:10px"><button class="sec" data-x="1">Cerrar</button></div>';
    d.addEventListener("click", e => { if (e.target.dataset.x) d.close(); }); d.addEventListener("close", () => d.remove()); document.body.appendChild(d); d.showModal(); return d;
  }
  function pedir(i) {
    const l = P.lineas[i], pl = l.chapas || {}, med = pl.largo_mm ? [pl.largo_mm, pl.ancho_mm] : medidaDeNombre(l.nombre) || [2440, 1220];
    const ps = (pl.piezas || []).map(p => `${fm(p[0])} x ${fm(p[1])} x ${p[2]}`).join("\n");
    const d = ventana(`<h2>Corte de chapas · ${ESC(l.nombre)}</h2>
      <div class="row"><div><label>Chapa: largo (mm)</label><input id="hL" inputmode="decimal" value="${fm(med[0])}"></div><div><label>Ancho (mm)</label><input id="hA" inputmode="decimal" value="${fm(med[1])}"></div><div><label>Disco (mm)</label><input id="hD" inputmode="decimal" value="${String(pl.corte_mm ?? 3).replace(".", ",")}"></div></div>
      <label style="margin:8px 0;display:flex;gap:8px;align-items:center"><input type="checkbox" id="hR" style="width:auto" ${pl.rotar === false ? "" : "checked"}> Permitir girar piezas</label>
      <label>Cortes: «largo x ancho x cantidad» (mm), uno por renglón</label><textarea id="hP" rows="4" placeholder="800 x 400 x 3&#10;500 x 500 x 2">${ps}</textarea>
      <div class="row" style="margin-top:8px"><button id="hGo">Calcular</button></div><div id="hOut" class="msg"></div><div id="hDib"></div>
      <div class="row" id="hNav" hidden><button class="sec mini" id="hPrev">◀</button><span id="hTit" style="flex:1;text-align:center"></span><button class="sec mini" id="hNext">▶</button></div><div class="msg" id="hPos"></div>
      <div class="row"><button class="sec" id="hUsar" hidden>Usar como cantidad</button><button class="sec" id="hCopiar" hidden>Copiar plan</button></div>`);
    let res = null, piezas = [], cur = 0, rotar = true;
    const q = s => d.querySelector(s), pintar = () => { q("#hDib").innerHTML = dibujo(res, cur, 560, true); q("#hTit").textContent = `Chapa ${cur + 1} de ${res.n} · ${res.chapas[cur].usado_pct.toFixed(0)} % usada`; q("#hPos").textContent = "Tocá una pieza para ver dónde va."; };
    q("#hGo").onclick = () => {
      const o = q("#hOut"); o.className = "msg";
      try {
        piezas = q("#hP").value.split("\n").map(s => s.trim()).filter(Boolean).map(s => { const m = s.match(/^([\d.,]+)\s*[x×*]\s*([\d.,]+)(?:\s*[x×*]\s*(\d+))?$/i); if (!m) throw new Error("No entiendo «" + s + "». Escribilo como 800 x 400 x 3."); return [num(m[1]), num(m[2]), m[3] ? +m[3] : 1]; });
        rotar = q("#hR").checked; res = optimizar(num(q("#hL").value), num(q("#hA").value), piezas, num(q("#hD").value, false) || 0, rotar); cur = 0;
        o.textContent = `Hay que comprar ${res.n} chapa(s) (mínimo por superficie: ${res.minimo}) · aprovechamiento ${res.usado_pct.toFixed(1).replace(".", ",")} %.`;
        q("#hNav").hidden = res.n < 2; q("#hUsar").hidden = q("#hCopiar").hidden = false; pintar();
      } catch (e) { res = null; o.className = "msg err"; o.textContent = e.message; q("#hDib").innerHTML = ""; q("#hNav").hidden = q("#hUsar").hidden = q("#hCopiar").hidden = true; }
    };
    q("#hPrev").onclick = () => { if (res && cur > 0) { cur--; pintar(); } }; q("#hNext").onclick = () => { if (res && cur < res.n - 1) { cur++; pintar(); } };
    q("#hDib").addEventListener("click", e => { const n = e.target.dataset.pi; if (n === undefined || !res) return; const p = res.chapas[cur].piezas[n];
      q("#hPos").textContent = `${String.fromCharCode(65 + p.tipo)}: ${fm(p.largo)} x ${fm(p.ancho)} mm${p.girada ? " (girada)" : ""} · a ${fm(p.x)} mm del borde izquierdo y ${fm(p.y)} mm del borde de arriba.`; });
    q("#hUsar").onclick = () => { if (!res) return; l.cantidad = res.n; l.chapas = {largo_mm: res.largo, ancho_mm: res.ancho, corte_mm: res.corte, rotar, piezas: piezas.map(p => [...p])}; pintarLineas(); pintarTotales(); persistir(); d.close(); };
    q("#hCopiar").onclick = () => { const t = texto(res, l.nombre); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => q("#hOut").textContent = "Plan copiado.", () => { q("#hOut").textContent = t; }); };
  }
  document.addEventListener("click", e => { if (e.target.dataset.chapas !== undefined) pedir(+e.target.dataset.chapas); });

  /* anexo del PDF: se suma al de barras (extras.js) */
  const previo = window.anexoHTML;
  window.anexoHTML = function () {
    const barras = previo ? previo() : "", out = [];
    P.lineas.forEach(l => {
      const pl = l.chapas; if (!pl || !pl.piezas || !pl.piezas.length) return;
      let res; try { res = optimizar(pl.largo_mm, pl.ancho_mm, pl.piezas, pl.corte_mm || 0, pl.rotar !== false); } catch (e) { return; }
      out.push(`<div style="margin-top:10px"><b>${ESC(l.nombre)}</b> — ${res.n} chapa(s) de ${fm(res.largo)} x ${fm(res.ancho)} mm · aprovechamiento ${res.usado_pct.toFixed(1).replace(".", ",")} %<div style="display:flex;flex-wrap:wrap;gap:8px">` +
        res.chapas.map((c, i) => `<div style="width:48%;page-break-inside:avoid">Chapa ${i + 1} (${c.usado_pct.toFixed(0)} %)${dibujo(res, i, 400, true)}</div>`).join("") + "</div></div>");
    });
    return barras + (out.length ? `<div style="page-break-before:always"><h2 style="color:#000">Anexo: plan de corte de chapas</h2>${out.join("")}</div>` : "");
  };
})();
