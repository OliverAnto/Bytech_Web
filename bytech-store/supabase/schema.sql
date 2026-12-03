-- BYTECH COSTA RICA — esquema inicial para Supabase
-- Ejecutar completo una sola vez desde Supabase > SQL Editor.
-- No crea ni registra pedidos: el cierre de compra será por WhatsApp.

create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  brand text not null,
  category text not null,
  price numeric(12,2) not null default 0 check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  status text not null default 'active' check (status in ('active', 'inactive')),
  badge text not null default '',
  subtitle text not null default '',
  description text not null default '',
  image text not null default '',
  gallery_base text not null default '',
  whatsapp_text text not null default '',
  features jsonb not null default '[]'::jsonb check (jsonb_typeof(features) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_status_idx on public.products (status);
create index if not exists products_category_idx on public.products (category);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Comprueba si el usuario autenticado está incluido en admin_users.
-- SECURITY DEFINER evita recursión de políticas al consultar admin_users.
create or replace function public.is_bytech_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users as a
    where a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_bytech_admin() from public;
grant execute on function public.is_bytech_admin() to anon, authenticated;

-- Actualiza updated_at automáticamente al modificar un producto.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

-- Activar RLS y asignar permisos explícitos.
alter table public.products enable row level security;
alter table public.admin_users enable row level security;

revoke all on table public.products from anon, authenticated;
revoke all on table public.admin_users from anon, authenticated;

grant select on table public.products to anon, authenticated;
grant insert, update, delete on table public.products to authenticated;
grant select on table public.admin_users to authenticated;

-- Visitantes: solo leen productos activos. Administradores: pueden leer todo.
drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
on public.products
for select
to anon, authenticated
using (status = 'active' or (select public.is_bytech_admin()));

-- Solo usuarios incluidos en admin_users pueden crear, editar o eliminar productos.
drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products"
on public.products
for insert
to authenticated
with check ((select public.is_bytech_admin()));

drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products"
on public.products
for update
to authenticated
using ((select public.is_bytech_admin()))
with check ((select public.is_bytech_admin()));

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products"
on public.products
for delete
to authenticated
using ((select public.is_bytech_admin()));

-- Un administrador solo puede consultar su propio registro de autorización.
drop policy if exists "Admins can read own membership" on public.admin_users;
create policy "Admins can read own membership"
on public.admin_users
for select
to authenticated
using (user_id = (select auth.uid()));

-- IMPORTANTE: no se habilitan políticas de registro público ni tabla de pedidos.
-- Después de crear el usuario en Authentication > Users, agrega su UUID así:
-- insert into public.admin_users (user_id) values ('UUID-DEL-USUARIO-ADMIN');
