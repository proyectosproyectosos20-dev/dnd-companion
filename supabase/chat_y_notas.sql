-- Dicehall · Chat de la sala y notas de sesión (paso 5.5).
-- Necesita haber ejecutado antes supabase/panel_dm.sql (usa es_dm_de_sala).
-- Pegar completo en Supabase → SQL Editor → New query → Run. Se puede ejecutar más de una vez.

-- 1) Mensajes del chat de cada sala.
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 60),
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists messages_sala_fecha on public.messages (campaign_id, created_at desc);

alter table public.messages enable row level security;
grant select, insert, delete on public.messages to authenticated;
revoke all on public.messages from anon;

-- ¿Es quien llama DM o miembro de esta sala?
create or replace function public.esta_en_sala(p_campaign uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from campaigns where id = p_campaign and dm_id = auth.uid())
      or exists (select 1 from campaign_members where campaign_id = p_campaign and user_id = auth.uid());
$$;
revoke all on function public.esta_en_sala(uuid) from public, anon;
grant execute on function public.esta_en_sala(uuid) to authenticated;

drop policy if exists "mensajes_ver" on public.messages;
create policy "mensajes_ver" on public.messages
  for select to authenticated using (public.esta_en_sala(campaign_id));

drop policy if exists "mensajes_escribir" on public.messages;
create policy "mensajes_escribir" on public.messages
  for insert to authenticated with check (user_id = auth.uid() and public.esta_en_sala(campaign_id));

-- Cada uno borra sus mensajes; el DM puede borrar cualquiera de su sala.
drop policy if exists "mensajes_borrar" on public.messages;
create policy "mensajes_borrar" on public.messages
  for delete to authenticated using (user_id = auth.uid() or public.es_dm_de_sala(campaign_id));

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;

-- 2) Notas de sesión: las escribe el DM (las reglas de la tabla ya solo le dejan editar a él)
--    y las leen todos los de la sala. Llegan en vivo porque campaigns ya está en Realtime.
alter table public.campaigns add column if not exists notas text not null default '';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'campaigns_notas_largo') then
    alter table public.campaigns add constraint campaigns_notas_largo check (char_length(notas) <= 10000);
  end if;
end;
$$;
grant select (notas), update (notas) on public.campaigns to authenticated;

-- Comprobación: debe salir 1 fila con "messages" y otra con "notas".
select 'messages' as listo from pg_tables where schemaname = 'public' and tablename = 'messages'
union all
select 'notas' from information_schema.columns where table_schema = 'public' and table_name = 'campaigns' and column_name = 'notas';
