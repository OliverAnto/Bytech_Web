# Búsqueda nativa y filtro de promociones en categorías

## Búsqueda
- La barra principal usa un formulario HTML GET (`action="search.html"`, `method="get"`).
- El botón es una lupa y es un `submit` real; tanto el clic como Enter navegan a `search.html` sin depender de que el listener JavaScript funcione.
- En la página de resultados, el catálogo reconoce marcas y categorías mencionadas en `q`, las convierte en filtros y conserva el texto restante para buscar el modelo o producto.
- La URL se normaliza con los filtros inferidos para que pueda compartirse o recargarse.

## Promociones
- Las páginas de resultados y de categoría muestran “Solo promociones” únicamente cuando existe al menos un producto publicado con descuento dentro del ámbito visible.
- En una categoría, el conteo se limita a productos de esa categoría.
- El filtro se puede combinar con marca y se conserva en la URL mediante `promo=1`.
- Al limpiar filtros en una página de categoría, se conserva la categoría y se elimina el parámetro de promoción.
- Se considera promoción cuando el precio actual de descuento es menor que el precio normal/base.

## Archivos modificados
- `index.html`, `category.html`, `search.html`
- `js/store.js`, `css/styles.css`

No requiere modificaciones SQL.
