BYTECH — PARCHE DE BÚSQUEDA Y CARRITO

Incluye los archivos para estas mejoras:

1. Administración: campos de búsqueda rápida para filtrar marcas y categorías mientras se escribe. La búsqueda ignora mayúsculas, tildes, espacios y signos.
2. Ficha de producto: incluye el botón «Agregar al carrito», contador, confirmación visual y enlace para volver a la tienda con el carrito abierto.

Instalación en GitHub:
- Reemplazá cada archivo conservando exactamente su ruta.
- Hacé Commit changes y esperá a que Netlify muestre Published.
- No requiere ejecutar SQL.
- Conservá tu archivo js/config.js actual; este parche no lo incluye.

Archivos incluidos:
- admin.html
- css/styles.css
- js/admin.js
- js/store.js
- js/product-detail.js
- producto.html

El carrito de la ficha usa la misma clave localStorage `bytech_cart_v2` que la tienda principal.
