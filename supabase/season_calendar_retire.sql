-- supabase/season_calendar_retire.sql
-- Supabase speed clean-up (owner 2026-12-24: the old Maroon season website is RETIRED,
-- docs/supabase-cleanup-plan-2026-12-24.md "Owner answers").
--
-- What it does, in plain words: switches off the every-minute timer 'season-calendar-handoff', which ran
-- sync_season_calendar() for the retired season website 1,440 times a day. Nothing is deleted: the old season tables
-- and the function stay until the post-launch drop batch.
--
-- Who runs it: the owner, once, in the Supabase SQL editor. Safe to run more than once (does nothing if the timer is gone
-- or pg_cron is off). Do not re-run supabase/season_calendar.sql afterwards: it would switch the timer back on.

begin;

do $$
begin
  if to_regclass('cron.job') is not null then
    perform cron.unschedule(jobid) from cron.job where jobname = 'season-calendar-handoff';
    raise notice 'season-calendar-handoff timers left: % (should be 0)', (select count(*) from cron.job where jobname = 'season-calendar-handoff');
  else
    raise notice 'pg_cron is not on, so there is no season timer to switch off.';
  end if;
end $$;

commit;

-- Check: the message above says "timers left: 0". Success.
