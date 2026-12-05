# Herrería L.D.A — Presupuestos (versión web)

Es el mismo presupuestador del programa de escritorio, pero hecho como página. Anda en la compu y en el celu, y se puede instalar como una app. No usa frameworks ni hay que compilar nada: son archivos sueltos.

## Cómo está publicada

La página se publica sola a partir de los archivos de este proyecto. Para actualizarla alcanza con reemplazar los archivos por los nuevos; en un par de minutos queda publicada.

Los archivos `worker.js`, `wrangler.jsonc` y `.assetsignore` son del servidor de la página. Sirven para que la búsqueda de precios y la sincronización funcionen (ver más abajo) y no forman parte de la página en sí. Ojo con `.assetsignore`: empieza con punto y algunos sistemas lo ocultan al copiar o subir archivos.

Si la página se aloja en otro lado donde no corre ese servidor, se ve igual, pero la búsqueda de precios probablemente falle por lo que se explica en la sección siguiente.

## Instalarla en el celu

Abrí la dirección de la página en Chrome, tocá el menú ⋮ y elegí «Instalar app» (o «Agregar a pantalla de inicio»). Necesita https.

## La búsqueda de precios

El programa de escritorio le pide los precios directo a la tienda (Centro Sider, Ferroscarp, Prensadora Quilmes o Herrajes CM). Un navegador es más estricto: una página solo puede leer datos de otro sitio si ese sitio lo permite, y si no lo permite, la consulta falla.

Para eso está el servidor de la página (`worker.js`). La app le pide los precios a `/api/productos` (Centro Sider), `/api/productos/ferroscarp`, `/api/productos/prensadora` o `/api/productos/herrajescm` en ese mismo sitio, y el servidor se los pide a la tienda. No hay que configurar nada.

Si la búsqueda falla, en ⚙ hay un botón «Probar conexión con la tienda» que dice qué pasa. También se puede escribir ahí la dirección de un proxy propio, por si la página está alojada en otro lado (para eso viene incluido el archivo del proxy; si usabas uno de antes de la 0.9.0, volvé a cargar el actualizado para que atienda a todos los proveedores).

Para sumar otro proveedor (cualquier tienda WooCommerce) se agrega en tres lugares: `TIENDAS` en `index.html`, `TIENDAS` en `worker.js` y `TIENDAS` en el archivo del proxy. El comparador (`comparar.js`) lo toma solo: busca en todos los proveedores que estén en esa lista. Los sinónimos (tubo/caño, etc.) y las medidas en pulgadas se editan arriba de `comparar.js`.

## Dónde se guardan los datos

Todo queda en el navegador de cada dispositivo: presupuestos, combos, precios recordados, fotos y configuración. Si se borran los datos del navegador se pierden. Desde la 0.10.0 los presupuestos guardados, los combos y la numeración se pueden sincronizar entre aparatos (sección siguiente); el resto sigue siendo de cada dispositivo. Para hacer copias o pasar cosas de un lado a otro están los botones de exportar e importar (presupuestos, combos y precios). Los archivos son los mismos que usa el programa de escritorio, así que se pueden intercambiar.

## Sincronizar entre dispositivos (0.10.0)

Pasa los presupuestos guardados, los combos y el último número usado entre el celu y la PC. Los datos se guardan en el almacenamiento del servidor de la página, que se crea solo a partir de `wrangler.jsonc` al publicar. Solo anda con la página publicada en ese servidor: en un alojamiento común no hay dónde guardar.

Configuración, una sola vez:

1. Subir los archivos nuevos (incluidos `worker.js`, `wrangler.jsonc` y `sync.js`) y esperar que se publique.
2. En los ajustes del servidor donde está publicada la página, sección «Variables y secretos», agregar un **secreto** (tipo Secret, no variable de texto) llamado `SYNC_CLAVE`. El valor es el código: algo largo que no sea adivinable (16 caracteres o más). Guardar y desplegar.
3. En cada aparato: ⚙ → «Sincronizar entre dispositivos», pegar el mismo código y tocar «Guardar».

Cómo funciona:

- Se sincroniza solo al abrir la app, al guardar o borrar un presupuesto, al volver a tener internet y cada 5 minutos con la app abierta. También hay un botón «↻ Sincronizar».
- Cada cambio lleva la hora en que se hizo; si dos aparatos tocan lo mismo, queda lo más nuevo (conviene tener la hora en automático). Los borrados también viajan.
- Los presupuestos se identifican con un código interno (`uid`) que se agrega al guardar. Si dos aparatos numeraron por separado y coinciden en un número, el que llega después se guarda con un número nuevo en ese aparato y la app lo avisa. Ojo: en ese caso el mismo presupuesto puede mostrar un número distinto en cada aparato. Pasa solo la primera vez, cuando se juntan dos juegos de presupuestos que se numeraron por separado; para evitarlo, sincronizá primero desde el aparato que tiene los presupuestos y recién después abrí la app en el otro.
- No se sincronizan: precios recordados, el borrador sin guardar, ni los ajustes de cada aparato (proveedor, proxy, etc.).
- Quien tenga el código puede leer y escribir los datos: tratalo como una contraseña. Si hay que cambiarlo, se cambia el secreto en el servidor y se vuelve a pegar en cada aparato.
- Los mensajes de error de la sincronización dicen qué falta (el secreto, el almacenamiento o un código incorrecto).

## Qué hace

- Búsqueda de materiales en Centro Sider, Ferroscarp, Prensadora Quilmes o Herrajes CM (se elige en ⚙ → «Proveedor para buscar precios»), con variantes ordenadas por precio y fotos. Cada material recuerda su proveedor y «Actualizar precios» lo consulta en su tienda.
- Comparar un material en todos los proveedores a la vez (botón «Comparar en todos los proveedores»): entiende los otros nombres (tubo = caño, chapa = plancha, etc.), agrupa lo que es el mismo producto por forma y medidas y ordena por precio; compara por metro cuando la tienda informa el largo.
- Ítems manuales, descuento por ítem, IVA, margen, mano de obra (también igual a los materiales), descuento general y seña.
- Cortes de barras, corte de chapas con dibujo y cantidad por medidas.
- Combos, historial de precios y búsqueda sin internet.
- Presupuestos guardados con número, estado, buscador y filtro.
- Modo cliente: el PDF y el resumen no muestran el margen ni el precio de la tienda (el margen se reparte en cada línea).
- PDF con logo y planos de corte (se genera con «PDF / Imprimir»; en Android hay que elegir «Guardar como PDF») y resumen para compartir por WhatsApp.
- Sincronización entre celu y PC (presupuestos, combos y numeración).
- Ayuda con buscador y novedades dentro de la app.

## Lo que todavía no tiene

- Aviso de precios viejos al exportar.
- Exportar a CSV y a HTML.

## Para sacar una versión nueva

1. Cambiar el número en `version.js`.
2. Agregar lo nuevo arriba de la lista `NOVEDADES` en `ayuda.js`.
3. Subir los archivos y esperar que se publique.
