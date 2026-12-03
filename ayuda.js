/* Versión 0.6: Ayuda («?») con buscador y Novedades. Para sumar un tema: agregarlo a TEMAS. Para sumar una versión: agregarla arriba de NOVEDADES. */
"use strict";
(function () {
  const TEMAS = [
    ["Primeros pasos", "Armar un presupuesto lleva cuatro pasos:\n\n1. Buscar: escribí el material en «Buscar material» (por ejemplo «caño 40», «chapa», «planchuela») y tocá Buscar.\n2. Agregar: tocá «Agregar» en el producto. Si tiene medidas o variantes, tocá «Ver medidas» y elegí cuál.\n3. Ajustar: cambiá cantidades, precios o descuentos en «Materiales» y completá «Totales» (IVA, margen, mano de obra, descuento, seña).\n4. Entregar: completá Cliente y Obra, tocá «Guardar» y después «PDF / Imprimir» o «Compartir».\n\nLos totales se recalculan solos con cada cambio."],
    ["Buscar materiales", "Los precios salen de la tienda Centro Sider.\n\n• Si el producto tiene variantes (medidas, espesores, largos) se abre la lista de medidas, ordenada de menor a mayor precio. «← Volver a resultados» te devuelve a la búsqueda.\n• Cada resultado tiene su foto: tocala para verla grande. La primera vez se descarga; después queda guardada y se ve sin internet.\n• Sin conexión, la búsqueda muestra los productos que ya consultaste, con el último precio conocido. Ver «Funciona sin internet»."],
    ["Los materiales del presupuesto", "Cada bloque es un material, con su foto, cantidad, precio, descuento y subtotal.\n\n• Cant. y Precio $ se editan directo. Podés escribir 2,5 o 1.200 (el punto de miles se entiende).\n• Desc. %: descuento de ese ítem.\n• Debajo dice de cuándo es el precio de la tienda. Si pasó más de X días (se configura en ⚙; 7 por defecto, 0 lo desactiva) se pinta de amarillo con el aviso «puede estar desactualizado».\n• ✕ quita el ítem. La casilla de la izquierda sirve para armar combos.\n• «+ Ítem manual» suma algo que no está en la tienda (flete, un trabajo). Tocá el nombre para escribirlo.\n\nBotones de cada ítem: Cortes de barras, Chapas, Por medidas e Historial de precio."],
    ["Cantidad por medidas", "Sirve cuando sabés cuántos metros (o m²) necesitás en total y querés saber cuántas piezas comprar.\n\nTocá «Por medidas» en el ítem y completá: el total que necesitás, cuánto rinde cada pieza (por ejemplo una barra de 6 m) y el desperdicio en %. Se redondea para arriba. «Usar como cantidad» lo pone en el presupuesto.\n\nEs una cuenta rápida. Si tenés varias piezas de distinto largo, conviene «Cortes de barras»."],
    ["Cortes de barras", "Calcula cuántas barras comprar y cómo cortarlas para desperdiciar lo menos posible. Todo en milímetros.\n\n1. Tocá «Cortes de barras» en el caño o la barra.\n2. Indicá el largo de la barra (6000 mm) y lo que se come el disco (3 mm).\n3. Escribí las piezas, una por renglón: largo x cantidad. Ejemplo: 1200 x 14.\n4. Tocá Calcular: ves cuántas barras, cómo cortar cada una y cuánto sobra.\n5. «Usar como cantidad» pone las barras en el presupuesto y guarda el plan; «Copiar plan» lo copia como texto para llevar al taller.\n\n«Mínimo teórico» es lo menos que se podría usar en el mejor caso. El sobrante es un retazo reutilizable: se trata de juntarlo en retazos grandes."],
    ["Corte de chapas", "Dibuja la chapa y los cortes, y calcula cuántas chapas comprar.\n\n1. Tocá «Chapas» en la chapa.\n2. Revisá el largo y el ancho (mm). Si el nombre trae la medida, se completa sola.\n3. Escribí cada corte: largo x ancho x cantidad. Ejemplo: 800 x 500 x 4.\n4. Tocá Calcular. Los cortes se dibujan a escala con su letra y medidas; con ◀ ▶ pasás de una chapa a otra. Tocá una pieza para ver a cuántos mm del borde va.\n5. «Usar como cantidad» guarda el plan y pone las chapas en el presupuesto; «Copiar plan» lo copia con la posición de cada corte.\n\nSi destildás «Permitir girar piezas», cada corte mantiene su largo a lo largo de la chapa."],
    ["IVA, margen y mano de obra", "El total se arma en este orden:\n\n1. Materiales: suma de los subtotales. Si tildás «Los precios ya incluyen IVA», se les saca el IVA para trabajar en neto.\n2. Margen %: ganancia que se suma sobre los materiales.\n3. Mano de obra $: monto fijo sin IVA. Si tildás «Cobrar de mano de obra lo mismo que los materiales», vale lo mismo que los materiales y el monto que escribas pasa a ser un extra: con 10000 cobrás materiales + 10000.\n4. Descuento %: se resta del total anterior.\n5. IVA %: se calcula al final.\n\nSi hay seña, se calcula sobre el total final."],
    ["Descuentos", "Hay dos tipos y se pueden usar juntos.\n\n• Por ítem: el campo «Desc. %» del material (por ejemplo 10 o 7,5).\n• Global: «Descuento %» en Totales. Se aplica sobre el total antes del IVA, así el total final baja exactamente ese porcentaje.\n\nEn el PDF aparece la columna de descuento por ítem (solo si hay alguno) y la línea del descuento global."],
    ["Seña y saldo", "Completá «Seña %» en Totales (por ejemplo 50). Se calcula sobre el total final y se muestra la seña y el saldo debajo del TOTAL, también en el PDF y al compartir.\n\nCon 0 no se muestra nada. Se redondean a centavos, así que siempre suman el total."],
    ["Actualizar precios y precios viejos", "• «Actualizar precios» consulta la tienda y pone al día los materiales del presupuesto. Los ítems manuales no se tocan.\n• Si un precio lleva más de X días sin confirmarse, se marca en amarillo (X se cambia en ⚙).\n• Al insertar un combo, si hay internet, se actualizan solos.\n• La web no actualiza sola cada tanto: tocá el botón cuando lo necesites. Antes de mandar un presupuesto conviene actualizar."],
    ["Funciona sin internet", "La app recuerda cada producto y precio que consultó (y sus fotos). Si la tienda no responde:\n\n• La búsqueda muestra los productos ya consultados con su último precio. Los podés agregar igual; la línea queda con la fecha de esa consulta, así el aviso de precio viejo es honesto.\n• Las medidas que ya habías abierto también aparecen.\n\nUn producto que nunca buscaste con internet no se encuentra sin conexión. Cuando vuelva la conexión, tocá «Actualizar precios»."],
    ["Historial de precio", "Muestra cómo cambió el precio de un material. Tocá «Historial de precio» en el ítem.\n\nEl gráfico es escalonado: el precio vale hasta que cambia. Abajo ves cada cambio con la fecha y cuánto subió (▲) o bajó (▼).\n\nEl historial se arma solo con cada consulta a la tienda; al principio un material tiene un solo punto. En ⚙ → «Importar precios» podés traer el historial de la app de escritorio."],
    ["Combos", "Un combo es un grupo de materiales que usás seguido (por ejemplo, todo lo de un portón tipo).\n\n• Guardar: tildá los materiales (o ninguno para guardar todos), tocá «Combos», escribí un nombre y «Guardar».\n• Insertar: en «Combos» elegí cuántas unidades y tocá «Insertar». Si un material ya estaba, se suma la cantidad.\n• Exportar / Importar: el archivo es el mismo que usa el escritorio."],
    ["Guardar y abrir presupuestos", "• Guardar: lo deja en este dispositivo y le asigna el número la primera vez.\n• Guardados: lista con búsqueda por número, cliente u obra y filtro por estado. Desde ahí abrís o borrás.\n• Nuevo: empieza uno vacío (te avisa antes de perder lo que no guardaste).\n• Estado: borrador, enviado, aprobado o rechazado, se elige arriba y se guarda con el presupuesto.\n• Exportar .json / Importar .json: pasan presupuestos entre el celu, la PC y la app de escritorio."],
    ["PDF y compartir", "• PDF / Imprimir: abre la impresión del navegador; en Android elegí «Guardar como PDF». Lleva el logo, los datos del negocio, la fecha de validez y, al final, el dibujo de los planes de corte.\n• Compartir: arma un resumen para mandar por WhatsApp u otra app.\n\nEl número se asigna al guardar. Todavía no hay exportar a CSV ni HTML."],
    ["Datos del negocio", "En ⚙: nombre, contacto, días de validez, condiciones (van al pie del PDF) y los días para marcar un precio como viejo. También ahí están «Exportar precios» e «Importar precios»."],
    ["Instalar en el celular", "Abrí la página en Chrome → menú ⋮ → «Instalar app» (o «Agregar a pantalla de inicio»). Queda con su ícono y se abre sin la barra del navegador. Necesita estar publicada con https."],
    ["Dónde se guardan mis datos", "Todo queda en el navegador de este dispositivo: presupuestos, combos, precios recordados, fotos y configuración. No se sincroniza solo con otros aparatos.\n\nSi borrás los datos del navegador o desinstalás la app, se pierden. Hacé copias de vez en cuando con «Exportar .json» (presupuestos), «Exportar combos» y «Exportar precios»."],
  ];
  const NOVEDADES = [
    ["0.6.1", ["**Arreglo en «Buscar material»**: ahora, si la tienda no responde por una dirección, prueba otras automáticamente, y si falla avisa el motivo real (sin conexión, bloqueo, demora o error de la tienda)."]],
    ["0.6.0", ["**Ayuda y novedades** dentro de la app: el botón «?» abre la ayuda con buscador y la lista de cambios de cada versión.", "Al abrir una versión nueva, las novedades se muestran una sola vez."]],
    ["0.5.0", ["**Combos**: tildá materiales, guardalos con un nombre e insertalos en otro presupuesto (con unidades). Se pueden exportar e importar, y son compatibles con los del escritorio.", "**Fotos del producto** adaptadas al celular: miniatura en la búsqueda y en el presupuesto, y al tocarla se agranda. Quedan guardadas para verlas sin internet."]],
    ["0.4.0", ["**Corte de chapas** con dibujo a escala: chapas necesarias, aprovechamiento, posición de cada corte y anexo en el PDF. Mismo cálculo y mismo formato que la versión de escritorio 0.7.7."]],
    ["0.3.0", ["**Historial y gráfico de precios** de cada material.", "**Búsqueda sin internet** con los productos ya consultados.", "Exportar e importar los precios recordados (sirve para traer los de la PC)."]],
    ["0.2.0", ["**Cortes de barras** en mm y **cantidad por medidas**.", "Mano de obra igual a los materiales (más un extra).", "Variantes con espesor, ordenadas por precio.", "El PDF suma el logo de fondo y el anexo con el dibujo de los cortes.", "Lista de guardados con búsqueda y filtro por estado."]],
    ["0.1.0", ["Primera versión web: búsqueda en Centro Sider, ítems manuales, descuentos, IVA, margen, mano de obra, seña, presupuestos guardados, PDF, compartir y logo de la herrería. Instalable en PC y Android."]],
  ];
  const vt = v => String(v).split(".").map(Number), cmp = (a, b) => { a = vt(a); b = vt(b); for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0); return 0; };
  const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const rich = t => ESC(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  const texto = t => ESC(t).replace(/\n/g, "<br>");
  const actual = () => self.APP_VERSION || "";

  function ventana(html) {
    const d = document.createElement("dialog"); d.style.maxWidth = "640px"; d.innerHTML = html;
    d.addEventListener("click", e => { if (e.target.dataset.x || e.target === d) d.close(); }); d.addEventListener("close", () => d.remove()); document.body.appendChild(d); d.showModal(); return d;
  }
  function novedadesHtml(lista) { return lista.map(([v, items]) => `<h2 style="margin-top:14px">Versión ${v}</h2><ul style="margin:0;padding-left:20px">${items.map(i => `<li style="margin:4px 0">${rich(i)}</li>`).join("")}</ul>`).join(""); }
  function abrirAyuda(pestana) {
    const d = ventana(`<div class="row"><button class="mini" data-t="a">Cómo se usa</button><button class="sec mini" data-t="n">Novedades</button><button class="sec mini" data-x="1" style="flex:0 0 auto">Cerrar</button></div><div id="ayCuerpo" style="margin-top:10px"></div><div class="msg">Herrería L.D.A · versión ${ESC(actual())}</div>`);
    const cuerpo = d.querySelector("#ayCuerpo"), bt = d.querySelectorAll("[data-t]");
    function temas(q) {
      const ws = norm(q).split(/\s+/).filter(Boolean), l = TEMAS.filter(([t, x]) => ws.every(w => norm(t + " " + x).includes(w)));
      d.querySelector("#ayLista").innerHTML = l.length ? l.map(([t, x]) => `<details${ws.length && l.length <= 3 ? " open" : ""} style="border-top:1px solid var(--line);padding:8px 0"><summary style="font-weight:600;cursor:pointer">${ESC(t)}</summary><div style="margin-top:6px;line-height:1.45">${texto(x)}</div></details>`).join("") : '<div class="msg">No encontré nada con esas palabras.</div>';
    }
    function ver(p) {
      bt.forEach(b => b.className = (b.dataset.t === p ? "" : "sec ") + "mini");
      if (p === "n") cuerpo.innerHTML = novedadesHtml(NOVEDADES);
      else { cuerpo.innerHTML = '<input id="ayQ" type="search" placeholder="Buscar en la ayuda…"><div id="ayLista" style="margin-top:6px"></div>'; temas(""); cuerpo.querySelector("#ayQ").addEventListener("input", e => temas(e.target.value)); }
    }
    bt.forEach(b => b.onclick = () => ver(b.dataset.t)); ver(pestana || "a");
  }
  $("bAyuda").onclick = () => abrirAyuda();

  /* Al abrir una versión nueva: las novedades, una sola vez (si nunca se registró otra, solo la actual) */
  try {
    const v = actual(), vista = localStorage.getItem("lda_version_vista");
    if (v && vista !== v) {
      const nuevas = NOVEDADES.filter(([x]) => (vista ? cmp(x, vista) > 0 : x === v) && cmp(x, v) <= 0);
      localStorage.setItem("lda_version_vista", v);
      if (nuevas.length) ventana(`<h2>Novedades</h2>${novedadesHtml(nuevas)}<div class="row" style="margin-top:12px"><button data-x="1">Entendido</button></div>`);
    }
  } catch (e) { /* sin almacenamiento: no se muestran */ }
})();
