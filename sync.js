/* Versión 0.10.0: sincronización entre dispositivos (presupuestos guardados, combos y numeración) por medio del Worker de Cloudflare (/api/sync).
   Cada cambio lleva la hora en que se hizo: si dos dispositivos tocan lo mismo, queda lo más nuevo (por eso conviene tener la hora del celu y de la PC en automático).
   Los borrados también viajan. Los precios recordados, el borrador abierto y los ajustes de cada aparato NO se sincronizan. */
"use strict";
(function () {
  const K_CFG = "lda_sync_cfg", K_META = "lda_sync_meta";
  let cfg = leerLS(K_CFG, {}), meta = leerLS(K_META, {});
  if (!cfg || typeof cfg !== "object") cfg = {};
  if (!meta || typeof meta !== "object") meta = {};
  for (const k of ["mods", "borr", "ok"]) if (!meta[k] || typeof meta[k] !== "object") meta[k] = {};   // mods: hora del último cambio local · borr: borrados · ok: hora que el servidor ya tiene
  meta.rev = +meta.rev || 0;
  const salvarMeta = () => guardarLS(K_META, meta);
  const nuevoUid = () => (self.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  const pad = n => String(n).padStart(4, "0");

  /* ----- avisos que llaman desde el resto de la app ----- */
  function marca(key) { meta.mods[key] = Date.now(); delete meta.borr[key]; salvarMeta(); }
  function borrado(key) { meta.borr[key] = Date.now(); delete meta.mods[key]; salvarMeta(); }
  let timer = null;
  function pedir() { if (!cfg.clave || cfg.auto === false) return; clearTimeout(timer); timer = setTimeout(() => sincronizar(false), 2500); }

  /* ----- lo que hay acá ----- */
  function escanear() {
    const out = {}, ks = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("lda_p_")) ks.push(k); }
    for (const sk of ks) {
      const d = leerLS(sk, null); if (!d || typeof d !== "object" || !Array.isArray(d.lineas)) continue;
      if (!d.uid) { d.uid = nuevoUid(); guardarLS(sk, d); }     // los presupuestos de antes de la 0.10 reciben su identificador acá
      const key = "p:" + d.uid; out[key] = {d, m: meta.mods[key] || 1, sk};
    }
    if (window.COMBOS) for (const [n, v] of Object.entries(window.COMBOS.todos())) { const key = "c:" + n; out[key] = {d: v, m: meta.mods[key] || 1}; }
    for (const [key, m] of Object.entries(meta.borr)) if (!out[key]) out[key] = {d: null, m};
    return out;
  }
  function maxNumero() { let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("lda_p_")) n = Math.max(n, parseInt(k.slice(6), 10) || 0); } return n; }
  const quienTiene = n => { const x = leerLS("lda_p_" + n, null); return x ? (x.uid || "?") : null; };

  /* ----- aplicar acá lo que llegó ----- */
  function aplicarP(key, R, L, info) {
    const d = R.d, uid = key.slice(2); if (!d || typeof d !== "object" || !Array.isArray(d.lineas)) return false;
    let num = String(d.numero || ""); if (!num) return false;
    if (L && L.d) {                                              // ya lo tenía con ese identificador: si el número nuevo le pisa a otro, conserva el de acá
      const q = quienTiene(num); if (num !== String(L.d.numero) && q && q !== uid) num = String(L.d.numero);
    } else {
      const q = quienTiene(num);
      if (q && q !== uid) {                                      // es otro presupuesto distinto con el mismo número (se numeraron por separado): este recibe uno nuevo acá
        let n = Math.max(+emp.ultimo_numero || 0, maxNumero()); do { n++; } while (quienTiene(pad(n)));
        emp.ultimo_numero = n; num = pad(n); info.renumerados.push({de: d.numero, a: num});
      }
    }
    if (!guardarLS("lda_p_" + num, Object.assign({}, d, {numero: num, uid}))) return false;
    if (L && L.sk && L.sk !== "lda_p_" + num) localStorage.removeItem(L.sk);
    return true;
  }
  function aplicar(key, R, L, info) {
    if (key[0] === "p") {
      if (R.d === null) { if (L && L.sk) localStorage.removeItem(L.sk); return true; }
      return aplicarP(key, R, L, info);
    }
    if (!window.COMBOS) return false;
    if (R.d === null) { window.COMBOS.quitar(key.slice(2)); return true; }
    if (!Array.isArray(R.d)) return false;
    window.COMBOS.poner(key.slice(2), R.d); return true;
  }

  /* ----- hablar con el servidor ----- */
  async function llamar(metodo, ruta, cuerpo) {
    const r = await fetch("api/sync" + ruta, {method: metodo, cache: "no-store", headers: Object.assign({"X-Sync-Key": cfg.clave}, cuerpo ? {"Content-Type": "application/json"} : {}), body: cuerpo ? JSON.stringify(cuerpo) : undefined});
    if (r.status === 401) throw Object.assign(new Error("clave"), {tipo: "clave"});
    if (!(r.headers.get("Content-Type") || "").includes("json")) throw Object.assign(new Error("sin_worker"), {tipo: "sin_worker"});
    const j = await r.json(); if (!r.ok) throw Object.assign(new Error(j.error || "HTTP " + r.status), {tipo: j.error || "http"});
    return j;
  }
  const ERRORES = {
    clave: "El código no coincide con el que cargaste en Cloudflare (SYNC_CLAVE).",
    sin_clave: "Falta crear el secreto SYNC_CLAVE en Cloudflare (ver README, «Sincronizar entre dispositivos»).",
    sin_almacen: "Falta el almacenamiento de la sincronización en Cloudflare: hay que volver a publicar la página con el wrangler.jsonc nuevo.",
    sin_worker: "No encuentro el servicio de sincronización. Solo anda con la página publicada en Cloudflare (no en GitHub Pages ni abierta desde un archivo).",
    grande: "Hay demasiados datos para subir de una vez."
  };
  const hora = t => new Date(t).toLocaleTimeString("es-AR", {hour: "2-digit", minute: "2-digit", hour12: false});
  function estado(txt, err) { for (const id of ["sEstado", "sMsg"]) { const e = $(id); if (e) { e.textContent = txt; e.className = "msg" + (err ? " err" : ""); } } }

  let enCurso = false, ultimoIntento = 0;
  async function sincronizar(manual) {
    if (enCurso) return;
    if (!cfg.clave) { if (manual) estado("Poné el código de sincronización en ⚙.", true); return; }
    if (!navigator.onLine) { estado("Sin conexión: se sincroniza cuando vuelva internet."); return; }
    enCurso = true; ultimoIntento = Date.now(); estado("Sincronizando…");
    const res = {subidos: 0, bajados: 0, borrados: 0, grandes: 0, renumerados: [], abierto: false};
    try {
      for (let vuelta = 0; vuelta < 3; vuelta++) {
        const rem = await llamar("GET", "?desde=" + meta.rev), items = rem.items || {};
        if (rem.reinicio) meta.ok = {};
        emp.ultimo_numero = Math.max(+emp.ultimo_numero || 0, +rem.num || 0, maxNumero());
        const loc = escanear(), subir = {};
        for (const key of new Set([...Object.keys(loc), ...Object.keys(items)])) {
          const L = loc[key], R = items[key];
          if (R && (!L || R.m > L.m)) {                          // lo del servidor es más nuevo (o acá no estaba)
            if (!L && R.d === null) continue;
            if (!aplicar(key, R, L, res)) continue;
            if (R.d === null) { delete meta.mods[key]; delete meta.borr[key]; res.borrados++; } else { meta.mods[key] = R.m; delete meta.borr[key]; res.bajados++; }
            meta.ok[key] = R.m;
            if (key[0] === "p" && P && P.uid === key.slice(2)) res.abierto = true;
          } else if (L && (!R || L.m > R.m)) {                   // lo de acá es más nuevo (o el servidor no lo tiene)
            if (!R && (meta.ok[key] || 0) >= L.m) continue;      // ya estaba subido y no cambió
            subir[key] = {m: L.m, d: L.d};
          } else if (R && L) meta.ok[key] = R.m;                 // iguales
        }
        const n = Object.keys(subir).length;
        if (!n && (+rem.num || 0) >= emp.ultimo_numero) { meta.rev = rem.rev; break; }
        const r2 = await llamar("PUT", "", {num: emp.ultimo_numero, items: subir}), rech = r2.rechazados || [], gr = r2.grandes || [];
        for (const k of Object.keys(subir)) if (!rech.includes(k) && !gr.includes(k)) { meta.ok[k] = subir[k].m; res.subidos++; }
        res.grandes += gr.length;
        meta.rev = (r2.cambio && r2.rev === rem.rev + 1) ? r2.rev : rem.rev;   // si nadie más escribió en el medio, ya estamos al día con el servidor
        if (!rech.length) break;                                 // si el servidor tenía algo más nuevo, se vuelve a pedir y mezclar
      }
      meta.ultima = Date.now(); salvarMeta(); guardarLS("lda_empresa", emp);
      if (res.bajados || res.borrados) { try { if (window.pintarSeg) pintarSeg(); } catch (e) {} try { if ($("dLista").open) pintarLista(); } catch (e) { /* la lista se actualiza sola al abrirla */ } }
      let t = res.subidos || res.bajados || res.borrados ? `Sincronizado a las ${hora(meta.ultima)}. Enviados: ${res.subidos} · Recibidos: ${res.bajados + res.borrados}.` : `Todo al día (${hora(meta.ultima)}).`;
      if (res.renumerados.length) t += " Atención: " + res.renumerados.map(x => `el N° ${x.de} de otro dispositivo ya existía acá y se guardó como N° ${x.a}`).join("; ") + ".";
      if (res.abierto) t += " El presupuesto que tenés abierto cambió en otro dispositivo: abrilo de nuevo desde «Guardados» (si guardás este, pisa a aquel).";
      if (res.grandes) t += ` ${res.grandes} elemento(s) son demasiado grandes y no se subieron.`;
      estado(t, res.renumerados.length > 0 || res.grandes > 0);
    } catch (e) {
      salvarMeta();
      estado(ERRORES[e.tipo] || (e instanceof TypeError ? "No pude conectarme al servicio de sincronización." : "La sincronización falló (" + e.message + ")."), true);
    } finally { enCurso = false; }
  }

  /* ----- pantallas: ⚙ y la fila de «Guardar y enviar» ----- */
  const mostrar = () => { const f = $("rowSync"); if (f) f.hidden = !cfg.clave; };
  const leerCampos = () => { cfg.clave = $("sClave").value.trim(); cfg.auto = $("sAuto").checked; guardarLS(K_CFG, cfg); mostrar(); };
  $("bConf").addEventListener("click", () => { $("sClave").value = cfg.clave || ""; $("sAuto").checked = cfg.auto !== false; $("sMsg").textContent = meta.ultima ? "Última sincronización: " + new Date(meta.ultima).toLocaleString("es-AR") + "." : ""; $("sMsg").className = "msg"; });
  $("bConfOk").addEventListener("click", leerCampos);
  $("sAhora").onclick = () => { leerCampos(); sincronizar(true); };
  $("bSync").onclick = () => sincronizar(true);

  window.SYNC = {uid: nuevoUid, marca, borrado, pedir, sincronizar};
  mostrar();
  const auto = () => { if (cfg.clave && cfg.auto !== false) sincronizar(false); };      // se mira recién al momento de usarlo: sirve también si se configura después
  setTimeout(auto, 1200);                                        // al abrir la app
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && Date.now() - ultimoIntento > 60000) auto(); });
  addEventListener("online", auto);
  setInterval(() => { if (document.visibilityState === "visible") auto(); }, 300000);
})();
