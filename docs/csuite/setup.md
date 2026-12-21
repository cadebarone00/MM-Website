# AI C-suite Part 1: setup steps for Cade and Cam

Do these once, in order. Each step says what it is and why.

## 1. Run two SQL files in Supabase

Supabase dashboard → your project → **SQL Editor** → New query.

1. If you haven't already, run `supabase/app_releases.sql`. It creates the table where app builds and their release notes live.
2. Run `supabase/csuite_core.sql`. It creates the tables for the morning runs, each agent's score, Claude's write-up,
   the approval queue with its history, and the QC checklist (already filled in from the launch checklist).
   The last lines show the checklist counts so you can see it worked.
3. If `supabase/hq_schedule_cron.sql` was never run, run it now (paste the `CRON_SECRET` from Vercel where it says).
   That's the 5-minute timer that starts the morning runs.

## 2. Add settings in Vercel

Vercel → the website project → **Settings → Environment Variables** → add each one for **Production**:

| Name | What to put | What it does |
|---|---|---|
| `CSUITE_OWNER_EMAILS` | `cadebarone00@gmail.com,<Cam's login email>` | Only these two accounts can see Approvals (and later Financials). Use the email Cam signs in to Balata with. |
| `CSUITE_WRITER_TOKEN` | A long random password (40+ letters and numbers) | The key Claude's morning task uses to read the facts and post its write-up. Keep it secret. |

Then **redeploy** the website so the new settings take effect.

(Later, for the QC error count: `VERCEL_API_TOKEN`, `VERCEL_PROJECT_ID`, `VERCEL_TEAM_ID`. Not needed yet. Until then the
error group shows "needs a number".)

## 3. Create Claude's morning task

In Claude Code, set up a scheduled task (the `/schedule` command):
- **When:** every day at 6:45 AM Central.
- **What it does:** follow `docs/csuite/writer-instructions.md` in this project.
- **Secret:** give it the same `CSUITE_WRITER_TOKEN` value from step 2.

## 4. What a good first morning looks like

- After 6:30 AM Central, HQ → Overview shows an **AI team this morning** box with the launch check score.
- Around 6:45, HQ → Approvals says Claude's write-up came in.
- At 7:00, all three inboxes (cadebarone00@gmail.com, Camlatto@hotmail.com, Balatagolfapp@gmail.com) get
  "Balata morning report, <day> (...)".
- If the email says "Claude's write-up didn't run today", step 3 didn't work. The plain version still came, so nothing is lost.

If nothing shows up at all, check that the timer from step 1.3 is running and that the website was redeployed after step 2.
