-- Dicehall · Paso T2.1: progreso del tutorial "La Senda del Aventurero" en la cuenta.
-- Se puede ejecutar más de una vez sin problema (todo comprueba si ya existe).
-- Cómo: Supabase → SQL Editor → New query → pega todo → Run.

-- 1) Columna tutorial en profiles. Las cuentas que ya existen quedan "pendiente" sin lecciones.
alter table public.profiles
  add column if not exists tutorial jsonb not null default '{"estado":"pendiente","hechas":[]}'::jsonb;

-- 2) Reglas de la columna: estado válido, "hechas" es una lista y como mucho 8 KB.
alter table public.profiles drop constraint if exists profiles_tutorial_valido;
alter table public.profiles add constraint profiles_tutorial_valido check (
  tutorial->>'estado' in ('pendiente', 'omitido', 'en_curso', 'completado')
  and jsonb_typeof(tutorial->'hechas') = 'array'
  and octet_length(tutorial::text) <= 8192
);

-- 3) Permisos para usuarios con sesión: leer su perfil y cambiar la columna tutorial.
--    (Sin GRANT aparece "permission denied for table", aunque haya políticas.)
alter table public.profiles enable row level security;
grant select on public.profiles to authenticated;
grant update (tutorial) on public.profiles to authenticated;

-- 4) Política de UPDATE: cada uno solo cambia su propia fila.
--    Si ya hay alguna política de UPDATE (o ALL) en profiles, no se crea otra: la comprobación 4 la prueba.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and cmd in ('UPDATE', 'ALL')
  ) then
    create policy perfil_propio_update on public.profiles
      for update to authenticated
      using (auth.uid() = id)
      with check (auth.uid() = id);
    raise notice 'Creada la política perfil_propio_update.';
  else
    raise notice 'Ya había una política de UPDATE en profiles: la comprobación 4 dirá si es segura.';
  end if;
end $$;

-- 5) COMPROBACIONES (paso T2.2). Se ejecutan solas al correr todo el script y no cambian
--    nada: cada prueba se deshace al terminar. Al final sale una tabla: todas deben decir ✓.
--    Usan las dos cuentas de prueba más nuevas (prueba.*@example.com, las crean las pruebas
--    automáticas). Si no hay dos, la tabla lo dice.
create temp table if not exists comprobar_tutorial (n int, comprobacion text, resultado text);
truncate comprobar_tutorial;

do $$
declare
  a uuid; b uuid; filas int; ok boolean; error text;
begin
  -- 1) La columna existe con su valor por defecto.
  insert into comprobar_tutorial values (1, 'La columna profiles.tutorial existe',
    case when exists (select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'profiles' and column_name = 'tutorial')
    then '✓' else '✗ no existe' end);

  -- 2) El CHECK rechaza un estado inválido.
  ok := false;
  begin
    update public.profiles set tutorial = '{"estado":"inventado","hechas":[]}'
    where id = (select id from public.profiles limit 1);
    raise exception 'deshacer';
  exception
    when check_violation then ok := true;
    when others then ok := false;
  end;
  insert into comprobar_tutorial values (2, 'Un estado inválido se rechaza', case when ok then '✓' else '✗ lo aceptó' end);

  -- 3) Los GRANT están.
  insert into comprobar_tutorial values (3, 'Permiso para leer y cambiar tutorial',
    case when has_table_privilege('authenticated', 'public.profiles', 'SELECT')
          and has_column_privilege('authenticated', 'public.profiles', 'tutorial', 'UPDATE')
    then '✓' else '✗ falta el GRANT' end);

  -- Dos cuentas de prueba para las comprobaciones 4 y 5.
  select p.id into a from public.profiles p join auth.users u on u.id = p.id
    where u.email like 'prueba.%@example.com' order by u.created_at desc limit 1;
  select p.id into b from public.profiles p join auth.users u on u.id = p.id
    where u.email like 'prueba.%@example.com' and p.id <> a order by u.created_at desc limit 1;
  if a is null or b is null then
    insert into comprobar_tutorial values (4, 'Un jugador NO cambia el tutorial de otro', '✗ faltan 2 cuentas de prueba (corre npm run pruebas)');
    insert into comprobar_tutorial values (5, 'Un jugador SÍ cambia el suyo', '✗ faltan 2 cuentas de prueba');
    return;
  end if;

  -- 4) Haciéndose pasar por la cuenta A, intenta cambiar el tutorial de B: debe cambiar 0 filas.
  filas := -1; error := null;
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    update public.profiles set tutorial = '{"estado":"completado","hechas":["trampa"]}' where id = b;
    get diagnostics filas = row_count;
    raise exception 'deshacer';
  exception when others then
    if sqlerrm <> 'deshacer' then error := sqlerrm; end if;
  end;
  execute 'reset role';
  insert into comprobar_tutorial values (4, 'Un jugador NO cambia el tutorial de otro',
    case when error is not null then '✗ error: ' || error when filas = 0 then '✓' else '✗ cambió ' || filas || ' fila(s)' end);

  -- 5) La cuenta A sí puede cambiar el suyo: debe cambiar 1 fila.
  filas := -1; error := null;
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
    update public.profiles set tutorial = '{"estado":"en_curso","hechas":["mesa-1"]}' where id = a;
    get diagnostics filas = row_count;
    raise exception 'deshacer';
  exception when others then
    if sqlerrm <> 'deshacer' then error := sqlerrm; end if;
  end;
  execute 'reset role';
  insert into comprobar_tutorial values (5, 'Un jugador SÍ cambia el suyo',
    case when error is not null then '✗ error: ' || error when filas = 1 then '✓' else '✗ cambió ' || filas || ' fila(s)' end);
end $$;

select n, comprobacion, resultado from comprobar_tutorial order by n;
