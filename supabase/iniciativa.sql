-- Dicehall · Iniciativa compartida en tiempo real (paso 5.4).
-- Pegar completo en Supabase → SQL Editor → New query → Run. Se puede ejecutar más de una vez.
--
-- El estado vive en campaigns.iniciativa (jsonb):
--   { "ronda": 1, "turno": "<id de la entrada que actúa>" | null,
--     "entradas": [ { "id", "nombre", "total", "des", "tipo": "jugador"|"monstruo", "user_id", "character_id" } ] }
-- Las entradas se guardan ya ordenadas (total, luego Destreza, luego nombre).
-- Todos los cambios pasan por estas funciones, así dos personas a la vez no se pisan.

alter table public.campaigns add column if not exists iniciativa jsonb not null default '{"ronda": 0, "turno": null, "entradas": []}'::jsonb;
grant select (iniciativa) on public.campaigns to authenticated;

-- Realtime de la sala (para que todos vean el turno al momento). Respeta RLS: solo DM y miembros.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'campaigns'
  ) then
    alter publication supabase_realtime add table public.campaigns;
  end if;
end;
$$;

-- Ordena las entradas: mayor total primero; empate → más Destreza; luego por nombre.
create or replace function public.ini_ordenar(p_entradas jsonb)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select coalesce(jsonb_agg(e order by (e->>'total')::int desc, coalesce((e->>'des')::int, 0) desc, e->>'nombre'), '[]'::jsonb)
  from jsonb_array_elements(coalesce(p_entradas, '[]'::jsonb)) as e;
$$;

-- Lee el estado de una sala bloqueando la fila (para cambios seguros) y comprueba permisos.
create or replace function public.ini_cargar(p_campaign uuid, p_solo_dm boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v jsonb; v_dm uuid;
begin
  select iniciativa, dm_id into v, v_dm from campaigns where id = p_campaign for update;
  if v_dm is null then raise exception 'Sala no encontrada'; end if;
  if p_solo_dm and v_dm <> auth.uid() then raise exception 'Solo el DM puede hacer esto'; end if;
  if not p_solo_dm and v_dm <> auth.uid()
     and not exists (select 1 from campaign_members where campaign_id = p_campaign and user_id = auth.uid()) then
    raise exception 'No perteneces a esta sala';
  end if;
  return coalesce(v, '{"ronda": 0, "turno": null, "entradas": []}'::jsonb);
end;
$$;

create or replace function public.ini_escribir(p_campaign uuid, p_estado jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v jsonb;
begin
  v := jsonb_set(p_estado, '{entradas}', ini_ordenar(p_estado->'entradas'));
  update campaigns set iniciativa = v where id = p_campaign;
  return v;
end;
$$;

-- Jugador (o DM con su personaje): anota o cambia SU iniciativa.
create or replace function public.ini_entrar(p_campaign uuid, p_nombre text, p_total int, p_des int, p_character uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v jsonb; v_entradas jsonb;
begin
  v := ini_cargar(p_campaign, false);
  if p_total is null or p_total < -10 or p_total > 60 then raise exception 'Tirada no válida'; end if;
  -- Quita la entrada anterior de este jugador y añade la nueva.
  select coalesce(jsonb_agg(e), '[]'::jsonb) into v_entradas
  from jsonb_array_elements(v->'entradas') e
  where not (e->>'tipo' = 'jugador' and e->>'user_id' = auth.uid()::text);
  v_entradas := v_entradas || jsonb_build_array(jsonb_build_object(
    'id', gen_random_uuid(), 'nombre', left(coalesce(nullif(trim(p_nombre), ''), 'Jugador'), 40),
    'total', p_total, 'des', coalesce(p_des, 0), 'tipo', 'jugador',
    'user_id', auth.uid(), 'character_id', p_character));
  return ini_escribir(p_campaign, jsonb_set(v, '{entradas}', v_entradas));
end;
$$;

-- DM: añade un monstruo o PNJ.
create or replace function public.ini_monstruo(p_campaign uuid, p_nombre text, p_total int, p_des int default 0)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v jsonb;
begin
  v := ini_cargar(p_campaign, true);
  if p_total is null or p_total < -10 or p_total > 60 then raise exception 'Tirada no válida'; end if;
  if jsonb_array_length(v->'entradas') >= 40 then raise exception 'Demasiadas entradas'; end if;
  return ini_escribir(p_campaign, jsonb_set(v, '{entradas}', (v->'entradas') || jsonb_build_array(jsonb_build_object(
    'id', gen_random_uuid(), 'nombre', left(coalesce(nullif(trim(p_nombre), ''), 'Monstruo'), 40),
    'total', p_total, 'des', coalesce(p_des, 0), 'tipo', 'monstruo'))));
end;
$$;

-- Quitar una entrada: el DM cualquiera; un jugador solo la suya.
create or replace function public.ini_quitar(p_campaign uuid, p_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v jsonb; v_es_dm boolean; v_entradas jsonb; v_turno text;
begin
  v := ini_cargar(p_campaign, false);
  v_es_dm := exists (select 1 from campaigns where id = p_campaign and dm_id = auth.uid());
  if not v_es_dm and not exists (
    select 1 from jsonb_array_elements(v->'entradas') e where e->>'id' = p_id and e->>'user_id' = auth.uid()::text
  ) then raise exception 'Solo puedes quitar tu propia entrada'; end if;
  -- Si se quita a quien tenía el turno, el turno pasa al siguiente.
  v_turno := v->>'turno';
  if v_turno = p_id then
    select e->>'id' into v_turno
    from jsonb_array_elements(v->'entradas') with ordinality as t(e, n)
    where n > (select n2 from jsonb_array_elements(v->'entradas') with ordinality as t2(e2, n2) where e2->>'id' = p_id)
    order by n limit 1;
  end if;
  select coalesce(jsonb_agg(e), '[]'::jsonb) into v_entradas from jsonb_array_elements(v->'entradas') e where e->>'id' <> p_id;
  if v_turno is null and jsonb_array_length(v_entradas) > 0 and (v->>'turno') is not null then v_turno := v_entradas->0->>'id'; end if;
  v := jsonb_set(jsonb_set(v, '{entradas}', v_entradas), '{turno}', coalesce(to_jsonb(v_turno), 'null'::jsonb));
  return ini_escribir(p_campaign, v);
end;
$$;

-- DM: corrige el número de una entrada.
create or replace function public.ini_cambiar_total(p_campaign uuid, p_id text, p_total int)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v jsonb;
begin
  v := ini_cargar(p_campaign, true);
  if p_total is null or p_total < -10 or p_total > 60 then raise exception 'Número no válido'; end if;
  return ini_escribir(p_campaign, jsonb_set(v, '{entradas}', (
    select coalesce(jsonb_agg(case when e->>'id' = p_id then jsonb_set(e, '{total}', to_jsonb(p_total)) else e end), '[]'::jsonb)
    from jsonb_array_elements(v->'entradas') e)));
end;
$$;

-- DM: pasa el turno (+1) o lo devuelve (-1). Si el combate no había empezado, empieza en ronda 1.
create or replace function public.ini_avanzar(p_campaign uuid, p_paso int default 1)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v jsonb; v_n int; v_pos int; v_ronda int;
begin
  v := ini_cargar(p_campaign, true);
  v_n := jsonb_array_length(v->'entradas');
  if v_n = 0 then raise exception 'Todavía no hay nadie en la iniciativa'; end if;
  v_ronda := coalesce((v->>'ronda')::int, 0);
  select n - 1 into v_pos from jsonb_array_elements(v->'entradas') with ordinality t(e, n) where e->>'id' = v->>'turno';
  if v_pos is null or v_ronda = 0 then
    v_pos := 0; v_ronda := 1;
  else
    v_pos := v_pos + sign(p_paso)::int;
    if v_pos >= v_n then v_pos := 0; v_ronda := v_ronda + 1; end if;
    if v_pos < 0 then
      if v_ronda > 1 then v_pos := v_n - 1; v_ronda := v_ronda - 1; else v_pos := 0; end if;
    end if;
  end if;
  v := jsonb_set(v, '{turno}', to_jsonb((v->'entradas'->v_pos)->>'id'));
  v := jsonb_set(v, '{ronda}', to_jsonb(v_ronda));
  return ini_escribir(p_campaign, v);
end;
$$;

-- DM: termina el combate y vacía la lista.
create or replace function public.ini_terminar(p_campaign uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform ini_cargar(p_campaign, true);
  return ini_escribir(p_campaign, '{"ronda": 0, "turno": null, "entradas": []}'::jsonb);
end;
$$;

revoke all on function public.ini_cargar(uuid, boolean) from public, anon, authenticated;
revoke all on function public.ini_escribir(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.ini_entrar(uuid, text, int, int, uuid) from public, anon;
revoke all on function public.ini_monstruo(uuid, text, int, int) from public, anon;
revoke all on function public.ini_quitar(uuid, text) from public, anon;
revoke all on function public.ini_cambiar_total(uuid, text, int) from public, anon;
revoke all on function public.ini_avanzar(uuid, int) from public, anon;
revoke all on function public.ini_terminar(uuid) from public, anon;
grant execute on function public.ini_entrar(uuid, text, int, int, uuid) to authenticated;
grant execute on function public.ini_monstruo(uuid, text, int, int) to authenticated;
grant execute on function public.ini_quitar(uuid, text) to authenticated;
grant execute on function public.ini_cambiar_total(uuid, text, int) to authenticated;
grant execute on function public.ini_avanzar(uuid, int) to authenticated;
grant execute on function public.ini_terminar(uuid) to authenticated;

-- Comprobación: deben salir 6 filas.
select proname from pg_proc
where proname in ('ini_entrar', 'ini_monstruo', 'ini_quitar', 'ini_cambiar_total', 'ini_avanzar', 'ini_terminar')
order by proname;
