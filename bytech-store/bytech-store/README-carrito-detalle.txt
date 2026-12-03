CORRECCIÓN: AGREGAR AL CARRITO DESDE LA FICHA DEL PRODUCTO

Archivos modificados:
- producto.html
- js/product-detail.js
- js/store.js
- css/styles.css

Comportamiento:
1. La ficha del producto muestra el botón "Agregar al carrito".
2. Al pulsarlo, agrega el producto al mismo carrito bytech_cart_v2 que utiliza la página principal.
3. Se respeta el precio vigente (incluido el precio con descuento), la imagen de portada y las existencias disponibles.
4. La ficha muestra el número de artículos agregados y un enlace "Ver carrito".
5. Al pulsar "Ver carrito", abre la página principal con el panel del carrito abierto.

Instalación:
Reemplazar estos cuatro archivos en el repositorio conectado a Netlify, manteniendo la misma estructura de carpetas. No requiere cambios en Supabase ni ejecutar SQL.
Luego hacer Commit changes en GitHub y esperar el despliegue Published de Netlify.
