# Corrección de búsqueda y filtro de promociones

## Corrección de navegación
- El buscador ahora resuelve `search.html` con `new URL(..., document.baseURI)`, por lo que funciona en rutas de GitHub Pages dentro de una carpeta de proyecto.
- Los formularios de inicio, categoría y resultados incluyen `action="search.html"` y `method="get"` como respaldo si JavaScript no logra inicializarse.
- Se actualizó el identificador de caché del CSS y JavaScript para forzar la descarga de las versiones nuevas.

## Filtro de promociones
- La página `search.html` incluye el filtro "Solo promociones" en el panel lateral.
- Se cuentan los productos en oferta dentro de los resultados actuales.
- Se considera promoción cuando `discount_price` es inferior a `normal_price` (o al precio base `price` cuando no existe `normal_price`).
- El filtro se puede combinar con texto, categoría y marca; también se conserva al actualizar o compartir la URL mediante `promo=1`.
- El botón "Limpiar" restablece los filtros y limpia los parámetros de búsqueda de la URL.

## Archivos modificados
- `index.html`, `category.html`, `search.html`
- `js/store.js`
- `css/styles.css`

No se requieren cambios en Supabase ni consultas SQL adicionales.
