-- Dicehall · Salas, parte 2
-- Pegar completo en Supabase → SQL Editor → New query → Run.
-- Se puede ejecutar más de una vez sin problema.

-- 1) Lista de la sala: nombres visibles y personaje elegido de cada jugador.
--    Solo la pueden pedir el DM o los miembros de esa sala.
create or replace function public.campaign_roster(p_campaign uuid)
returns table (
  user_id uuid,
  display_name text,
  is_dm boolean,
  character_id uuid,
  character_name text,
  character_race text,
  character_class text,
  character_level int
)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  if auth.uid() is null or not exists (
    select 1 from campaigns c
    where c.id = p_campaign
      and (c.dm_id = auth.uid()
           or exists (select 1 from campaign_members m
                      where m.campaign_id = c.id and m.user_id = auth.uid()))
  ) then
    raise exception 'No perteneces a esta sala';
  end if;

  return query
  select c.dm_id, p.display_name::text, true,
         null::uuid, null::text, null::text, null::text, null::int
  from campaigns c
  left join profiles p on p.id = c.dm_id
  where c.id = p_campaign
  union all
  select m.user_id, p.display_name::text, false,
         ch.id, ch.name::text, ch.race::text, ch.class::text, ch.level::int
  from campaign_members m
  join campaigns c on c.id = m.campaign_id
  left join profiles p on p.id = m.user_id
  left join characters ch on ch.id = m.character_id
  where m.campaign_id = p_campaign
    and m.user_id <> c.dm_id;
end;
$$;

revoke all on function public.campaign_roster(uuid) from public, anon;
grant execute on function public.campaign_roster(uuid) to authenticated;

-- 2) En una sala solo puedes elegir un personaje que sea tuyo.
create or replace function public.check_member_character()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.character_id is not null and not exists (
    select 1 from characters
    where id = new.character_id and owner_id = new.user_id
  ) then
    raise exception 'Ese personaje no es tuyo';
  end if;
  return new;
end;
$$;

revoke all on function public.check_member_character() from public, anon, authenticated;

drop trigger if exists member_character_owner on public.campaign_members;
create trigger member_character_owner
  before insert or update of character_id on public.campaign_members
  for each row execute function public.check_member_character();

-- Comprobación: debe salir 1 fila con campaign_roster.
select proname from pg_proc where proname = 'campaign_roster';
