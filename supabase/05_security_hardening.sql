-- ═══════════════════════════════════════════════════════════════
-- LEXGEOCAT — 05. Endurecimiento de seguridad (RLS + Rol Admin)
-- Idempotente: seguro para ejecutar sobre una base existente.
--
-- IMPORTANTE: Antes o inmediatamente después de ejecutar este script,
-- asigna el rol admin a tu cuenta en el SQL Editor de Supabase:
--
--   update auth.users
--   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
--   where email = 'tu-correo@ejemplo.com';
--
-- ═══════════════════════════════════════════════════════════════

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

comment on function public.is_admin() is 'Devuelve true únicamente si el JWT contiene app_metadata.role = admin.';

-- ── 1. servicios ────────────────────────────────────────────────
drop policy if exists "servicios_select_public" on servicios;
create policy "servicios_select_public"
  on servicios for select
  using (activo = true or public.is_admin());

drop policy if exists "servicios_write_auth" on servicios;
create policy "servicios_write_auth"
  on servicios for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ── 2. factores_precio ──────────────────────────────────────────
drop policy if exists "factores_precio_select_public" on factores_precio;
create policy "factores_precio_select_public"
  on factores_precio for select
  using (activo = true or public.is_admin());

drop policy if exists "factores_precio_write_auth" on factores_precio;
create policy "factores_precio_write_auth"
  on factores_precio for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ── 3. cotizaciones ─────────────────────────────────────────────
alter table cotizaciones
  drop constraint if exists cotizaciones_nota_len_ck,
  add constraint cotizaciones_nota_len_ck check (char_length(nota) <= 2000);

alter table cotizaciones
  drop constraint if exists cotizaciones_detalles_size_ck,
  add constraint cotizaciones_detalles_size_ck check (pg_column_size(detalles) <= 16384);

drop policy if exists "cotizaciones_select_auth" on cotizaciones;
create policy "cotizaciones_select_auth"
  on cotizaciones for select
  to authenticated
  using (public.is_admin());

drop policy if exists "cotizaciones_update_auth" on cotizaciones;
create policy "cotizaciones_update_auth"
  on cotizaciones for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "cotizaciones_delete_auth" on cotizaciones;
create policy "cotizaciones_delete_auth"
  on cotizaciones for delete
  to authenticated
  using (public.is_admin());

-- ── 4. normativa_grupos ─────────────────────────────────────────
drop policy if exists "normativa_grupos_select_public" on normativa_grupos;
create policy "normativa_grupos_select_public"
  on normativa_grupos for select
  using (true);

drop policy if exists "normativa_grupos_write_auth" on normativa_grupos;
create policy "normativa_grupos_write_auth"
  on normativa_grupos for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ── 5. normativa_tipos ──────────────────────────────────────────
drop policy if exists "normativa_tipos_select_public" on normativa_tipos;
create policy "normativa_tipos_select_public"
  on normativa_tipos for select
  using (activo = true or public.is_admin());

drop policy if exists "normativa_tipos_write_auth" on normativa_tipos;
create policy "normativa_tipos_write_auth"
  on normativa_tipos for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ── 6. normativa ────────────────────────────────────────────────
drop policy if exists "normativa_select_all" on normativa;
drop policy if exists "normativa_select_public" on normativa;
create policy "normativa_select_public"
  on normativa for select
  using (activo = true or public.is_admin());

drop policy if exists "normativa_insert_auth" on normativa;
create policy "normativa_insert_auth"
  on normativa for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "normativa_update_auth" on normativa;
create policy "normativa_update_auth"
  on normativa for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "normativa_delete_auth" on normativa;
create policy "normativa_delete_auth"
  on normativa for delete
  to authenticated
  using (public.is_admin());

-- ── 7. Storage: normativa-pdfs ──────────────────────────────────
drop policy if exists "normativa-pdfs_insert_auth" on storage.objects;
create policy "normativa-pdfs_insert_auth"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'normativa-pdfs' and public.is_admin());

drop policy if exists "normativa-pdfs_update_auth" on storage.objects;
create policy "normativa-pdfs_update_auth"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'normativa-pdfs' and public.is_admin())
  with check (bucket_id = 'normativa-pdfs' and public.is_admin());

drop policy if exists "normativa-pdfs_delete_auth" on storage.objects;
create policy "normativa-pdfs_delete_auth"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'normativa-pdfs' and public.is_admin());

-- Asignación inicial de rol admin (descomentar y reemplazar email):
-- update auth.users
-- set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
-- where email = 'lexgeocat@gmail.com';
