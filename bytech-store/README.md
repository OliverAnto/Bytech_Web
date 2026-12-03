# Bytech Costa Rica — tienda online

Primera versión de una tienda estática con catálogo conectado a Supabase, carrito persistente en el navegador y cierre de compra por WhatsApp.

## Qué incluye

- `index.html`: tienda pública, filtros, catálogo y carrito lateral.
- `admin.html`: acceso privado y administración de productos/inventario.
- `js/config.js`: URL y clave pública de Supabase, número de WhatsApp y nombre de la tienda.
- `supabase/schema.sql`: tablas, permisos y políticas RLS.
- `css/styles.css`: diseño responsive oscuro/tecnológico.

No incluye pasarela de pago ni registro de pedidos. Al finalizar, el sitio abre WhatsApp con el resumen del pedido. El inventario se cambia manualmente desde el panel administrativo.

## 1. Crear Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com/).
2. Abre **SQL Editor** en el panel de Supabase.
3. Copia y ejecuta el contenido completo de `supabase/schema.sql`.
4. En **Project Settings / API** (o Connect, según el panel), copia la Project URL y la clave pública `anon` o `publishable`.
5. Abre `js/config.js` y reemplaza:
   - `PEGA_AQUI_LA_URL_DEL_PROYECTO`
   - `PEGA_AQUI_LA_CLAVE_PUBLICABLE_O_ANON`
6. Revisa `WHATSAPP_NUMBER`. Está configurado inicialmente con `50660399665`; cámbialo si corresponde. Debe escribirse con código de país y solo números.

**Seguridad:** la clave pública/anon está diseñada para el navegador y solo es segura con RLS correctamente configurado. Nunca copies una clave `service_role`, `secret` o privada en `config.js`, HTML, JavaScript o GitHub.

## 2. Crear el usuario administrador

1. En Supabase abre **Authentication / Users**.
2. Crea un usuario con el correo y contraseña del administrador. No hace falta habilitar registro público.
3. Copia el UUID/ID de ese usuario.
4. En SQL Editor ejecuta, sustituyendo el UUID:

```sql
insert into public.admin_users (user_id)
values ('UUID-DEL-USUARIO-ADMIN');
```

5. Abre `admin.html`, inicia sesión y prueba agregar un producto.

La tabla `admin_users` es la lista de administradores autorizados. No agregues usuarios desconocidos.

## 3. Agregar imágenes

El campo **Ruta o URL de imagen** acepta una URL HTTPS completa o una ruta relativa al sitio. Por ejemplo:

```text
aud/kz-libra/kz-libra1.png
```

En ese caso coloca el archivo en `aud/kz-libra/kz-libra1.png` dentro del proyecto. También puedes usar una URL pública HTTPS. La base de datos solo almacena la ruta, no sube imágenes.

## 4. Probar localmente

No abras los archivos con doble clic. Usa un servidor local, por ejemplo con VS Code y la extensión **Live Server**, o ejecuta desde la carpeta del proyecto:

```bash
python -m http.server 5500
```

Después abre `http://localhost:5500`.

## 5. Publicar con GitHub y Netlify

1. Crea un repositorio en GitHub y sube el contenido de esta carpeta.
2. En Netlify selecciona **Add new project / Import an existing project** y conecta el repositorio de GitHub.
3. Para esta versión estática deja el comando de build vacío y usa `.` como directorio de publicación (publish directory).
4. Publica el sitio. Netlify volverá a desplegar cuando subas cambios al repositorio.

Los productos, precios y existencias se guardan en Supabase: no necesitan un nuevo deploy. Solo se publica de nuevo cuando cambias el código, diseño o imágenes incluidas en el repositorio.

## 6. Comportamiento del carrito

- El carrito y los datos del comprador se guardan en `localStorage` del navegador.
- El botón de compra genera un resumen con productos, cantidades y total estimado y lo abre en WhatsApp.
- El pedido no queda registrado en Supabase.
- El stock no se descuenta automáticamente: como no existe un registro de pedidos/confirmaciones, debes actualizar el inventario manualmente cuando confirmes una venta.
- El precio mostrado es un total estimado; disponibilidad, entrega y forma de pago se confirman por WhatsApp.
