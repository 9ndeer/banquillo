-- Banquillo: tablas y seguridad. Pégalo entero en Supabase › SQL Editor › New query › Run.

-- Datos de cada entrenador (jugadores, partidos, entrenos, liga, actas...). Un documento JSON por fila.
create table if not exists public.docs (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id         text not null,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.docs enable row level security;

drop policy if exists "docs_select_own" on public.docs;
drop policy if exists "docs_insert_own" on public.docs;
drop policy if exists "docs_update_own" on public.docs;
drop policy if exists "docs_delete_own" on public.docs;
create policy "docs_select_own" on public.docs for select to authenticated using (user_id = (select auth.uid()));
create policy "docs_insert_own" on public.docs for insert to authenticated with check (user_id = (select auth.uid()));
create policy "docs_update_own" on public.docs for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "docs_delete_own" on public.docs for delete to authenticated using (user_id = (select auth.uid()));

-- Cambios en tiempo real (si abres la app en el PC y en el móvil a la vez).
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;

-- Caché compartida de páginas de la FVF. Solo la usa el servidor (clave secreta): sin políticas = nadie más entra.
create table if not exists public.fvf_cache (
  url        text primary key,
  html       text not null,
  code       int  not null default 200,
  fetched_at timestamptz not null default now()
);
alter table public.fvf_cache enable row level security;

-- Permisos: los proyectos nuevos de Supabase no dan acceso automático a las tablas creadas por SQL.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on table public.docs to authenticated;
grant all on table public.docs to service_role;
grant all on table public.fvf_cache to service_role;

-- Administradores: ver supabase/admin.sql
-- Tiempo real: ver supabase/realtime.sql
