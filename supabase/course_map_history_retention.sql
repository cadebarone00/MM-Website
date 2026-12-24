-- supabase/course_map_history_retention.sql
-- Supabase growth clean-up (owner approved 2026-12-24, docs/supabase-cleanup-plan-2026-12-24.md "Growth rules").
--
-- What it does, in plain words: every save of every drawn course shape keeps a full copy in
-- course_map_feature_revisions (23,000 copies, 38 MB so far). This keeps, for every shape, its newest 20 versions plus
-- every version saved in the last 90 days, and removes the older copies. The shapes themselves (course_map_features)
-- are never touched, and HQ's "restore an old version" keeps working for every version that is kept.
--
-- The file:
--   1. adds the function public.prune_course_map_revisions (never keeps fewer than 5 versions or 30 days, whatever it is given),
--   2. runs it once now,
--   3. if pg_cron is on, sets a weekly timer 'balata-prune-course-map-revisions' (Mondays 10:20 UTC).
--
-- Who runs it: the owner, in the Supabase SQL editor, after a fresh backup. Requires supabase/course_map_features.sql.
-- Safe to run more than once (the timer is replaced, not doubled).
-- Undo the timer: select cron.unschedule('balata-prune-course-map-revisions');

begin;

create or replace function public.prune_course_map_revisions(p_keep integer default 20, p_days integer default 90)
returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  with ranked as (
    select feature_id, revision, saved_at,
           row_number() over (partition by feature_id order by revision desc) as newest_rank
    from public.course_map_feature_revisions
  )
  delete from public.course_map_feature_revisions r using ranked k
  where r.feature_id = k.feature_id and r.revision = k.revision
    and k.newest_rank > greatest(p_keep, 5) and k.saved_at < now() - make_interval(days => greatest(p_days, 30));
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.prune_course_map_revisions(integer, integer) from public, anon, authenticated;
grant execute on function public.prune_course_map_revisions(integer, integer) to service_role;

-- The one-time trim.
do $$
begin
  raise notice 'Course map history: removed % old copies', public.prune_course_map_revisions();
end $$;

-- The weekly timer, only if pg_cron is on.
do $$
begin
  if to_regclass('cron.job') is not null then
    perform cron.unschedule(jobid) from cron.job where jobname = 'balata-prune-course-map-revisions';
    perform cron.schedule('balata-prune-course-map-revisions', '20 10 * * 1', 'select public.prune_course_map_revisions()');
  else
    raise notice 'pg_cron is not on: the weekly timer was not set. Turn on pg_cron and run this file again.';
  end if;
end $$;

commit;

-- Check: the function exists, and how many copies are left.
select proname from pg_proc where proname = 'prune_course_map_revisions';
select count(*) as copies_left from public.course_map_feature_revisions;
