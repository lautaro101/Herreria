# Herrería L.D.A — Presupuestos

Es el presupuestador de la herrería hecho como página web. Anda en la compu y en el celu, y se puede instalar como una app. Es el mismo que el programa de escritorio, y los archivos de exportar e importar son compatibles entre los dos.

No usa frameworks ni hay que compilar nada: son archivos sueltos.

## Qué hace

**Armar el presupuesto**
- Busca materiales en Centro Sider, Ferroscarp, Prensadora Quilmes y Herrajes CM, con fotos y las variantes ordenadas por precio. Debajo del buscador se elige dónde buscar: en todos los proveedores a la vez (comparando) o solo en uno. Cada material se acuerda de su tienda.
- Con «Buscar en todos los proveedores» compara un material en todas las tiendas a la vez. Entiende que cada tienda lo llama distinto (tubo y caño, chapa y plancha) y compara por metro cuando puede.
- Ítems manuales, descuento por ítem, IVA, margen, mano de obra, descuento general y seña.
- Cortes de barras, corte de chapas con dibujo a escala y cantidad por medidas.
- Combos para guardar grupos de materiales que se repiten, e historial de precios con gráfico.
- Sigue buscando sin internet con lo que ya consultó.

**Mandarlo al cliente**
- «PDF / Imprimir»: PDF con logo y planos de corte. En Android hay que elegir «Guardar como PDF».
- «WhatsApp al cliente»: abre el chat con el resumen. El número del cliente se guarda con el presupuesto y, en el celu con Chrome, se puede elegir de los contactos. Se entiende con o sin 0, 15 o +54.
- «PDF por WhatsApp»: manda el PDF adjunto. En el celu se elige el chat desde WhatsApp (con archivos no se puede dejar el número puesto); en la compu se descarga.
- «Compartir»: el resumen en texto, para cualquier app.
- Modo cliente (viene tildado): el PDF y el texto no muestran el margen ni el precio de la tienda.
- Si hay precios viejos, antes de mandar ofrece actualizarlos con un toque. Si el total cambia, pide confirmar.
- Al mandar por WhatsApp, el presupuesto se guarda y pasa de «borrador» a «enviado».

**Seguirlo**
- Cada presupuesto muestra hasta cuándo vale.
- Arriba aparece un aviso con los enviados que vencieron o llevan días sin respuesta (los días se cambian en ⚙, con 0 se apaga). Desde ahí se filtra la lista y se le escribe al cliente con «Recordar».
- «Resumen» (en «Guardados»): cuántos se enviaron, aprobaron o rechazaron y de cuánta plata, por período.

**Guardarlo**
- Presupuestos guardados con número, estado, buscador y filtro.
- Sincronización entre celu y PC (ver más abajo).
- Ayuda con buscador y novedades dentro de la app (botón ?).

## Cómo se publica

La página se publica sola a partir de los archivos de este proyecto. Para actualizarla alcanza con reemplazar los archivos por los nuevos; en un par de minutos queda lista.

`worker.js`, `wrangler.jsonc` y `.assetsignore` son del servidor de la página y hacen falta para la búsqueda de precios y la sincronización. Ojo con `.assetsignore`: empieza con punto y algunos sistemas lo ocultan al copiar o subir archivos.

Si la página se aloja en otro lado, se ve igual pero la búsqueda de precios probablemente falle (se explica abajo).

## Instalarla en el celu

Abrí la página en Chrome, tocá el menú ⋮ y elegí «Instalar app» (o «Agregar a pantalla de inicio»). Necesita https.

## Los precios de las tiendas

El programa de escritorio le pide los precios directo a la tienda. Un navegador no puede hacerlo: una página solo puede leer datos de otro sitio si ese sitio lo permite. Por eso `worker.js` hace de intermediario: la app le pide los precios a `/api/productos` (Centro Sider), `/api/productos/ferroscarp`, `/api/productos/prensadora` o `/api/productos/herrajescm` en el mismo sitio, y el servidor se los pide a la tienda. No hay que configurar nada.

Si la búsqueda falla, en ⚙ está «Probar conexión con la tienda», que dice qué pasa. Ahí también se puede escribir la dirección de un proxy propio, por si la página está alojada en otro lado (el archivo del proxy viene incluido; si usabas uno anterior a la 0.9.0, cargá el nuevo para que atienda a todos los proveedores).

Para sumar otro proveedor (cualquier tienda WooCommerce), se agrega en tres lugares: `TIENDAS` en `index.html`, en `worker.js` y en el archivo del proxy. El comparador lo toma solo. Los sinónimos (tubo/caño, etc.) y las medidas en pulgadas se editan arriba de `comparar.js`.

## Dónde quedan los datos

En el navegador de cada aparato: presupuestos, combos, precios recordados, fotos y configuración. Si se borran los datos del navegador, se pierden. Para hacer copias o pasar cosas de un aparato a otro están los botones de exportar e importar (presupuestos, combos y precios).

Los presupuestos guardados, los combos y la numeración, además, se pueden sincronizar entre aparatos.

## Sincronizar entre aparatos

Pasa los presupuestos guardados, los combos y el último número usado entre el celu y la PC. Los datos se guardan en el almacenamiento del servidor de la página, que se crea solo a partir de `wrangler.jsonc` al publicar. Solo anda con la página publicada en ese servidor.

Se configura una sola vez:

1. Subir los archivos nuevos (con `worker.js`, `wrangler.jsonc` y `sync.js`) y esperar que se publiquen.
2. En los ajustes del servidor, en «Variables y secretos», agregar un **secreto** (tipo Secret, no variable de texto) llamado `SYNC_CLAVE`. El valor es el código: algo largo y difícil de adivinar (16 caracteres o más). Guardar y desplegar.
3. En cada aparato: ⚙ → «Sincronizar entre dispositivos», pegar el mismo código y tocar «Guardar».

Cómo funciona:

- Sincroniza solo al abrir la app, al guardar o borrar un presupuesto, al volver el internet y cada 5 minutos con la app abierta. También hay un botón «↻ Sincronizar».
- Si dos aparatos cambian lo mismo, queda lo más nuevo (conviene tener la hora del celu en automático). Los borrados también viajan.
- Si dos aparatos numeraron por separado y coinciden en un número, el que llega después se guarda con un número nuevo y la app avisa. Pasa solo la primera vez que se juntan; para evitarlo, sincronizá primero desde el aparato que tiene los presupuestos y recién después abrí la app en el otro.
- No se sincronizan los precios recordados, el borrador sin guardar ni los ajustes de cada aparato (proveedor, proxy, etc.).
- Quien tenga el código puede leer y escribir los datos: tratalo como una contraseña. Para cambiarlo, se cambia el secreto en el servidor y se vuelve a pegar en cada aparato.
- Si algo falla, el mensaje dice qué falta: el secreto, el almacenamiento o un código incorrecto.

## Para sacar una versión nueva

1. Cambiar el número en `version.js`.
2. Agregar lo nuevo arriba de `NOVEDADES` en `ayuda.js`.
3. Subir los archivos y esperar que se publiquen.

## Lo que todavía no tiene

- Exportar a CSV y a HTML.
