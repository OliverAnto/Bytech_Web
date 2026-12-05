# Actualización: administración individual de imágenes

Esta mejora permite administrar las imágenes de cada producto sin volver a seleccionar toda la galería.

## Acciones disponibles en Administración > Editar producto

- **Cambiar** en una miniatura: reemplaza únicamente esa fotografía. Las demás se conservan y la posición de la foto se mantiene.
- **Quitar**: elimina esa imagen de la galería al guardar el producto.
- **Elegir portada**: mueve la imagen seleccionada al primer lugar, que es la portada utilizada por el catálogo.
- **Agregar imágenes a la galería**: suma nuevas fotografías sin quitar las existentes.
- **Reemplazar galería completa**: sustituye todas las fotografías por el conjunto que se seleccione.

Límite: 8 imágenes por producto; PNG, JPG o WebP; máximo 8 MB por archivo.

## Guardado en Supabase

Al guardar, el panel sube solamente los archivos nuevos o reemplazados a `bytech-assets`. Las imágenes que no se modificaron conservan su URL pública existente. La primera URL de la lista se guarda en `image` y todas se guardan ordenadas en `images`.

No requiere cambios SQL ni una nueva tabla. Tampoco requiere modificar `js/config.js`.

## Instalación

Reemplazar en el repositorio existente:

- `admin.html`
- `js/admin.js`
- `css/styles.css`

Luego hacer Commit changes en GitHub y esperar a que Netlify publique el despliegue.
