-- Tiempo real privado: solo cada cuenta (y el admin) puede escuchar y emitir en su canal "acc:<id>".
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'docs') then
    alter publication supabase_realtime add table public.docs;
  end if;
end $$;

drop policy if exists "banquillo: escuchar su canal" on realtime.messages;
drop policy if exists "banquillo: emitir en su canal" on realtime.messages;
create policy "banquillo: escuchar su canal" on realtime.messages for select to authenticated
  using ( realtime.topic() = 'acc:' || (select auth.uid())::text or (select public.is_admin()) );
create policy "banquillo: emitir en su canal" on realtime.messages for insert to authenticated
  with check ( realtime.topic() = 'acc:' || (select auth.uid())::text or (select public.is_admin()) );
