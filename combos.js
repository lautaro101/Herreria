/* Versión 0.5: combos (juegos de materiales que se repiten) y vista ampliada de fotos (con el dedo, sin mouse).
   Los combos usan el mismo formato que .presupuestador_combos.json del escritorio: {nombre: [{id, parent, nombre, url, cantidad, precio, fecha}]}. */
"use strict";
(function () {
  const K = "lda_combos", CAMPOS = ["id", "parent", "nombre", "url", "cantidad", "precio", "fecha", "tienda"];   // «tienda» solo aparece en ítems que no son de Centro Sider
  let CB = leerLS(K, {}); if (!CB || typeof CB !== "object" || Array.isArray(CB)) CB = {};
  const guardar = () => guardarLS(K, CB);
  window.COMBOS = {todos: () => CB, poner: (n, v) => { CB[n] = v; guardar(); }, quitar: n => { delete CB[n]; guardar(); }};   // lo usa sync.js
  const num_ = n => String(n).replace(".", ",");
  function ventana(html) {
    const d = document.createElement("dialog"); d.innerHTML = html + '<div class="row" style="margin-top:10px"><button class="sec" data-x="1">Cerrar</button></div>';
    d.addEventListener("click", e => { if (e.target.dataset.x || e.target === d) d.close(); }); d.addEventListener("close", () => d.remove()); document.body.appendChild(d); d.showModal(); return d;
  }

  /* ----- fotos: tocar la miniatura la agranda ----- */
  document.addEventListener("click", e => {
    const u = e.target.dataset && e.target.dataset.foto; if (!u) return;
    ventana(`<h2>${ESC(e.target.dataset.nom || "Foto")}</h2><img src="${ESC(u)}" alt="" referrerpolicy="no-referrer" style="width:100%;max-height:60vh;object-fit:contain;border-radius:8px" onerror="this.outerHTML='<div class=&quot;msg&quot;>No se pudo cargar la foto (sin internet y todavía no estaba guardada).</div>'">`);
  });

  /* ----- selección de líneas para armar un combo ----- */
  document.addEventListener("change", e => { const i = e.target.dataset && e.target.dataset.sel; if (i === undefined) return; e.target.checked ? SEL.add(+i) : SEL.delete(+i); });

  /* ----- combos ----- */
  function insertar(combo, mult) {
    for (const c of combo) {
      const n = {descuento: 0, ...c, cantidad: c.cantidad * mult}, ex = n.id ? P.lineas.find(l => l.id === n.id && tiendaDe(l) === tiendaDe(n)) : null;
      if (ex) ex.cantidad += n.cantidad; else P.lineas.push(n);
    }
  }
  function abrir() {
    const d = ventana('<div id="cbBody"></div>');
    const pintar = (msg, err) => {
      const nombres = Object.keys(CB).sort((a, b) => a.localeCompare(b, "es")), n = SEL.size || P.lineas.length;
      d.querySelector("#cbBody").innerHTML = `<h2>Combos</h2>
        <label>Guardar los materiales como combo (${n} línea${n === 1 ? "" : "s"}${SEL.size ? (n === 1 ? " tildada" : " tildadas") : ": tildá algunas para guardar solo esas"})</label>
        <div class="row"><input id="cbN" placeholder="Nombre del combo"><button id="cbG" ${P.lineas.length ? "" : "disabled"}>Guardar</button></div>
        <div class="msg ${err ? "err" : ""}">${msg || ""}</div>
        ${nombres.length ? nombres.map(k => `<div class="pr"><div>${ESC(k)}<br><small class="msg">${CB[k].length} ítems</small></div><div class="row"><input data-m="${ESC(k)}" inputmode="decimal" value="1" style="width:64px;flex:0 0 64px" aria-label="Unidades"><button class="mini" data-ins="${ESC(k)}">Insertar</button><button class="sec mini" data-del="${ESC(k)}">Borrar</button></div></div>`).join("") : '<div class="msg">Todavía no guardaste combos.</div>'}
        <div class="row" style="margin-top:8px"><button class="sec mini" id="cbE">Exportar combos</button><button class="sec mini" id="cbI">Importar combos</button><input type="file" id="cbF" accept=".json,application/json" hidden></div>`;
    };
    pintar();
    d.addEventListener("click", e => {
      const t = e.target;
      if (t.id === "cbG") {
        const nom = d.querySelector("#cbN").value.trim(); if (!nom) return pintar("Ponele un nombre al combo.", true);
        if (CB[nom] && !confirm("Ya existe «" + nom + "». ¿Reemplazarlo?")) return;
        const ls = (SEL.size ? P.lineas.filter((_, i) => SEL.has(i)) : P.lineas).map(l => Object.fromEntries(CAMPOS.filter(k => k in l).map(k => [k, l[k]])));
        CB[nom] = ls; if (window.SYNC) { SYNC.marca("c:" + nom); SYNC.pedir(); } pintar(guardar() ? `Combo «${ESC(nom)}» guardado (${ls.length} ítems).` : "No se pudo guardar (almacenamiento lleno).", !guardar());
      }
      if (t.dataset.ins !== undefined) {
        const k = t.dataset.ins, inp = [...d.querySelectorAll("[data-m]")].find(x => x.dataset.m === k), m = num(inp.value, false);
        if (!(m > 0)) return pintar("Las unidades tienen que ser mayores a cero.", true);
        insertar(CB[k], m); SEL.clear(); pintarLineas(); pintarTotales(); persistir(); d.close();
        $("msgL").className = "msg"; $("msgL").textContent = `Combo «${k}» insertado (x ${num_(m)}). Los precios del combo pueden estar viejos.`;
        if (navigator.onLine && P.lineas.some(l => l.id)) $("bAct").click();
      }
      if (t.dataset.del !== undefined && confirm("¿Borrar el combo «" + t.dataset.del + "»?")) { if (window.SYNC) { SYNC.borrado("c:" + t.dataset.del); SYNC.pedir(); } delete CB[t.dataset.del]; guardar(); pintar(); }
      if (t.id === "cbE") descargar("combos_herreria_lda.json", JSON.stringify(CB, null, 2), "application/json");
      if (t.id === "cbI") d.querySelector("#cbF").click();
    });
    d.addEventListener("change", async e => {
      if (e.target.id !== "cbF") return; const f = e.target.files[0]; if (!f) return;
      try {
        const x = JSON.parse(await f.text()); if (!x || typeof x !== "object" || Array.isArray(x)) throw new Error("formato inesperado");
        let n = 0; for (const [k, v] of Object.entries(x)) if (Array.isArray(v)) { CB[k] = v; n++; if (window.SYNC) SYNC.marca("c:" + k); }
        guardar(); if (window.SYNC) SYNC.pedir(); pintar(`Se sumaron ${n} combo(s) del archivo.`);
      } catch (er) { pintar("No pude leer ese archivo: " + er.message, true); }
    });
  }
  $("bCombos").onclick = abrir;
})();
