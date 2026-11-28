-- Dicehall · Panel del DM (paso 5.3).
-- Pegar completo en Supabase → SQL Editor → New query → Run. Se puede ejecutar más de una vez.

-- Ayudantes: ¿quien llama es el DM de esta sala / de la sala donde juega este personaje?
create or replace function public.es_dm_de_sala(p_campaign uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from campaigns where id = p_campaign and dm_id = auth.uid());
$$;

create or replace function public.es_dm_del_personaje(p_character uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from campaign_members m
    join campaigns c on c.id = m.campaign_id
    where m.character_id = p_character and c.dm_id = auth.uid()
  );
$$;

revoke all on function public.es_dm_de_sala(uuid) from public, anon;
revoke all on function public.es_dm_del_personaje(uuid) from public, anon;
grant execute on function public.es_dm_de_sala(uuid) to authenticated;
grant execute on function public.es_dm_del_personaje(uuid) to authenticated;

-- 1) El DM puede VER (no editar) las hojas de los personajes que juegan en su sala.
drop policy if exists "dm_ve_personajes_de_su_sala" on public.characters;
create policy "dm_ve_personajes_de_su_sala" on public.characters
  for select to authenticated
  using (public.es_dm_del_personaje(id));

-- Cambios de las hojas en tiempo real (para ver la vida de todos al momento).
-- Realtime respeta RLS: cada uno solo recibe las hojas que puede ver.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'characters'
  ) then
    alter publication supabase_realtime add table public.characters;
  end if;
end;
$$;

-- 2) Tiradas secretas: solo las ven quien tira y el DM de la sala.
alter table public.rolls add column if not exists secret boolean not null default false;

-- "restrictive" se suma a las reglas que ya existen: además de poder ver la tirada,
-- si es secreta tienes que ser quien tiró o el DM.
drop policy if exists "tiradas_secretas" on public.rolls;
create policy "tiradas_secretas" on public.rolls
  as restrictive
  for select to authenticated
  using (not secret or user_id = auth.uid() or public.es_dm_de_sala(campaign_id));

grant select, insert on public.rolls to authenticated;

-- 3) Regenerar el código de la sala (por ejemplo después de expulsar a alguien).
create or replace function public.dm_regenerar_codigo(p_campaign uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_codigo text;
  v_letras text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- sin 0/O ni 1/I para no confundirse
  i int;
begin
  if not es_dm_de_sala(p_campaign) then raise exception 'Solo el DM de la sala puede hacer esto'; end if;
  loop
    v_codigo := '';
    for i in 1..6 loop
      v_codigo := v_codigo || substr(v_letras, 1 + floor(random() * length(v_letras))::int, 1);
    end loop;
    exit when not exists (select 1 from campaigns where code = v_codigo);
  end loop;
  update campaigns set code = v_codigo where id = p_campaign;
  return v_codigo;
end;
$$;

-- 4) Expulsar a un jugador de la sala.
create or replace function public.dm_expulsar(p_campaign uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not es_dm_de_sala(p_campaign) then raise exception 'Solo el DM de la sala puede hacer esto'; end if;
  if p_user = auth.uid() then raise exception 'No puedes expulsarte a ti mismo'; end if;
  delete from campaign_members where campaign_id = p_campaign and user_id = p_user;
end;
$$;

revoke all on function public.dm_regenerar_codigo(uuid) from public, anon;
revoke all on function public.dm_expulsar(uuid, uuid) from public, anon;
grant execute on function public.dm_regenerar_codigo(uuid) to authenticated;
grant execute on function public.dm_expulsar(uuid, uuid) to authenticated;

-- Comprobación: deben salir 2 filas (dm_ve_personajes_de_su_sala y tiradas_secretas).
select policyname from pg_policies
where policyname in ('dm_ve_personajes_de_su_sala', 'tiradas_secretas')
order by policyname;
