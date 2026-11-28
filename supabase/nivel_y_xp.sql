-- Dicehall · Nivel y XP solo los controla el DM (paso 5.1).
-- Pegar completo en Supabase → SQL Editor → New query → Run. Se puede ejecutar más de una vez.

-- 1) Nivel según la XP (tabla oficial del SRD). Devuelve 1..20.
create or replace function public.nivel_por_xp(p_xp int)
returns int
language sql
immutable
set search_path = public
as $$
  select count(*)::int
  from unnest(array[0,300,900,2700,6500,14000,23000,34000,48000,64000,
                    85000,100000,120000,140000,165000,195000,225000,265000,305000,355000]) as t(x)
  where coalesce(p_xp, 0) >= x;
$$;

-- XP mínima para un nivel (1..20).
create or replace function public.xp_de_nivel(p_nivel int)
returns int
language sql
immutable
set search_path = public
as $$
  select (array[0,300,900,2700,6500,14000,23000,34000,48000,64000,
                85000,100000,120000,140000,165000,195000,225000,265000,305000,355000])[greatest(1, least(20, p_nivel))];
$$;

-- 2) Guardián: el dueño no puede cambiar su nivel ni su XP.
--    Al crear un personaje, siempre empieza en nivel 1 con 0 XP.
--    Solo las funciones del DM de abajo (o el SQL Editor) pueden cambiarlos.
create or replace function public.proteger_nivel_xp()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- Sin usuario = SQL Editor o tareas del servidor: se permite (para arreglos a mano).
  if auth.uid() is null then return new; end if;
  -- Permiso temporal que activan dm_dar_xp y dm_cambiar_nivel dentro de su propia transacción.
  if current_setting('dicehall.dm_ok', true) = 'si' then return new; end if;

  if tg_op = 'INSERT' then
    new.level := 1;
    new.experience := 0;
  elsif new.level is distinct from old.level or new.experience is distinct from old.experience then
    raise exception 'Solo el DM de una sala puede cambiar el nivel o la experiencia';
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_nivel_xp on public.characters;
create trigger proteger_nivel_xp
  before insert or update of level, experience on public.characters
  for each row execute function public.proteger_nivel_xp();

-- Comprueba que quien llama es el DM de la sala y que el personaje juega en ella.
create or replace function public.dm_comprobar(p_campaign uuid, p_character uuid)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare v_modo text;
begin
  select progress_mode into v_modo from campaigns where id = p_campaign and dm_id = auth.uid();
  if v_modo is null then raise exception 'Solo el DM de la sala puede hacer esto'; end if;
  if not exists (select 1 from campaign_members where campaign_id = p_campaign and character_id = p_character) then
    raise exception 'Ese personaje no está en esta sala';
  end if;
  return v_modo;
end;
$$;

-- 3) El DM da (o quita, con número negativo) XP. El nivel sigue la tabla oficial.
create or replace function public.dm_dar_xp(p_campaign uuid, p_character uuid, p_xp int)
returns table (nivel int, experiencia int, nivel_anterior int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_modo text;
  v_nivel int;
  v_xp int;
  v_nuevo int;
begin
  v_modo := dm_comprobar(p_campaign, p_character);
  if v_modo <> 'xp' then raise exception 'Esta sala avanza por hitos: sube el nivel directamente'; end if;
  if p_xp is null or abs(p_xp) > 400000 then raise exception 'Cantidad de XP no válida'; end if;

  select c.level, c.experience into v_nivel, v_xp from characters c where c.id = p_character;
  v_xp := greatest(0, least(999999, coalesce(v_xp, 0) + p_xp));
  -- Al dar XP nunca se baja de nivel; al quitarla (corrección) el nivel vuelve a seguir la tabla.
  v_nuevo := case when p_xp >= 0 then greatest(v_nivel, nivel_por_xp(v_xp)) else nivel_por_xp(v_xp) end;

  perform set_config('dicehall.dm_ok', 'si', true);
  update characters c set experience = v_xp, level = v_nuevo where c.id = p_character;
  perform set_config('dicehall.dm_ok', '', true);

  return query select v_nuevo, v_xp, v_nivel;
end;
$$;

-- 4) El DM sube o baja niveles (avance por hitos; también sirve para corregir).
--    En una sala por XP, la XP se ajusta para que cuadre con el nuevo nivel.
create or replace function public.dm_cambiar_nivel(p_campaign uuid, p_character uuid, p_cambio int)
returns table (nivel int, experiencia int, nivel_anterior int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_modo text;
  v_nivel int;
  v_xp int;
  v_nuevo int;
begin
  v_modo := dm_comprobar(p_campaign, p_character);
  select c.level, c.experience into v_nivel, v_xp from characters c where c.id = p_character;
  v_nuevo := greatest(1, least(20, v_nivel + coalesce(p_cambio, 0)));
  if v_modo = 'xp' then
    if v_nuevo > v_nivel then v_xp := greatest(v_xp, xp_de_nivel(v_nuevo));
    elsif v_nuevo < v_nivel and v_nuevo < 20 then v_xp := least(v_xp, xp_de_nivel(v_nuevo + 1) - 1);
    end if;
  end if;

  perform set_config('dicehall.dm_ok', 'si', true);
  update characters c set level = v_nuevo, experience = v_xp where c.id = p_character;
  perform set_config('dicehall.dm_ok', '', true);

  return query select v_nuevo, v_xp, v_nivel;
end;
$$;

revoke all on function public.dm_comprobar(uuid, uuid) from public, anon, authenticated;
revoke all on function public.dm_dar_xp(uuid, uuid, int) from public, anon;
revoke all on function public.dm_cambiar_nivel(uuid, uuid, int) from public, anon;
grant execute on function public.dm_dar_xp(uuid, uuid, int) to authenticated;
grant execute on function public.dm_cambiar_nivel(uuid, uuid, int) to authenticated;
grant execute on function public.nivel_por_xp(int) to authenticated;
grant execute on function public.xp_de_nivel(int) to authenticated;

-- 5) La lista de la sala ahora incluye la XP de cada personaje (para el panel del DM).
drop function if exists public.campaign_roster(uuid);
create function public.campaign_roster(p_campaign uuid)
returns table (
  user_id uuid,
  display_name text,
  is_dm boolean,
  character_id uuid,
  character_name text,
  character_race text,
  character_class text,
  character_level int,
  character_experience int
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
         null::uuid, null::text, null::text, null::text, null::int, null::int
  from campaigns c
  left join profiles p on p.id = c.dm_id
  where c.id = p_campaign
  union all
  select m.user_id, p.display_name::text, false,
         ch.id, ch.name::text, ch.race::text, ch.class::text, ch.level::int, ch.experience::int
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

-- Comprobación: deben salir 4 filas (campaign_roster, dm_cambiar_nivel, dm_dar_xp, nivel_por_xp).
select proname from pg_proc
where proname in ('campaign_roster', 'dm_dar_xp', 'dm_cambiar_nivel', 'nivel_por_xp')
order by proname;
