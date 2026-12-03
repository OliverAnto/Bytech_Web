BYTECH - Ajustes de cancelar edición y carrito en detalle

Archivos del parche:
- admin.html
- js/admin.js
- producto.html
- js/product-detail.js

Cambios:
1. En modo edición, el botón indica "Cancelar edición". Al pulsarlo, descarta los cambios que siguen únicamente en el formulario, vuelve al formulario vacío y no ejecuta ninguna actualización en Supabase.
2. Al duplicar, el botón indica "Cancelar copia". En el formulario nuevo, indica "Cancelar".
3. El botón de agregar al carrito en producto.html está conectado a un manejador explícito que previene navegación y mantiene al comprador en la ficha. La cantidad y confirmación se actualizan en la misma página.
4. El enlace que sí navega al carrito se etiqueta "Ir al carrito" para diferenciarlo del botón de agregar.

Instalación:
Reemplazar los cuatro archivos en las mismas rutas del repositorio GitHub. No requiere SQL ni cambios en config.js. Después hacer Commit changes y esperar el despliegue Published en Netlify.
