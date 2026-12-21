# AI C-suite Part 1 (Core) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run the daily C-suite loop end to end with the QC agent. Facts and score at 6:30 AM Central, Claude's write-up posted back, morning email at 7:00 to three inboxes (template fallback), plus an owner-only approval queue with permanent history and a tickable QC checklist in HQ.

**Architecture:** Pure, tested TypeScript in `lib/csuite/` does every rule (scores, due times, limits, write-up validation, email text). `lib/csuite/csuiteServer.ts` reads and writes Supabase with the service role. The existing 5-minute HQ timer (`/api/internal/hq-schedule`) calls it when a step is due and not yet done today. A Claude Code scheduled task reads `/api/internal/csuite/facts` and posts to `/api/internal/csuite/writeup` with its own bearer token. HQ pages are owner-only (Cade and Cam), not every admin.

**Tech Stack:** Next.js 16 app router, Supabase (service-role server client, SQL files run by the owner), Resend via `lib/email/sendEmail.ts`, `tsx --test` with `node:test` + `node:assert/strict`, existing HQ components (`components/admin/hq/HqUi.tsx`, `hq.module.css`).

**Spec:** `docs/superpowers/specs/2026-12-21-ai-csuite-design.md` (approved 2026-12-21). Part 1 = spec section 10 item 1.

## Global Constraints

- Side: Website + Server only. Nothing in `mobile/`, so it's safe before the Dec 27 app freeze.
- Times are America/Chicago. Facts run at or after 06:30, email at or after 07:00, each at most once per Chicago date.
- Report recipients: `cadebarone00@gmail.com`, `Camlatto@hotmail.com`, `Balatagolfapp@gmail.com`.
- Owner-only (Financials, queue, pings): only accounts whose auth email is in `CSUITE_OWNER_EMAILS` (comma list, case-insensitive) AND whose `platform_role = 'admin'`. Other admins get 404.
- QC points: Apple must-haves 35, launch checklist 25, crashes and errors 20, dates met 10, release notes accurate 10 (total 100).
- A missing number scores 0 and is labeled "needs a number". It's never skipped.
- Writing rule for every word a person reads: full sentences with context. Bullets are OK. No em dashes (—), no "·", no clipped "Why: X." fragments.
- Write-up limits enforced by the server: 1 morning write-up per Chicago date, at most 5 top-5 items, and queue drafts per agent per day ≤ the caps in `lib/csuite/limits.ts`.
- Secrets only in Vercel env: `CRON_SECRET` (exists), `CSUITE_WRITER_TOKEN` (new), `CSUITE_OWNER_EMAILS` (new), `VERCEL_API_TOKEN` + `VERCEL_PROJECT_ID` + `VERCEL_TEAM_ID` (new, read-only, QC errors). Never in code.
- Brand/legal name in the email footer: "Balata HQ". No company legal name in Part 1.

## Review Focus

- **Timer fires many times a morning.** The 5-minute timer hits after 06:30 roughly 100 times. Facts and email must each happen exactly once per Chicago date, even if two timer calls overlap. Test: `dueSteps` plus a unique `(run_date, step)` row insert that treats a conflict as "already done" (Task 3 and Task 5).
- **Daylight saving and midnight.** The Chicago date must come from Intl, not UTC. At 05:30 UTC on Dec 22 it's still Dec 21 in Chicago. Test in Task 3.
- **Write-up never arrives, or arrives after 7:00.** The email goes out at 7:00 with templates and the line "Claude's write-up didn't run today." A write-up posted after the email was sent is stored but not re-sent, and the endpoint says so. Tests in Task 4 and Task 5.
- **Bad write-up input.** Missing fields, 6 top items, an em dash, HTML in the text, or a second post the same day. Validation rejects it with a reason, nothing is stored, and the HTML email escapes all text. Tests in Task 4.
- **SQL not run yet.** Every server function returns `not_installed` (Postgres `42P01`/`42703`). The HQ page shows "Run supabase/csuite_core.sql" instead of crashing, and the timer route keeps sending the welcome series. Tests in Task 5 (route) and Task 7 (board).

---

### Task 1: Database tables, seed checklist, and the owner-only guard

**Files:**
- Create: `supabase/csuite_core.sql`
- Create: `lib/csuite/owners.ts`
- Create: `lib/csuite/requireCsuiteOwner.ts`
- Test: `lib/csuite/owners.test.ts`

**Interfaces:**
- Consumes: `requirePlatformAdmin()` from `lib/portal/requirePlatformAdmin.ts` (returns `{status:"ok";userId}` | signed-out | forbidden); `createSupabaseServerClient`, `createSupabaseServiceRoleClient` from `lib/supabase/server`.
- Produces:
  - `parseOwnerEmails(raw: string | undefined): string[]` (lowercased, trimmed, empty removed)
  - `isCsuiteOwner(email: string | null | undefined, owners: string[]): boolean`
  - `requireCsuiteOwner(): Promise<{ status: "signed-out" } | { status: "forbidden" } | { status: "ok"; userId: string; email: string }>`
  - Tables (all RLS on, no policies, `revoke all from anon, authenticated`, the same pattern as `supabase/email_welcome_series.sql`):
    - `csuite_runs(run_date date, step text check in ('facts','email'), status text check in ('running','done','failed'), detail jsonb default '{}', started_at timestamptz default now(), finished_at timestamptz, primary key (run_date, step))`
    - `csuite_agent_reports(run_date date, agent text check in ('qc','cfo','cmo','support','sales'), score int, max_score int, facts jsonb not null, created_at timestamptz default now(), primary key (run_date, agent))`
    - `csuite_writeups(run_date date primary key, writeup jsonb not null, received_at timestamptz default now(), used_in_email boolean not null default false)`
    - `csuite_queue(id uuid pk default gen_random_uuid(), agent text, kind text, title text not null, body text not null, status text check in ('waiting','approved','sent_back') default 'waiting', claimed_by uuid, created_at timestamptz default now(), updated_at timestamptz default now())`
    - `csuite_queue_events(id bigserial pk, item_id uuid references csuite_queue on delete cascade, action text check in ('created','claimed','approved','sent_back','edited'), actor uuid, note text, at timestamptz default now())`
    - `csuite_checklist(slug text pk, grp text check in ('apple','launch'), label text not null, due_date date, sort int not null, done_at timestamptz, done_by uuid, note text)`
    - `csuite_release_confirmations(release_id uuid references app_releases on delete cascade, sha text, confirmed_by uuid, confirmed_at timestamptz default now(), primary key (release_id, sha))`
  - Seed (`insert ... on conflict (slug) do nothing`). Apple group, due 2026-12-27: `apple-legal-pages` "Privacy Policy, Terms and Community Guidelines are live on the website and linked in Settings", `apple-signup-open` "Sign-up is switched to open", `apple-word-filter` "The message word filter covers DMs, trip chat and round comments", `apple-block-report` "Blocking and reporting work everywhere people can post", `apple-bans` "Admins can ban someone for good or for a set time, and act on reports within 24 hours", `apple-deletion-levels` "Deleting one thing doesn't wipe everything", `apple-review-login` "Apple's reviewer has a working demo login", `apple-store-listing` "The App Store listing has screenshots, description, privacy answers and a support link". Launch group: every unchecked line of sections A2–A5 of `docs/launch-checklist-2026-12.md`, each with a slug, due 2026-12-27, except the A4 "Needed for Palm Springs" items, which are due 2027-01-04. Keep the checklist's wording.
  - The file ends with check selects (row counts per table and the checklist count by group), in the house style.

- [ ] **Step 1: Write the failing test** `lib/csuite/owners.test.ts`:
  - `parseOwnerEmails(" Cadebarone00@gmail.com, ,camlatto@HOTMAIL.com ")` deep-equals `["cadebarone00@gmail.com","camlatto@hotmail.com"]`; `parseOwnerEmails(undefined)` → `[]`.
  - `isCsuiteOwner("CamLatto@hotmail.com", owners)` → true; `isCsuiteOwner("someone@else.com", owners)` → false; `isCsuiteOwner(null, owners)` → false; `isCsuiteOwner("x@y.com", [])` → false.
- [ ] **Step 2: Run** `npx tsx --test lib/csuite/owners.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `owners.ts` (pure). Implement `requireCsuiteOwner.ts` (server): call `requirePlatformAdmin()`, then read the session user's email from `createSupabaseServerClient().auth.getUser()` and check it against `parseOwnerEmails(process.env.CSUITE_OWNER_EMAILS)`. Not an owner → `{status:"forbidden"}`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Write** `supabase/csuite_core.sql` as specified above. It must be safe to run twice (`create table if not exists`, `on conflict do nothing`).
- [ ] **Step 6: Commit**: `git add supabase/csuite_core.sql lib/csuite/owners.ts lib/csuite/owners.test.ts lib/csuite/requireCsuiteOwner.ts && git commit -m "C-suite: tables, seeded QC checklist, owner-only guard"`

### Task 2: QC score (fixed points list)

**Files:**
- Create: `lib/csuite/qcScore.ts`
- Test: `lib/csuite/qcScore.test.ts`

**Interfaces:**
- Produces:
  - `type ChecklistItem = { slug: string; grp: "apple" | "launch"; label: string; dueDate: string | null; done: boolean }`
  - `type QcInput = { today: string /* YYYY-MM-DD Chicago */; checklist: ChecklistItem[]; errors24h: number | null; releaseLines: { total: number; confirmed: number } | null }`
  - `type ScoreGroup = { key: "apple" | "launch" | "errors" | "dates" | "releases"; label: string; points: number; max: number; needsNumber: boolean; lost: string[] /* full sentences, one per reason */ }`
  - `type QcScore = { score: number; max: 100; groups: ScoreGroup[]; toHundred: string[] /* full sentences */ }`
  - `scoreQc(input: QcInput): QcScore`
- Rules:
  - apple = round(35 × done/total), where total 0 = 35
  - launch = round(25 × done/total), where total 0 = 25
  - errors: null → 0 with needsNumber true; 0–5 → 20; 6–25 → 10; >25 → 0
  - dates = max(0, 10 − 2 × count(not done and dueDate < today))
  - releases: null (no finished release yet) → 10 with the lost text "There's no finished app build to check yet."; otherwise round(10 × confirmed/total), where total 0 = 10
  - score = sum of the groups.
  - Each unfinished item adds one sentence to `lost` that names it, e.g. `The message word filter covers DMs, trip chat and round comments isn't done yet.`. `toHundred` lists the fixes, at most 5 sentences, Apple first.

- [ ] **Step 1: Write the failing tests**:
  - `all done, 0 errors, 4 of 4 confirmed → score 100, every group full, toHundred empty`
  - `8 apple items with 6 done → apple points 26` (round(35×0.75)=26)
  - `errors24h null → errors group 0, needsNumber true, lost[0] includes "needs a number"`
  - `errors 6 → 10 points; errors 26 → 0 points`
  - `two overdue undone items on today 2026-12-28 → dates 6`; `an item due 2026-12-28 on today 2026-12-28 is not overdue`
  - `releaseLines null → releases 10`; `{total:4, confirmed:1} → 3` (round(2.5)=3)
  - `no lost or toHundred sentence contains "—" or "·"`
- [ ] **Step 2: Run** `npx tsx --test lib/csuite/qcScore.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `scoreQc` in `lib/csuite/qcScore.ts`.
- [ ] **Step 4: Run** it again. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "C-suite: QC score from a fixed points list"` (add both files).

### Task 3: Chicago clock, due steps, and limits

**Files:**
- Create: `lib/csuite/schedule.ts`, `lib/csuite/limits.ts`
- Test: `lib/csuite/schedule.test.ts`

**Interfaces:**
- Produces:
  - `chicagoNow(now: Date): { date: string /* YYYY-MM-DD */; minutes: number /* minutes since Chicago midnight */ }` via `Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",...})`
  - `FACTS_AT = 390` (06:30), `EMAIL_AT = 420` (07:00)
  - `dueSteps(now: Date, done: { facts: boolean; email: boolean }): ("facts" | "email")[]`. Facts are due when minutes ≥ 390 and not done. Email is due when minutes ≥ 420, not done, and facts are done (or facts are due in the same call; facts always run first).
  - `limits.ts`: `DAILY_DRAFT_CAP: Record<"qc"|"cfo"|"cmo"|"support"|"sales", number> = { qc: 0, cfo: 2, cmo: 1, support: 20, sales: 3 }`, `WEEKLY_CAP = { social: 3, leads: 10, blog: 1 }`, `TOP_FIVE_MAX = 5`. (Weekly caps are enforced in Part 3. Part 1 only defines them.)

- [ ] **Step 1: Write the failing tests**:
  - `chicagoNow(new Date("2026-12-22T05:30:00Z"))` → `{date:"2026-12-21", minutes: 1410}` (23:30 CST)
  - `chicagoNow(new Date("2027-07-01T11:30:00Z"))` → `{date:"2027-07-01", minutes: 390}` (CDT)
  - `dueSteps at 06:29 Chicago → []`; `at 06:30, nothing done → ["facts"]`; `at 07:05, nothing done → ["facts","email"]`; `at 07:05, facts done → ["email"]`; `at 07:05, both done → []`
- [ ] **Step 2: Run** `npx tsx --test lib/csuite/schedule.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** both files.
- [ ] **Step 4: Run** it again. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "C-suite: Chicago clock, due steps, draft limits"`.

### Task 4: Fact sheet, write-up validation, and the morning email text

**Files:**
- Create: `lib/csuite/factSheet.ts`, `lib/csuite/writeup.ts`, `lib/csuite/morningEmail.ts`
- Test: `lib/csuite/writeup.test.ts`, `lib/csuite/morningEmail.test.ts`

**Interfaces:**
- Consumes: `QcScore` (Task 2), `TOP_FIVE_MAX` (Task 3), `escapeHtml` from `lib/email/sendEmail.ts`.
- Produces:
  - `type AgentKey = "qc" | "cfo" | "cmo" | "support" | "sales"`
  - `type AgentReport = { agent: AgentKey; label: string; score: number | null; max: number; ran: boolean; facts: Record<string, unknown> }` (QC's `facts` = its `QcScore`)
  - `buildFactSheet(input: { date: string; reports: AgentReport[]; waiting: { id: string; agent: AgentKey; title: string }[]; sentBack: { id: string; agent: AgentKey; title: string; note: string | null }[] }): FactSheet`. This is the JSON the writer reads. It includes `rules: string[]` (the writing rule from Global Constraints, the caps, and "Never invent numbers; use only the numbers here").
  - `type Writeup = { date: string; opening: string; topFive: { text: string; why: "launch" | "money_in" | "money_saved" | "growth" | "risk"; minutes: number | null; owner: "cade" | "cam" | null }[]; sections: { agent: AgentKey; bullets: string[] }[]; drafts: { agent: AgentKey; kind: string; title: string; body: string }[]; writerMinutes: number | null }`
  - `validateWriteup(raw: unknown, expectedDate: string): { ok: true; writeup: Writeup } | { ok: false; reason: string }`
  - `buildMorningEmail(input: { date: string; writeup: Writeup | null; reports: AgentReport[]; waitingCount: number; queueUrl: string }): { subject: string; html: string; text: string }`
- Rules:
  - Validation rejects: a wrong date; a missing opening; more than 5 topFive items; any string containing "—", "·", "<" or ">"; any string over 2,000 characters; drafts over that agent's `DAILY_DRAFT_CAP`; an unknown agent key.
  - Subject: `Balata morning report, Monday Dec 22 (3 things waiting on you)`. With 0 waiting: `Balata morning report, Monday Dec 22 (all quiet)`.
  - Email order:
    1. Greeting "Morning Cade and Cam,"
    2. The opening (the write-up's, or a template one)
    3. "Your top 5 for today" (write-up only)
    4. The waiting line with an Open the queue link to `queueUrl`
    5. One section per report: "Launch check: 94 out of 100", then the bullets (the write-up's, or template sentences from `facts.groups[].lost`)
    6. An agent with `ran:false` shows "The QC check didn't run this morning."
    7. With no write-up, the line "Claude's write-up didn't run today, so this is the plain version."
    8. The footer "Balata HQ", plus "Write-up took about N minutes" when `writerMinutes` is set.
  - All text is escaped in the HTML.

- [ ] **Step 1: Write the failing tests**:
  - writeup: `valid sample → ok`; `date mismatch → reason mentions date`; `6 topFive → rejected`; `"—" in a bullet → rejected`; `"<b>" in body → rejected`; `qc drafts > 0 → rejected (cap 0)`; `non-object → rejected`
  - email: `no writeup → text includes "Claude's write-up didn't run today" and "Launch check: 94 out of 100"`; `with writeup → text includes the top 5 numbered 1–5 and not the fallback line`; `waitingCount 0 → subject ends "(all quiet)"`; `ran:false QC → "didn't run this morning"`; `writeup opening "Tom & Jerry <x>"` (bypassing validation) `→ html contains "&amp;" and "&lt;x&gt;"`; `text has no "—" or "·"`
- [ ] **Step 2: Run** `npx tsx --test lib/csuite/writeup.test.ts lib/csuite/morningEmail.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the three files. The HTML is a simple single-column table layout with inline styles, cream background `#F7F3EA`, maroon headings `#5A1F2B`, and Georgia as a fallback for Spectral (email-safe).
- [ ] **Step 4: Run** them again. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "C-suite: fact sheet, write-up checks, morning email"`.

### Task 5: Server runs and the timer hook

**Files:**
- Create: `lib/csuite/csuiteServer.ts`, `lib/csuite/vercelErrors.ts`
- Modify: `app/api/internal/hq-schedule/route.ts` (call `runCsuiteIfDue` after the welcome series; its result goes in the JSON as `csuite`; a C-suite failure never changes the welcome-series result)
- Test: `lib/csuite/csuiteServer.test.ts` (pure helpers only, as below)

**Interfaces:**
- Consumes: Tasks 1–4; `sendEmail` from `lib/email/sendEmail.ts`; `createSupabaseServiceRoleClient`.
- Produces:
  - `REPORT_TO = ["cadebarone00@gmail.com","Camlatto@hotmail.com","Balatagolfapp@gmail.com"]`
  - `claimStep(db, runDate: string, step: "facts" | "email"): Promise<"claimed" | "already" | "not_installed">`. Inserts a `csuite_runs` row with status running. Unique violation `23505` → "already"; `42P01` → "not_installed".
  - `runFacts(now: Date): Promise<{ status: "ok"; score: number } | { status: "not_installed" } | { status: "failed" }>`. Loads the checklist, gets the 24-hour error count, takes the latest finished `app_releases` row's `player:true` changes vs its confirmations, then `scoreQc`. Upserts `csuite_agent_reports` for qc and marks the run done.
  - `sendMorningEmailIfDue(now: Date): Promise<{ status: "sent" | "already" | "not_installed" | "failed" }>`. Loads today's reports, the write-up (if any), and the waiting count, builds the email, sends it to `REPORT_TO` with `idempotencyKey: "csuite-email-" + runDate`, then sets `used_in_email = true`.
  - `runCsuiteIfDue(now = new Date()): Promise<{ steps: string[]; facts?: string; email?: string }>`
  - `fetchErrors24h(): Promise<number | null>` in `vercelErrors.ts`. Returns null when any of `VERCEL_API_TOKEN`/`VERCEL_PROJECT_ID`/`VERCEL_TEAM_ID` is missing or the call fails. The builder confirms the exact Vercel REST endpoint for runtime error counts in Vercel's docs before writing it, and never guesses the response fields. Unknown shape → null.
  - Pure helper, exported for tests: `releaseLinesFrom(changes: { sha: string; player: boolean }[], confirmedShas: string[]): { total: number; confirmed: number }`

- [ ] **Step 1: Write the failing test**: `releaseLinesFrom` counts only `player:true` lines, and confirmed shas that aren't in the list don't count.
- [ ] **Step 2: Run** `npx tsx --test lib/csuite/csuiteServer.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `csuiteServer.ts` (with `import "server-only"` first, matching `welcomeSeriesServer.ts`) and `vercelErrors.ts`, then wire the route.
- [ ] **Step 4: Run** `npx tsx --test lib/csuite/` and `npx tsc --noEmit -p .`. Expected: all PASS, no type errors.
- [ ] **Step 5: Manual check (local):** temporarily call `runCsuiteIfDue(new Date("2026-12-22T13:05:00Z"))` from a scratch script against a dev database where `csuite_core.sql` has run, with `RESEND_API_KEY` unset. Expected: facts "ok", email "failed" (email not configured), and a second call returns `already` for facts. Without the SQL, expect `not_installed` and the welcome series unaffected.
- [ ] **Step 6: Commit**: `git commit -m "C-suite: daily facts run and morning email on the HQ timer"`.

### Task 6: Writer endpoints (for the Claude scheduled task)

**Files:**
- Create: `app/api/internal/csuite/facts/route.ts` (GET), `app/api/internal/csuite/writeup/route.ts` (POST), `lib/csuite/writerAuth.ts`
- Test: `lib/csuite/writerAuth.test.ts`

**Interfaces:**
- Consumes: `buildFactSheet`, `validateWriteup`, `chicagoNow`.
- Produces:
  - `writerAllowed(header: string | null, token: string | undefined): boolean`. Constant-time comparison like `hq-schedule`'s `allowed`. An unset or empty token always means false.
  - GET facts → `{ ok: true, factSheet }` for today's Chicago date, or `409 { ok:false, code:"facts_not_ready" }` before the facts run is done.
  - POST writeup → validate → insert into `csuite_writeups`, then insert each draft into `csuite_queue` plus a `created` event. A second post the same date → `409 code:"already_received"`. Email already sent → stored, `200 { ok:true, note:"email_already_sent" }`. Invalid → `400 { ok:false, reason }`.
  - Both routes use `runtime = "nodejs"` and `Cache-Control: no-store`. A bad token → 401.

- [ ] **Step 1: Write the failing test**: `writerAllowed("Bearer abc","abc")` → true; `("Bearer abd","abc")` → false; `("Bearer ", "")` → false; `(null,"abc")` → false.
- [ ] **Step 2: Run** `npx tsx --test lib/csuite/writerAuth.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the helper and both routes.
- [ ] **Step 4: Run** the tests and `npx tsc --noEmit -p .`. Expected: PASS.
- [ ] **Step 5: Commit**: `git commit -m "C-suite: private facts and write-up endpoints for the writer"`.

### Task 7: Owner API and HQ screens (queue, history, checklist, release ticks, Overview box)

**Files:**
- Create: `app/api/admin/csuite/route.ts`, `lib/csuite/queueRules.ts`, `app/admin/hq/queue/page.tsx`, `components/admin/hq/csuite/QueueBoard.tsx`, `components/admin/hq/csuite/QcChecklist.tsx`, `components/admin/hq/csuite/AgentStatusBox.tsx`
- Modify: `lib/hq/navigation.ts` (add `{ slug: "queue", label: "Approvals", href: "/admin/hq/queue", icon: Inbox }` into the Business group, keeping the Business/Operations slices correct in `HqShell.tsx`; rename the Finance label to "Financials" now, with the page itself coming in Part 2), `app/admin/hq/tasks` (show `QcChecklist`), `components/admin/hq/releases/ReleasesBoard.tsx` (a "Confirmed shipped" tick per player line, owners only), and the HQ Overview (`AgentStatusBox` at the top, owners only)
- Test: `lib/csuite/queueRules.test.ts`

**Interfaces:**
- Consumes: `requireCsuiteOwner` (Task 1), the tables (Task 1), `HqUi` components.
- Produces:
  - `applyQueueAction(item: { status: "waiting" | "approved" | "sent_back"; claimedBy: string | null }, action: { type: "claim" | "approve" | "send_back" | "edit"; actor: string; note?: string; body?: string }): { ok: true; next: { status; claimedBy; body?: string }; event: { action; note: string | null } } | { ok: false; reason: string }`
  - Rules:
    - Only waiting items can change.
    - Claim sets `claimedBy`. Claiming an item someone else already claimed is allowed and moves the claim ("I've got it" takeover), and the event records it.
    - Send back needs a non-empty note.
    - Edit needs a non-empty body, keeps the item waiting, and records an edited event.
    - Approve sets approved.
  - `GET /api/admin/csuite` → `{ ok, setUp, today: { reports, emailSent, writeupReceived }, waiting: QueueItem[], history: QueueEvent[] (latest 200), checklist: ChecklistItem[] }`
  - `POST /api/admin/csuite` body is one of:
    - `{ op:"queue", id, action }`
    - `{ op:"check", slug, done, note? }`
    - `{ op:"confirm_release", releaseId, sha, confirmed }`
  - Every route call uses `requireCsuiteOwner`: signed-out → 401, forbidden → 404 (so the page doesn't exist for other admins). Pages call `notFound()` on forbidden, like `app/admin/hq/releases/page.tsx`.
  - In Part 1, approving a draft only marks it approved. Nothing is sent or posted, because there are no sending agents yet.

- [ ] **Step 1: Write the failing tests** for `applyQueueAction`: `approve waiting → approved`; `approve approved → rejected`; `send_back without note → rejected`; `send_back with note → sent_back, event note kept`; `claim by B over A → claimedBy B`; `edit empty body → rejected`; `edit → stays waiting with new body`.
- [ ] **Step 2: Run** `npx tsx --test lib/csuite/queueRules.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `queueRules.ts`, the API route, the page, and the components. They follow the HQ look (`PageHeader`, `Panel`, `Badge`, `EmptyState`, `hq.module.css`), and the not-set-up state says: "Run supabase/csuite_core.sql in the Supabase SQL Editor."
- [ ] **Step 4: Run** `npm test` and `npx tsc --noEmit -p .`. Expected: PASS, with no new failures compared to `main`.
- [ ] **Step 5: Look at it:** `npm run dev`, sign in as an owner, and open `/admin/hq/queue`, `/admin/hq/tasks`, `/admin/hq/releases` and `/admin/hq` at 390 px wide. Expected: no sideways scroll and a 16 px gutter. A non-owner admin gets a 404 on `/admin/hq/queue` and doesn't see the box on Overview.
- [ ] **Step 6: Commit**: `git commit -m "C-suite: Approvals queue with history, QC checklist, release ticks, Overview status"`.

### Task 8: The writer's instructions and the owner setup steps

**Files:**
- Create: `docs/csuite/writer-instructions.md`. This is what the Claude scheduled task follows each morning:
  1. GET facts with the bearer token.
  2. Write a `Writeup` that follows the rules in `factSheet.rules`, uses only the numbers given, and ranks the top 5 by Apple and launch first, then money in, then money saved, then everything else.
  3. POST it.
  4. On a 400, fix what the reason names and retry once.
  5. Stop.
  6. No web research on Tuesday through Sunday (Monday research comes in Part 3).
  7. Hard time limit: if the whole job passes 10 minutes, stop without posting, and the 7:00 email uses the plain version. Report `writerMinutes`.
- Create: `docs/csuite/setup.md`. Plain-English owner steps:
  - Run `supabase/csuite_core.sql`, and `supabase/hq_schedule_cron.sql` if it hasn't been run yet.
  - Add the Vercel env vars `CSUITE_WRITER_TOKEN` (a long random string), `CSUITE_OWNER_EMAILS`, and `VERCEL_API_TOKEN`/`VERCEL_PROJECT_ID`/`VERCEL_TEAM_ID`.
  - Deploy.
  - Create the Claude Code scheduled task (6:45 AM Central daily) that runs `docs/csuite/writer-instructions.md`, with the token in its settings.
  - What a good first morning looks like.

- [ ] **Step 1:** Write both docs. Check them against the Global Constraints: they name every env var the code reads, and the times match `FACTS_AT`/`EMAIL_AT`.
- [ ] **Step 2:** Run `npm test`. Expected: PASS.
- [ ] **Step 3: Commit**: `git commit -m "C-suite: writer instructions and owner setup steps"`.

---

**Not in Part 1 (comes later):** the approval-history PDF and every other PDF (Part 2 picks one PDF maker for Financials and reuses it), the CFO/CMO/Support/Sales facts and drafts, Monday research, weekly caps, sending approved drafts, and phone pings.
