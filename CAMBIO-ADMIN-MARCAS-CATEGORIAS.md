# Cambio: administrar marcas y categorías

Se agregó al panel de administración una sección para consultar y eliminar marcas y categorías.

## Uso
1. Abrí el panel de administración e iniciá sesión.
2. Buscá la sección **Marcas y categorías**.
3. La lista indica si cada opción está libre o cuántos productos la utilizan.
4. Seleccioná **Eliminar** para quitar una opción que no tenga productos asociados.

Por protección de datos, no se permite eliminar una marca o categoría que esté asignada a productos. Primero editá esos productos y asignales otra opción; después podrás eliminar la anterior.

## Base de datos
El esquema incluido ya concede a los administradores permisos de eliminación en las tablas `brands` y `categories` y mantiene la restricción que protege las referencias desde `products`. No se agregó una migración SQL nueva para este cambio.
