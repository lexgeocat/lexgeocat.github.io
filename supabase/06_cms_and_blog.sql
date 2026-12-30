-- ═══════════════════════════════════════════════════════════════
-- LEXGEOCAT — 06. CMS Integral, Profesionales y Blog Propio
-- Requiere: 00_extensions_and_helpers.sql y 05_security_hardening.sql
-- Idempotente: seguro para ejecutar sobre la base existente.
-- ═══════════════════════════════════════════════════════════════

-- ── 1. Configuración Global del Sitio (singleton id = 'default') ──
create table if not exists site_config (
  id                      text primary key default 'default' check (id = 'default'),
  name                    text not null default 'LexGeoCat',
  tagline                 text not null default 'Derecho · Catastro · Geomática · Software',
  email                   text not null default 'lexgeocat@gmail.com',
  whatsapp                text not null default '+59168012246',
  whatsapp_number         text not null default '59168012246',
  location                text not null default 'La Paz - Bolivia',
  founder                 text not null default 'Cristian Brayan Ruiz Quiroga',
  rnt                     text not null default '970285',
  rpa                     text not null default '13437938CBRQ',
  footer_desc             text not null default 'Consultoría profesional en derecho territorial, catastro, geomática y tecnología aplicada al territorio boliviano.',
  footer_copyright        text not null default '© LexGeoCat 17/02/2020 — Todos los derechos reservados - It''s for you ADZC',
  social                  jsonb not null default '{"facebook":"https://www.facebook.com/CrisCat17","linkedin":"","youtube":"https://www.youtube.com/@lexgeocat","whatsapp":"https://wa.me/59168012246"}'::jsonb,
  iuriscore               jsonb not null default '{"home":"https://iuriscore.1702.workers.dev/","webApp":"https://legal-hub.1702.workers.dev","api":"https://iuriscore.1702.workers.dev","comprar":"https://iuriscore.1702.workers.dev/licencias","descargar":"https://iuriscore.1702.workers.dev/descargar","guias":"https://iuriscore.1702.workers.dev/guias","privacidad":"https://iuriscore.1702.workers.dev/privacidad","terminos":"https://iuriscore.1702.workers.dev/terminos"}'::jsonb,
  nav_items               jsonb not null default '[]'::jsonb check (jsonb_typeof(nav_items) = 'array'),
  home_sections           jsonb not null default '{}'::jsonb check (jsonb_typeof(home_sections) = 'object'),
  comentarios_habilitados boolean not null default true,
  legal_privacidad_html   text,
  legal_terminos_html     text,
  updated_at              timestamptz not null default now()
);

drop trigger if exists trg_site_config_updated_at on site_config;
create trigger trg_site_config_updated_at
  before update on site_config
  for each row execute function set_updated_at();

alter table site_config enable row level security;

drop policy if exists "site_config_select_public" on site_config;
create policy "site_config_select_public"
  on site_config for select using (true);

drop policy if exists "site_config_write_admin" on site_config;
create policy "site_config_write_admin"
  on site_config for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

insert into site_config (id) values ('default') on conflict (id) do nothing;

-- ── 2. Páginas Personalizadas (/p/:slug) ────────────────────────
create table if not exists site_pages (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  titulo            text not null check (btrim(titulo) <> ''),
  subtitulo         text,
  badge             text default 'Página',
  icono             text default 'fa-file-lines',
  meta_description  text,
  contenido_html    text not null default '',
  mostrar_en_menu   boolean not null default false,
  orden             integer not null default 0,
  activo            boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

drop trigger if exists trg_site_pages_updated_at on site_pages;
create trigger trg_site_pages_updated_at
  before update on site_pages
  for each row execute function set_updated_at();

alter table site_pages enable row level security;

drop policy if exists "site_pages_select_public" on site_pages;
create policy "site_pages_select_public"
  on site_pages for select
  using (activo = true or public.is_admin());

drop policy if exists "site_pages_write_admin" on site_pages;
create policy "site_pages_write_admin"
  on site_pages for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create index if not exists idx_site_pages_activo on site_pages(activo, orden);

-- ── 3. Especialidades / Áreas Administrables ────────────────────
create table if not exists especialidades (
  slug              text primary key,
  route_path        text not null,
  icon              text not null default 'fa-layer-group',
  label             text not null default 'Especialidad',
  titulo            text not null check (btrim(titulo) <> ''),
  descripcion       text not null default '',
  intro_html        text not null default '',
  features          jsonb not null default '[]'::jsonb check (jsonb_typeof(features) = 'array'),
  blog_category     text not null default '',
  badge_cls         text not null default 'def',
  blog_cta          text not null default '',
  orden             integer not null default 0,
  activo            boolean not null default true,
  updated_at        timestamptz not null default now()
);

drop trigger if exists trg_especialidades_updated_at on especialidades;
create trigger trg_especialidades_updated_at
  before update on especialidades
  for each row execute function set_updated_at();

alter table especialidades enable row level security;

drop policy if exists "especialidades_select_public" on especialidades;
create policy "especialidades_select_public"
  on especialidades for select
  using (activo = true or public.is_admin());

drop policy if exists "especialidades_write_admin" on especialidades;
create policy "especialidades_write_admin"
  on especialidades for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create index if not exists idx_especialidades_orden on especialidades(activo, orden);

-- ── 4. Profesionales por Especialidad ───────────────────────────
create table if not exists profesionales (
  id                uuid primary key default gen_random_uuid(),
  nombre            text not null check (btrim(nombre) <> ''),
  cargo             text not null default '',
  especialidad_slug text not null default 'derecho',
  es_fundador       boolean not null default false,
  foto_url          text,
  foto_path         text,
  titulos           text[] not null default '{}',
  registros         text[] not null default '{}',
  bio               text not null default '',
  email             text,
  whatsapp          text,
  redes             jsonb not null default '{}'::jsonb check (jsonb_typeof(redes) = 'object'),
  orden             integer not null default 0,
  activo            boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

drop trigger if exists trg_profesionales_updated_at on profesionales;
create trigger trg_profesionales_updated_at
  before update on profesionales
  for each row execute function set_updated_at();

alter table profesionales enable row level security;

drop policy if exists "profesionales_select_public" on profesionales;
create policy "profesionales_select_public"
  on profesionales for select
  using (activo = true or public.is_admin());

drop policy if exists "profesionales_write_admin" on profesionales;
create policy "profesionales_write_admin"
  on profesionales for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create index if not exists idx_profesionales_esp on profesionales(especialidad_slug, activo, orden);

-- Semilla inicial del fundador (solo si la tabla está vacía)
insert into profesionales (
  nombre, cargo, especialidad_slug, es_fundador, titulos, registros, bio, email, whatsapp, orden, activo
)
select
  'Cristian Brayan Ruiz Quiroga',
  'Fundador y Director Técnico-Jurídico',
  'derecho',
  true,
  array['T.U.S. en Catastro y Ordenamiento Territorial — UMSA', 'Licenciado en Derecho — UPEA'],
  array['R.P.A. 13437938CBRQ', 'R.N.T. 970285'],
  'Abogado y Técnico en Catastro y Ordenamiento Territorial con práctica multidisciplinaria en derecho territorial, catastro multifinalitario, geodesia, geomática y desarrollo de software jurídico-geoespacial en Bolivia.',
  'lexgeocat@gmail.com',
  '59168012246',
  1,
  true
where not exists (select 1 from profesionales);

-- ── 5. Blog Propio: Artículos (blog_posts) ──────────────────────
create table if not exists blog_posts (
  id                   uuid primary key default gen_random_uuid(),
  slug                 text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  titulo               text not null check (btrim(titulo) <> ''),
  resumen              text not null default '',
  contenido_html       text not null default '',
  portada_url          text,
  portada_path         text,
  categoria            text not null default 'Derecho',
  etiquetas            text[] not null default '{}',
  autor_id             uuid references profesionales(id) on delete set null,
  autor_nombre         text not null default 'Cristian Brayan Ruiz Quiroga',
  estado               text not null default 'borrador' check (estado in ('borrador', 'publicado')),
  destacado            boolean not null default false,
  permitir_comentarios boolean not null default true,
  tiempo_lectura_min   integer not null default 3 check (tiempo_lectura_min >= 1),
  vistas               integer not null default 0 check (vistas >= 0),
  publicado_en         timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

drop trigger if exists trg_blog_posts_updated_at on blog_posts;
create trigger trg_blog_posts_updated_at
  before update on blog_posts
  for each row execute function set_updated_at();

alter table blog_posts enable row level security;

drop policy if exists "blog_posts_select_public" on blog_posts;
create policy "blog_posts_select_public"
  on blog_posts for select
  using (estado = 'publicado' or public.is_admin());

drop policy if exists "blog_posts_write_admin" on blog_posts;
create policy "blog_posts_write_admin"
  on blog_posts for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create index if not exists idx_blog_posts_estado_pub on blog_posts(estado, publicado_en desc);
create index if not exists idx_blog_posts_categoria on blog_posts(categoria);
create index if not exists idx_blog_posts_etiquetas on blog_posts using gin(etiquetas);

-- RPC segura para incrementar vistas de un artículo publicado
create or replace function public.increment_blog_post_view(p_slug text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update blog_posts
  set vistas = vistas + 1
  where slug = p_slug and estado = 'publicado';
end;
$$;

grant execute on function public.increment_blog_post_view(text) to anon, authenticated;

-- ── 6. Blog Propio: Comentarios Moderados (blog_comentarios) ────
create table if not exists blog_comentarios (
  id              uuid primary key default gen_random_uuid(),
  post_id         uuid not null references blog_posts(id) on delete cascade,
  autor_nombre    text not null check (char_length(btrim(autor_nombre)) between 2 and 80),
  autor_email     text check (autor_email is null or char_length(autor_email) <= 120),
  contenido       text not null check (char_length(btrim(contenido)) between 3 and 2000),
  respuesta_admin text,
  estado          text not null default 'pendiente' check (estado in ('pendiente', 'aprobado', 'oculto')),
  created_at      timestamptz not null default now()
);

alter table blog_comentarios enable row level security;

drop policy if exists "blog_comentarios_select_public" on blog_comentarios;
create policy "blog_comentarios_select_public"
  on blog_comentarios for select
  using (estado = 'aprobado' or public.is_admin());

drop policy if exists "blog_comentarios_insert_public" on blog_comentarios;
create policy "blog_comentarios_insert_public"
  on blog_comentarios for insert
  with check (
    estado = 'pendiente'
    and respuesta_admin is null
    and exists (
      select 1 from blog_posts bp
      where bp.id = post_id and bp.estado = 'publicado' and bp.permitir_comentarios = true
    )
  );

drop policy if exists "blog_comentarios_update_admin" on blog_comentarios;
create policy "blog_comentarios_update_admin"
  on blog_comentarios for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "blog_comentarios_delete_admin" on blog_comentarios;
create policy "blog_comentarios_delete_admin"
  on blog_comentarios for delete to authenticated
  using (public.is_admin());

create index if not exists idx_blog_comentarios_post on blog_comentarios(post_id, estado, created_at desc);
create index if not exists idx_blog_comentarios_estado on blog_comentarios(estado, created_at desc);

-- ── 7. Storage: bucket público site-media (WebP instantáneo) ────
insert into storage.buckets (id, name, public)
values ('site-media', 'site-media', true)
on conflict (id) do nothing;

drop policy if exists "site-media_select_public" on storage.objects;
create policy "site-media_select_public"
  on storage.objects for select
  using (bucket_id = 'site-media');

drop policy if exists "site-media_insert_admin" on storage.objects;
create policy "site-media_insert_admin"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'site-media' and public.is_admin());

drop policy if exists "site-media_update_admin" on storage.objects;
create policy "site-media_update_admin"
  on storage.objects for update to authenticated
  using (bucket_id = 'site-media' and public.is_admin())
  with check (bucket_id = 'site-media' and public.is_admin());

drop policy if exists "site-media_delete_admin" on storage.objects;
create policy "site-media_delete_admin"
  on storage.objects for delete to authenticated
  using (bucket_id = 'site-media' and public.is_admin());
