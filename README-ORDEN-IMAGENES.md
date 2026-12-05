# Actualización: ordenar imágenes de productos

## Novedad
En el administrador, cada miniatura de la galería ahora incluye:
- **Elegir portada**: mueve esa imagen a la primera posición.
- **Subir**: adelanta la imagen una posición.
- **Bajar**: retrasa la imagen una posición.
- **Cambiar**: reemplaza solamente esa imagen.
- **Quitar**: elimina esa imagen de la galería.

El orden mostrado en la vista previa es el orden que se guarda en `products.images`. La primera imagen se guarda también en `products.image` y se utiliza como portada del catálogo.

Los botones Subir/Bajar quedan deshabilitados cuando la imagen está en el extremo correspondiente. Para aplicar los cambios, presioná **Actualizar producto** o **Guardar producto**.

## Instalación
Reemplazá estos archivos en el repositorio de GitHub, respetando las rutas:
- `js/admin.js`
- `css/styles.css`

Después hacé Commit changes y esperá a que Netlify termine el despliegue. No requiere SQL ni cambios en Supabase.
