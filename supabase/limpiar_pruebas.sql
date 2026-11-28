-- Dicehall · Borra las cuentas de prueba creadas por Claude (correos prueba.*@example.com).
-- Opcional. Pegar en Supabase → SQL Editor → Run.
begin;

create temp table cuentas_prueba on commit drop as
  select id from auth.users where email like 'prueba.%@example.com';

delete from public.rolls            where user_id in (select id from cuentas_prueba);
delete from public.campaign_members where user_id in (select id from cuentas_prueba);
delete from public.campaigns        where dm_id   in (select id from cuentas_prueba);
delete from public.characters       where owner_id in (select id from cuentas_prueba);
delete from public.profiles         where id      in (select id from cuentas_prueba);
delete from auth.users              where id      in (select id from cuentas_prueba);

commit;

-- Debe salir 0.
select count(*) from auth.users where email like 'prueba.%@example.com';
