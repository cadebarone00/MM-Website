-- The Balata HQ 5-minute timer (project_specs.md "Welcome series + HQ Email schedule + HQ Social schedule").
-- Calls /api/internal/hq-schedule every 5 minutes, which sends due welcome-series emails (and, later, social post reminders).
--
-- BEFORE RUNNING: replace PASTE_CRON_SECRET_HERE below with the CRON_SECRET value from Vercel
-- (Project → Settings → Environment Variables → CRON_SECRET). Paste it only in the Supabase SQL editor, never in this file.
-- Safe to run more than once (it replaces the old schedule).

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule(jobid) from cron.job where jobname = 'balata-hq-schedule';

select cron.schedule('balata-hq-schedule', '*/5 * * * *', $job$
  select net.http_get(
    url := 'https://www.balatagolfapp.com/api/internal/hq-schedule',
    headers := jsonb_build_object('Authorization', 'Bearer PASTE_CRON_SECRET_HERE'),
    timeout_milliseconds := 55000
  );
$job$);

-- Check it: this should list one job named balata-hq-schedule.
select jobid, jobname, schedule, active from cron.job where jobname = 'balata-hq-schedule';
