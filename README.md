# Herrería L.D.A — Presupuestos (web / PWA)

Misma idea que la app de escritorio, en formato página (sin frameworks ni build). Anda en PC y Android; se instala como app.

Para sumar una versión: agregá su entrada arriba de `NOVEDADES` en `ayuda.js` y subí `version.js`.

## Publicar (igual que Second Brain)
1. Subí TODOS estos archivos a una carpeta de tu GitHub Pages (ej. `Herreria-LDA/`).
2. Abrí la página en Chrome del celu → menú ⋮ → «Instalar app» / «Agregar a pantalla de inicio». Necesita https.
3. Para cambiar de versión: editá solo `version.js` y volvé a subir `version.js`, `index.html` y `sw.js`.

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
