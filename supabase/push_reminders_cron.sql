-- The 5-minute reminders timer (owner 2026-12-16). Calls /api/internal/push-reminders every 5 minutes, which sends:
-- tee time in 30 minutes, start your round, the draft starts in 15 minutes, matches not picked, and the other timed
-- reminders. It had never been switched on, so none of those were going out.
--
-- BEFORE RUNNING: replace PASTE_CRON_SECRET_HERE below with the CRON_SECRET value from Vercel
-- (Project → Settings → Environment Variables → CRON_SECRET). Paste it only in the Supabase SQL editor, never in this file.
-- Safe to run more than once (it replaces the old schedule).

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule(jobid) from cron.job where jobname = 'balata-push-reminders';

select cron.schedule('balata-push-reminders', '*/5 * * * *', $job$
  select net.http_get(
    url := 'https://www.balatagolfapp.com/api/internal/push-reminders',
    headers := jsonb_build_object('Authorization', 'Bearer PASTE_CRON_SECRET_HERE'),
    timeout_milliseconds := 55000
  );
$job$);

-- Check it: this should list one job named balata-push-reminders.
select jobid, jobname, schedule, active from cron.job where jobname = 'balata-push-reminders';
