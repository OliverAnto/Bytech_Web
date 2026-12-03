# Bytech Costa Rica — tienda online (actualización de catálogo)

Proyecto estático para Netlify + Supabase. Esta versión agrega páginas de detalle de producto, precios con descuento, marcas/categorías administrables, slug numérico automático, enlaces de redes sociales editables y selección de portada para la galería.

## Contenido principal

- `index.html`: catálogo principal. El enlace superior de Administración se quitó; se conserva Administración en el pie de página.
- `producto.html`: ficha individual del producto, abierta desde una tarjeta con `producto.html?slug=10001`. La ficha incluye su propio carrito lateral y no necesita volver al catálogo para abrirlo.
- `admin.html`: panel para productos, inventario, precios, descuentos, marcas, categorías, portada, logo y redes sociales.
- `js/store.js`: catálogo, filtros, tarjetas, carrito y enlaces de redes sociales.
- `js/product-detail.js`: ficha del producto, galería, descuentos y consulta por WhatsApp.
- `js/admin.js`: gestión del catálogo, imagen de portada, descuentos, slug, marcas, categorías, logo, redes sociales y duplicación de productos.
- `js/branding.js`: carga del logo guardado en Supabase Storage y `store_settings`.
- `js/config.js`: URL y clave pública de Supabase y número de WhatsApp de respaldo.
- `supabase/schema.sql`: esquema completo para instalaciones nuevas (incluye las ampliaciones).
- `supabase/upgrade_catalogo_redes_2026.sql`: migración para una instalación existente que ya usa la versión anterior de Bytech.

## IMPORTANTE — antes de desplegar

**Si ya tenés Bytech funcionando y productos guardados, ejecutá primero la migración:**

1. Abrí Supabase → SQL Editor → New query.
2. Abrí `supabase/upgrade_catalogo_redes_2026.sql` de este ZIP.
3. Copiá todo el SQL y presioná Run.
4. Confirmá que la consulta termine sin errores.

La migración conserva los productos, usuarios, imágenes, logo y configuraciones existentes. Completa `normal_price` con el `price` actual y crea las tablas independientes de marcas y categorías, relaciona cada producto con sus IDs mediante claves foráneas y siembra los valores existentes en productos. También crea la secuencia de identificadores y la configuración inicial de redes sociales.

No hace falta volver a ejecutar la migración si ya se aplicó correctamente, aunque el script está preparado para volver a ejecutarse.

Para una instalación completamente nueva, ejecutá `supabase/schema.sql` en lugar de ejecutar primero los dos scripts por separado.

## Cambios funcionales

### 1. Detalle de producto

- Al hacer clic o tocar una tarjeta se abre `producto.html?slug=IDENTIFICADOR`.
- La ficha muestra nombre, descripción, marca, categoría, identificador, stock, características, fotografías y precio.
- Las miniaturas permiten elegir la fotografía que se quiere ver.
- El botón «Agregar al carrito» funciona directamente desde la ficha, actualiza el contador y guarda en la misma clave local que usa el carrito principal (`bytech_cart_v2`). Los botones de carrito abren el panel lateral en la propia ficha sin redirigir a la página principal.
- El botón de WhatsApp prepara una consulta con el nombre, identificador y precio vigente.

### 2. Precio normal y descuento

- En el administrador se captura `Precio normal` y opcionalmente `Precio con descuento`.
- El porcentaje se calcula; no se digita a mano.
- El precio normal aparece tachado y el precio rebajado resaltado, junto con el porcentaje.
- El carrito usa siempre el precio final vigente.
- En la base de datos, `normal_price` y `discount_price` guardan ambos valores, `discount_percentage` es una columna generada por PostgreSQL y la columna antigua `price` se conserva como precio efectivo para mantener compatibilidad.

Ejemplo: normal ₡100.000, descuento ₡80.000, se muestra el precio anterior tachado, ₡80.000 y 20% de descuento.

### 3. Slug / identificador automático

- Al abrir el formulario se solicita a Supabase el siguiente número disponible, comenzando en 10001.
- El valor se puede modificar; debe ser numérico, tener al menos cinco dígitos y ser igual o superior a 10001.
- El administrador comprueba que no exista y la columna única de `products.slug` evita duplicados incluso si dos sesiones intentan guardar el mismo número.
- Los slugs anteriores de productos existentes se conservan. Si se edita uno antiguo y no se cambia su slug, se puede guardar normalmente.

### 4. Duplicar productos

- Cada producto del catálogo administrativo incluye un botón **Duplicar**.
- Al usarlo, se abre el formulario como un producto nuevo, con un identificador numérico disponible automáticamente.
- Copia marca, categoría, precios, inventario, estado, descripción, características y galería actual.
- El nombre se marca inicialmente con «(copia)» para identificarlo; se puede cambiar antes de guardar.
- Se pueden seleccionar nuevas imágenes para sustituir la galería de la copia y elegir su portada sin alterar el producto original.
- La copia se inserta como un registro nuevo; no actualiza ni elimina el producto de origen.

### 4. Marcas y categorías

- El panel carga listas desplegables desde `brands` y `categories`.
- La opción «Agregar nueva marca/categoría» permite registrar nuevas opciones.
- La normalización ignora mayúsculas/minúsculas, tildes, espacios y signos de puntuación para evitar duplicados como `KZ Acoustics`, `kz-acoustics` y `KZACOUSTICS`.
- Las marcas y categorías existentes en productos se copian a las nuevas tablas y cada producto queda vinculado mediante `brand_id` y `category_id` (claves foráneas). Los campos de texto `brand` y `category` se mantienen para compatibilidad con la tienda anterior.

### 5. Redes sociales

El pie de página muestra íconos para Facebook, Instagram, TikTok, WhatsApp y YouTube (YouTube solo aparece cuando se configura un enlace).

La migración crea los enlaces iniciales proporcionados para Bytech:

- Facebook: `https://www.facebook.com/share/1Cvpdcpwd8/`
- Instagram: `https://www.instagram.com/bytech.cr?jplx=MTRweW5mdjZtcWw5aA==`
- TikTok: `https://www.tiktok.com/@bytech.cr?_r=1&_t=ZS-9BvOwPxh1ko`
- WhatsApp: `https://wa.me/50660399665`
- YouTube: vacío, opcional.

Luego se pueden cambiar desde **Administración → Redes sociales**. Los enlaces se guardan en `store_settings` con la clave `social_links`.

### 6. Logo e imágenes

- El logo continúa en Supabase Storage, bucket `bytech-assets`, y su URL se guarda en `store_settings` con clave `logo_url`.
- Cada carga de logo utiliza una ruta nueva con marca de tiempo para evitar que el navegador siga mostrando el archivo anterior por caché.
- El catálogo lee la URL de `logo_url` y la coloca en encabezado y pie de página.
- Las fotos de producto se cargan a `bytech-assets/products/`.
- Al seleccionar varias imágenes, el panel muestra miniaturas. El botón «Elegir portada» permite mover cualquier imagen al primer lugar. Esa primera imagen es la portada del catálogo y la ficha.
- Máximo 8 imágenes por producto, PNG/JPG/WebP, máximo 8 MB cada una; logo hasta 5 MB.
- En edición, cada miniatura permite **Cambiar** solo esa imagen, **Quitarla** o **Elegir portada**. También se puede **Agregar imágenes** sin borrar las existentes o **Reemplazar galería completa** cuando sea necesario.
- Al guardar, solamente se suben los archivos nuevos/reemplazados; las imágenes no modificadas conservan sus URLs existentes en Supabase.

## Cuenta de administrador

No hace falta crear otra cuenta si ya tenés una. El usuario debe existir en Supabase Authentication y su UUID debe estar en `public.admin_users`. El panel conserva inicio de sesión y recuperación de contraseña.

## Publicar en GitHub + Netlify

1. Extraé este ZIP.
2. Actualizá el contenido del repositorio actual de GitHub, en la carpeta que contiene `index.html`. No agregués una carpeta adicional `bytech-store` dentro de otra.
3. Conservá `js/config.js` de tu proyecto si contiene la URL/clave pública correctas y el número de WhatsApp esperado. No coloqués una clave `service_role` o `secret` en el frontend.
4. Netlify debe publicar la carpeta donde están directamente `index.html`, `admin.html` y `producto.html`.

Configuración si `index.html` está en la raíz del repositorio:

| Campo Netlify | Valor |
|---|---|
| Base directory | Vacío |
| Build command | Vacío |
| Publish directory | `.` |
| Package directory | Vacío |

El `netlify.toml` de este paquete también indica `publish = "."`.

## Pruebas rápidas después del despliegue

1. Abrí la página principal: el catálogo debe cargar y el encabezado no debe mostrar el enlace Admin.
2. Tocá una tarjeta: debe abrir su detalle en `producto.html?slug=...`.
3. En un producto con descuento, comprobá que el precio normal aparezca tachado y el porcentaje sea correcto.
4. En `admin.html`, iniciá sesión, seleccioná una marca/categoría o agregá una nueva, probá generar un producto y elegí una portada distinta de la primera imagen. Al editar un producto, probá cambiar una sola miniatura, agregar otra imagen y usar «Reemplazar galería completa» solamente cuando quieras sustituir todas.
5. Guardá una nueva URL social y recargá la tienda: el pie de página debe actualizarla.
6. Subí un logo nuevo: al volver a cargar la página debe actualizarse en encabezado y pie.

## Funcionamiento que se mantiene

- Los visitantes solo ven productos con estado `active`.
- El carrito y los datos del comprador se conservan en el navegador.
- El checkout se prepara por WhatsApp. No se registra una orden en la web ni se descuenta stock automáticamente.
- Los productos, inventario, logo, imágenes y redes sociales se guardan en Supabase.

## Importación y exportación del catálogo

Desde **Administración → Importar y exportar catálogo**:

- **Descargar plantilla Excel:** genera un libro con las hojas `Plantilla` y `Guía`.
- **Exportar Excel:** descarga todos los productos en una hoja `Productos`.
- **Exportar CSV:** descarga los mismos datos en formato CSV.
- **Importar:** acepta `.xlsx`, `.xls` y `.csv`.
- **Actualización controlada:** por defecto, los identificadores que ya existen se omiten. Marcá «Actualizar productos cuando el identificador ya exista» solamente cuando querás reemplazar los datos de esos productos.
- Las marcas y categorías nuevas se crean automáticamente al importar, usando la misma normalización contra duplicados que el administrador.

### Columnas de importación y exportación

`slug`, `title`, `brand`, `category`, `normal_price`, `discount_price`, `stock`, `status`, `badge`, `subtitle`, `description`, `image`, `images_json`, `features_json`.

- `slug`: identificador numérico único. Si se deja vacío al importar, el sistema genera uno automáticamente.
- `normal_price`: precio normal en colones.
- `discount_price`: precio promocional; se deja vacío cuando no hay descuento.
- `image`: URL pública de la portada.
- `images_json`: arreglo JSON con las URLs de las imágenes de la galería.
- `features_json`: arreglo JSON con objetos `title` y `text`.

Las imágenes binarias no se incrustan en Excel/CSV. Para importarlas por archivo, primero cargá las imágenes en una URL pública o usá la selección de archivos del panel de administración. CSV trabaja con una sola hoja y contiene las mismas columnas de producto.

## Modelo de productos

Esta versión trabaja con **un registro por producto**. No incluye selector de colores/modelos ni requiere una tabla `product_variants` en Supabase. Para productos que solamente se diferencien por color, podés usar **Duplicar** desde el administrador y guardar cada uno como producto independiente.

## Carrito desde la ficha

`producto.html` incluye el panel del carrito, con cantidades, eliminación de artículos, resumen y envío del pedido a WhatsApp. El carrito comparte la clave `bytech_cart_v2` con la página principal. Abrir el carrito desde la ficha no redirige a `index.html`.
