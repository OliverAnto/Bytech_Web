# Mejoras de Bytech — catálogo y administración

- La tienda permite alternar entre vista de cuadrícula y vista de lista; la preferencia se guarda en el navegador.
- El catálogo muestra inicialmente hasta 12 productos y permite cargar más para evitar renderizar todos los elementos de golpe.
- La búsqueda espera un breve intervalo mientras se escribe y utiliza un índice de texto precalculado.
- Las imágenes de producto usan carga diferida, decodificación asíncrona y prioridad baja.
- El panel administrativo ahora permite desplegar y contraer el catálogo de productos.
- Se conservaron los identificadores que utiliza `admin.js`; no se requieren cambios de base de datos ni SQL.

Para publicar, reemplazá el proyecto completo en el repositorio por el contenido de esta carpeta.
