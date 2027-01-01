# To do later: fix the timer password (401 Unauthorized)

**Side:** Server

**FIXED 2026-12-31.** New `CRON_SECRET` in Vercel, redeploy, same value into both timers; the check in step 1 shows 200. Kept as the how-to if it ever says 401 again. One trap from the fix: in step 5, swap `NEW_PASSWORD_HERE` for the real password BEFORE pressing Run.

Status on 2026-12-22: not fixed yet. Nothing in the C-suite runs until this is done.

## What is wrong

Supabase has timers (pg_cron) that call the website every 5 minutes. Each timer sends a password, `Authorization: Bearer <CRON_SECRET>`. The website compares it with the `CRON_SECRET` saved in Vercel and refuses anything that is not an exact match. That is the 401 "Unauthorized".

Every timer is being refused right now, not only the C-suite one:

- `balata-hq-schedule` runs the C-suite morning facts at 6:30 AM, the morning email at 7:00 AM, and the welcome-series emails.
- `balata-push-reminders` sends tee time reminders, start your round, draft starting soon, and matches not picked. **Players aren't getting these either.**
- push-reminders is called **twice** every 5 minutes, so an older copy of that timer is probably still running under a different name.

## What we already checked

- The timers fire on time and reach the website (Vercel logs show them every 5 minutes).
- The site wall lets them through (`/api/internal/*` GET is allowed).
- The website code is fine (`app/api/internal/hq-schedule/route.ts` needs exactly `Bearer` + one space + the password).
- The space between `Bearer` and the password is correct. The problem is a different value, an extra space, or a line break.
- The owner changed Vercel but still saw 401s. Pings before 8:06 PM on Dec 21 went to the old deploy, so they couldn't show the change. Whether the 8:10 PM ping on the newer deploy passed was never checked.

## The fix (about 10 minutes)

1. **Check first.** In the Supabase SQL Editor:
   ```sql
   select status_code, left(content::text, 200) as answer, created
   from net._http_response order by created desc limit 6;
   ```
   If the newest rows are **200**, it's already fixed, so skip to step 6.
2. Make up a new password: 30 or more random letters and numbers, with no spaces or quotes.
3. Go to Vercel → Settings → Environment Variables → `CRON_SECRET` → Edit. Paste the new password, tick Production, and Save.
4. Go to Vercel → Deployments → ⋯ on the top one → **Redeploy**. Wait until it says Ready.
5. In the Supabase SQL Editor, put the same password into every timer at once (swap `NEW_PASSWORD_HERE`, keeping the quotes):
   ```sql
   select jobname, cron.alter_job(jobid, command := regexp_replace(command, 'Bearer [^'']*', 'Bearer NEW_PASSWORD_HERE'))
   from cron.job where command like '%Bearer %';
   ```
   While you're there, run `select jobid, jobname, schedule from cron.job;`. If two jobs call push-reminders, remove the extra one with `select cron.unschedule(<its jobid>);`.
6. Wait 5 minutes and run the step 1 check again. Every row should be **200**. The hq-schedule answer will include a `"csuite"` part.

Never put the password in this file or anywhere in the repo.

## After it works

- The next morning, check that the 7:00 AM email reached cadebarone00@gmail.com, Camlatto@hotmail.com and Balatagolfapp@gmail.com.
- The writer routine `trig_01PHtJbcQ3878wNZzcmuY29t` ("Balata morning write-up", 6:45 AM Central) should then get a 200 back when it posts. Check its run at claude.ai/code/routines.
- Optional: rotate `CSUITE_WRITER_TOKEN`, because it showed up in a routine log.
- On 2027-03-14 (daylight saving), change the routine's schedule from `45 12 * * *` to `45 11 * * *`.
