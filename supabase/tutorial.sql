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
--    Si ya hay alguna política de UPDATE (o ALL) en profiles, no se crea otra: se revisa abajo.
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
    raise notice 'Ya había una política de UPDATE en profiles: revisa la tabla de abajo.';
  end if;
end $$;

-- 5) Revisión: políticas de profiles. En las de UPDATE, "condicion" y "condicion_al_guardar" deben decir
--    (auth.uid() = id). Si alguna dice "true" o no menciona auth.uid(), avísame.
select policyname as politica, cmd as accion, roles, qual as condicion, with_check as condicion_al_guardar
from pg_policies
where schemaname = 'public' and tablename = 'profiles'
order by cmd, policyname;
