-- Removes everything the Pro Shop WEB app's schema.sql created, from the NEW mobile project
-- (proshop-scheduler). Run it ONLY there: check the project name at the top of Supabase first.
-- Running this in The Quarry's project would delete The Quarry's live schedule.

-- Views and tables (and everything attached to them: rules, policies, indexes).
drop view if exists public.day_request_marks, public.staff_weekly_marks cascade;
drop table if exists
  public.day_requests, public.days, public.months, public.pair_rules, public.requests,
  public.settings, public.shift_times, public.shift_types, public.staff
  cascade;

-- The web app's functions (every version of each name).
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('create_month', 'decide_request', 'is_manager', 'my_name', 'set_shift')
  loop
    execute 'drop function if exists ' || f.sig || ' cascade';
  end loop;
end $$;

-- Check: both lists should come back empty.
select 'table or view left: ' || table_name as leftover from information_schema.tables where table_schema = 'public'
union all
select 'function left: ' || proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e');  -- skip built-in add-ons
