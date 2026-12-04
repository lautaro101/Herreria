# Herrería L.D.A — Presupuestos (versión web)

Es el mismo presupuestador del programa de escritorio, pero hecho como página. Anda en la compu y en el celu, y se puede instalar como una app. No usa frameworks ni hay que compilar nada: son archivos sueltos.

## Cómo está publicada

La página está en Cloudflare, conectada al repositorio de GitHub. Para actualizarla alcanza con subir los archivos a la raíz del repositorio (reemplazando los anteriores). Cloudflare la vuelve a publicar sola en un par de minutos.

Los archivos `worker.js`, `wrangler.jsonc` y `.assetsignore` son del Worker de Cloudflare. Sirven para que la búsqueda de precios funcione (ver más abajo) y no forman parte de la página en sí. Ojo con `.assetsignore`: empieza con punto y algunos sistemas lo ocultan al copiar o subir archivos.

Si preferís otro hosting (GitHub Pages, por ejemplo), la página anda igual, pero ahí la búsqueda de precios probablemente falle por lo que se explica en la sección siguiente.

## Instalarla en el celu

Abrí la dirección de la página en Chrome, tocá el menú ⋮ y elegí «Instalar app» (o «Agregar a pantalla de inicio»). Necesita https.

## La búsqueda de precios

El programa de escritorio le pide los precios directo a la tienda (Centro Sider o Ferroscarp). Un navegador es más estricto: una página solo puede leer datos de otro sitio si ese sitio lo permite, y si no lo permite, la consulta falla.

Para eso está el Worker. Cuando la página se abre desde su dirección de Cloudflare, la app le pide los precios a `/api/productos` (Centro Sider) o `/api/productos/ferroscarp` en ese mismo sitio, y el Worker se los pide a la tienda. No hay que configurar nada.

Si la búsqueda falla, en ⚙ hay un botón «Probar conexión con la tienda» que dice qué pasa. También se puede escribir ahí la dirección de un proxy propio, por si la página está en otro hosting (si ya tenías uno de antes de la 0.9.0, pegale de nuevo el `proxy-cloudflare-worker.js` actualizado para que atienda a Ferroscarp).

Para sumar otro proveedor (cualquier tienda WooCommerce) se agrega en tres lugares: `TIENDAS` en `index.html`, y `TIENDAS` en `worker.js` y en `proxy-cloudflare-worker.js`.

## Dónde se guardan los datos

Todo queda en el navegador de cada dispositivo: presupuestos, combos, precios recordados, fotos y configuración. No se sincroniza solo con otros aparatos, y si se borran los datos del navegador se pierden. Para hacer copias o pasar cosas de un lado a otro están los botones de exportar e importar (presupuestos, combos y precios). Los archivos son los mismos que usa el programa de escritorio, así que se pueden intercambiar.

## Qué hace

- Búsqueda de materiales en Centro Sider o en Ferroscarp (se elige en ⚙ → «Proveedor para buscar precios»), con variantes ordenadas por precio y fotos. Cada material recuerda su proveedor y «Actualizar precios» lo consulta en su tienda.
- Ítems manuales, descuento por ítem, IVA, margen, mano de obra (también igual a los materiales), descuento general y seña.
- Cortes de barras, corte de chapas con dibujo y cantidad por medidas.
- Combos, historial de precios y búsqueda sin internet.
- Presupuestos guardados con número, estado, buscador y filtro.
- PDF con logo y planos de corte (se genera con «PDF / Imprimir»; en Android hay que elegir «Guardar como PDF») y resumen para compartir por WhatsApp.
- Ayuda con buscador y novedades dentro de la app.

## Lo que todavía no tiene

- Aviso de precios viejos al exportar.
- Exportar a CSV y a HTML.

## Para sacar una versión nueva

1. Cambiar el número en `version.js`.
2. Agregar lo nuevo arriba de la lista `NOVEDADES` en `ayuda.js`.
3. Subir los archivos al repositorio.
