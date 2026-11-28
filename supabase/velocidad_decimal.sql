-- Dicehall · La velocidad en metros necesita decimales (enanos, medianos y gnomos: 7,5 m).
-- Pegar en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
alter table public.characters alter column speed_m type numeric(4,1);

-- Comprobación: debe decir "numeric".
select data_type from information_schema.columns
where table_schema = 'public' and table_name = 'characters' and column_name = 'speed_m';
