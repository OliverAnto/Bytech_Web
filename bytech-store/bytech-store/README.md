# Bytech Costa Rica — tienda online

Versión estática para Netlify + Supabase. Incluye catálogo, filtros, carrito con cierre por WhatsApp, panel de administración, recuperación de contraseña, carga de imágenes de productos y carga del logo de la tienda.

## Archivos principales

- `index.html`: tienda pública.
- `admin.html`: panel privado de productos, inventario y logo.
- `js/config.js`: URL y clave pública de Supabase, número de WhatsApp y nombre de la tienda.
- `js/admin.js`: login, recuperación de contraseña, productos, carga de imágenes y logo.
- `js/store.js`: catálogo, galería por producto y carrito.
- `js/branding.js`: lectura del logo guardado en Supabase.
- `supabase/schema.sql`: tablas, políticas RLS, bucket de imágenes y permisos.

## 1. Configurar Supabase

1. Abrí tu proyecto de Supabase.
2. Entrá en **SQL Editor → New query**.
3. Abrí `supabase/schema.sql`, copiá todo el contenido y ejecutalo.
   - El script es idempotente para las tablas, columnas y políticas de este proyecto; puede volver a ejecutarse para aplicar la ampliación de imágenes y del logo.
   - Crea el bucket público `bytech-assets` y políticas para que solo los usuarios administradores puedan subir, reemplazar o borrar imágenes.
4. En **Project Settings → API** (o **Connect**, según la interfaz), copiá la Project URL y la clave pública `anon` o `publishable`.
5. Abrí `js/config.js` y reemplazá `"xx"` en `SUPABASE_ANON_KEY` por esa clave pública real. La URL ya está cargada para el proyecto recibido; verificá que corresponda a tu proyecto.
6. No pegues nunca la clave `service_role`, `secret` ni una clave privada en archivos del sitio.

`js/config.js` contiene también el número de WhatsApp inicial `50660399665`; cambialo si el número de pedidos es otro. Debe ir con código de país y solo números.

## 2. Usuario administrador

Si ya tenés un usuario no hace falta crear otro:

1. Entrá en **Authentication → Users** y localizá el usuario existente.
2. Copiá su UUID/ID.
3. En SQL Editor ejecutá (reemplazando el valor):

```sql
insert into public.admin_users (user_id)
values ('UUID-DEL-USUARIO-ADMIN')
on conflict (user_id) do nothing;
```

Si ya está registrado en `admin_users`, no hagás nada más. El panel solo permite entrar a usuarios que estén en esa tabla.

## 3. Cargar imágenes de productos

1. Abrí `admin.html` e iniciá sesión.
2. En **Agregar producto**, completá los datos.
3. En **Seleccionar imágenes del producto**, elegí una o varias imágenes PNG, JPG/JPEG o WebP.
4. La primera imagen elegida será la portada. Las demás quedan en la galería; en la tienda se pueden recorrer con las flechas sobre la foto.
5. Guardá el producto.

Las imágenes se suben a Supabase Storage, al bucket `bytech-assets`, bajo la carpeta `products/`. No hace falta subirlas a GitHub ni volver a desplegar Netlify cada vez que agregás un producto.

Límites por producto: hasta 8 imágenes, de máximo 8 MB cada una. La carga desde el panel requiere que el usuario esté incluido en `admin_users` y que se haya ejecutado `supabase/schema.sql`.

También podés usar una URL HTTPS en el campo opcional **O pegar URL de imagen** en lugar de seleccionar archivos.

## 4. Cargar o cambiar el logo

1. Desde el panel administrativo, bajá al bloque **Logo de la tienda**.
2. Seleccioná un PNG, JPG/JPEG o WebP de hasta 5 MB. Para fondos oscuros, se recomienda PNG transparente.
3. Revisá la vista previa y presioná **Guardar logo**.

El logo se guarda en Supabase Storage y aparece automáticamente en el encabezado de la tienda, pie de página, panel de administración y favicon del navegador. No hace falta desplegar nuevamente el sitio para cambiarlo.

## 5. Recuperar contraseña

En la pantalla de `admin.html`, usá **¿Olvidaste tu contraseña?**. Para que el enlace de correo funcione, entrá en Supabase → **Authentication → URL Configuration → Redirect URLs** y agregá la dirección exacta:

```text
https://TU-SITIO.netlify.app/admin.html?reset=1
```

Sustituí `TU-SITIO` por el subdominio real de Netlify. También verificá que la URL de tu sitio esté configurada como Site URL si corresponde.

## 6. Publicar en Netlify sin provocar el 404

Este ZIP tiene `index.html` directamente en la raíz. Al subir el contenido de esta carpeta a la raíz del repositorio, configurá Netlify así:

| Campo | Valor |
|---|---|
| Base directory | Vacío |
| Build command | Vacío |
| Publish directory | `.` |
| Package directory | Vacío |

Si el repositorio contiene una carpeta adicional `bytech-store` y subiste esta carpeta dentro de ella, el Publish directory deberá ser `bytech-store`. Lo importante es que `index.html` quede en la raíz efectiva que Netlify publica.

## 7. Funcionamiento de la tienda

- Los productos y el inventario se guardan en Supabase.
- Los visitantes solo ven los productos con estado **Publicado**.
- El carrito y los datos del comprador se conservan localmente en el navegador.
- La compra se prepara para enviarse por WhatsApp; no se registra un pedido ni se descuenta stock automáticamente.
- El logo y las imágenes se almacenan en Supabase Storage.

## 8. Prueba local

No abras los HTML con doble clic. Desde esta carpeta podés ejecutar:

```bash
python -m http.server 5500
```

Y abrir `http://localhost:5500`.
