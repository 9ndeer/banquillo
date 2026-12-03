-- Administradores: pueden ver y editar los datos de todas las cuentas y gestionarlas desde Ajustes › Cuentas.
create table if not exists public.admins (
  user_id uuid primary key references auth.users on delete cascade
);
alter table public.admins enable row level security;
drop policy if exists "admins: ver si soy admin" on public.admins;
create policy "admins: ver si soy admin" on public.admins for select to authenticated using (user_id = (select auth.uid()));
grant select on table public.admins to authenticated;
grant all on table public.admins to service_role;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "docs: admin lee" on public.docs;
drop policy if exists "docs: admin crea" on public.docs;
drop policy if exists "docs: admin cambia" on public.docs;
drop policy if exists "docs: admin borra" on public.docs;
create policy "docs: admin lee" on public.docs for select to authenticated using ((select public.is_admin()));
create policy "docs: admin crea" on public.docs for insert to authenticated with check ((select public.is_admin()));
create policy "docs: admin cambia" on public.docs for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "docs: admin borra" on public.docs for delete to authenticated using ((select public.is_admin()));

-- La cuenta de Ander es la administradora.
insert into public.admins (user_id)
select id from auth.users
where email = 'ander@usuarios.banquillo.app' or lower(raw_user_meta_data->>'usuario') = 'ander'
on conflict do nothing;

select u.email from public.admins a join auth.users u on u.id = a.user_id;
