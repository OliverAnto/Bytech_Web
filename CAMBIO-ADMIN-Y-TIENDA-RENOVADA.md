# Cambios: renombrar opciones y mejorar la tienda

## Panel administrativo
- Se agregó la acción **Editar** para marcas y categorías.
- El cambio de nombre actualiza también los productos vinculados por `brand_id` o `category_id`, manteniendo sincronizados los nombres visibles del catálogo.
- Se valida que el nombre no esté vacío, que no supere 80 caracteres y que no exista otra opción con el mismo nombre normalizado.
- Si falla la actualización de los productos, el panel intenta restaurar el nombre original en la tabla de marcas/categorías.
- Se conservan la búsqueda y la eliminación protegida existentes.

## Tienda pública
- Se agregó el filtro por marca junto a búsqueda, categoría y ordenamiento.
- Se agregó un botón para limpiar todos los filtros y la búsqueda.
- Se mejoró el diseño de la portada, los beneficios, la barra de filtros y las tarjetas de producto.
- El filtro de marca se genera automáticamente con las marcas presentes en productos publicados, por lo que no requiere configuración manual.

## Instalación
Reemplazá el contenido de tu proyecto por los archivos de esta carpeta y desplegá normalmente. No se añadió una migración SQL nueva.
