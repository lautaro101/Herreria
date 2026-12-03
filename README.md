# Herrería L.D.A — Presupuestos (web / PWA)

Misma idea que la app de escritorio, en formato página (sin frameworks ni build). Anda en PC y Android; se instala como app.

Para sumar una versión: agregá su entrada arriba de `NOVEDADES` en `ayuda.js` y subí `version.js`.

## Publicar (igual que Second Brain)
1. Subí TODOS estos archivos a una carpeta de tu GitHub Pages (ej. `Herreria-LDA/`).
2. Abrí la página en Chrome del celu → menú ⋮ → «Instalar app» / «Agregar a pantalla de inicio». Necesita https.
3. Para cambiar de versión: editá solo `version.js` y volvé a subir `version.js`, `index.html` y `sw.js`.

## Publicar en Cloudflare conectado a GitHub (resuelve la búsqueda de precios)
Si el proyecto de Cloudflare está conectado a tu repositorio, Cloudflare publica la página y, en el mismo lugar, puede correr un intermediario con la tienda (`/api/productos`). No hay que pegar ninguna dirección: la app lo detecta sola.
- Si tu proyecto es de tipo **Workers** (la dirección termina en `.workers.dev`): copiá a la raíz del repositorio, junto a `index.html`, los 3 archivos de `cloudflare/workers/` (`worker.js`, `wrangler.jsonc`, `.assetsignore`). Si `index.html` está dentro de una carpeta, cambiá `"directory": "./"` por esa carpeta en `wrangler.jsonc`.
- Si es de tipo **Pages** (termina en `.pages.dev`): copiá la carpeta `cloudflare/pages/functions` a la raíz del repositorio (queda `functions/api/productos.js`).
Cloudflare vuelve a publicar solo en cuanto subís los archivos. Abrí la página desde la dirección de Cloudflare (no desde github.io) y probá en ⚙ → «Probar conexión con la tienda».

## Si la búsqueda no anda («el navegador no pudo traer los precios»)
El programa de escritorio le pide los datos a la tienda desde Python. Un navegador, en cambio, solo puede leer datos de otro sitio si ese sitio lo autoriza (CORS). Si centrosider.com.ar no lo autoriza, hace falta un intermediario propio:
1. dash.cloudflare.com → Workers y Pages → Crear → Worker → Implementar (plan gratis, alcanza).
2. «Editar código»: pegá el contenido de `proxy-cloudflare-worker.js` → Implementar.
3. (Opcional) En Ajustes del Worker → Variables: `ORIGEN_PERMITIDO` = `https://TUUSUARIO.github.io`, para que solo tu página lo use.
4. Copiá la dirección `https://…workers.dev`, pegala en la app (⚙ → «Proxy de la tienda») y tocá «Probar conexión con la tienda».
`proxy-cloudflare-worker.js` no hace falta subirlo a GitHub Pages.

## Datos
- Se guardan en el navegador de cada dispositivo (no se sincronizan solos).
- «Exportar .json» / «Importar .json» usa el MISMO formato que la app de escritorio: podés pasar presupuestos en ambos sentidos.

## Qué tiene y qué falta respecto a la versión de escritorio (0.7.7)
Tiene: búsqueda en Centro Sider (variantes con espesor, ordenadas por precio, con código si no informan medidas), ítems manuales, descuento por ítem,
IVA/margen/mano de obra/descuento/seña, mano de obra igual a los materiales (0.7.2), **cortes de barras en mm**, **combos** (tildá líneas y guardalas; compatible con los del escritorio), **fotos del producto** (tocá la miniatura para agrandarla; quedan guardadas para verlas sin internet), **corte de chapas** con dibujo a escala (toca una pieza y te dice dónde va) y **por medidas** (mismo algoritmo y mismos
resultados que el escritorio), actualizar precios, guardados con búsqueda y filtro por estado, PDF con logo, marca de agua y anexo del plan de cortes (barras y chapas),
compartir por WhatsApp, importar/exportar .json compatible, **historial y gráfico de precios** (botón «Historial de precio» en cada ítem de la tienda) y **búsqueda sin internet** con los productos ya consultados.
Los precios recordados usan el mismo formato que `.presupuestador_precios.json` del escritorio: en ⚙ → «Importar precios» podés traer los de la PC (y exportarlos al revés).
**Ayuda** («?» arriba, con buscador) y **novedades** por versión (se muestran una vez al actualizar).
Falta todavía: aviso de precios viejos al exportar y exportar CSV/HTML.
