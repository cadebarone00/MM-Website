-- Balata AI C-suite, Part 1 (docs/superpowers/specs/2026-12-21-ai-csuite-design.md, approved 2026-12-21).
-- 1. A record of each morning's runs (facts at 6:30, email at 7:00 Central), so each happens once a day.
-- 2. Each agent's daily score and facts, and Claude's daily write-up.
-- 3. The approval queue and its permanent history (who approved or sent back what, and when).
-- 4. The QC checklist (Apple must-haves + launch checklist), seeded below, and "confirmed shipped" ticks on release notes.
-- Safe to run more than once. Additive only: nothing existing changes. Run app_releases.sql first (release ticks point at it).

create extension if not exists pgcrypto;

create table if not exists public.csuite_runs (
  run_date date not null,
  step text not null check (step in ('facts', 'email')),
  status text not null default 'running' check (status in ('running', 'done', 'failed')),
  detail jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  primary key (run_date, step)
);

create table if not exists public.csuite_agent_reports (
  run_date date not null,
  agent text not null check (agent in ('qc', 'cfo', 'cmo', 'support', 'sales')),
  score int,
  max_score int not null,
  facts jsonb not null,
  created_at timestamptz not null default now(),
  primary key (run_date, agent)
);

create table if not exists public.csuite_writeups (
  run_date date primary key,
  writeup jsonb not null,
  received_at timestamptz not null default now(),
  used_in_email boolean not null default false
);

create table if not exists public.csuite_queue (
  id uuid primary key default gen_random_uuid(),
  agent text not null check (agent in ('qc', 'cfo', 'cmo', 'support', 'sales')),
  kind text not null,
  title text not null,
  body text not null,
  status text not null default 'waiting' check (status in ('waiting', 'approved', 'sent_back')),
  claimed_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists csuite_queue_status_idx on public.csuite_queue (status, created_at);

create table if not exists public.csuite_queue_events (
  id bigserial primary key,
  item_id uuid not null references public.csuite_queue (id) on delete cascade,
  action text not null check (action in ('created', 'claimed', 'approved', 'sent_back', 'edited')),
  actor uuid,
  note text,
  at timestamptz not null default now()
);
create index if not exists csuite_queue_events_at_idx on public.csuite_queue_events (at desc);

create table if not exists public.csuite_checklist (
  slug text primary key,
  grp text not null check (grp in ('apple', 'launch')),
  label text not null,
  due_date date,
  sort int not null,
  done_at timestamptz,
  done_by uuid,
  note text
);

create table if not exists public.csuite_release_confirmations (
  release_id uuid not null references public.app_releases (id) on delete cascade,
  sha text not null,
  confirmed_by uuid,
  confirmed_at timestamptz not null default now(),
  primary key (release_id, sha)
);

-- No policies on purpose: only the server (service role) reads or writes these, after checking the person is Cade or Cam.
alter table public.csuite_runs enable row level security;
alter table public.csuite_agent_reports enable row level security;
alter table public.csuite_writeups enable row level security;
alter table public.csuite_queue enable row level security;
alter table public.csuite_queue_events enable row level security;
alter table public.csuite_checklist enable row level security;
alter table public.csuite_release_confirmations enable row level security;
revoke all on public.csuite_runs, public.csuite_agent_reports, public.csuite_writeups, public.csuite_queue,
  public.csuite_queue_events, public.csuite_checklist, public.csuite_release_confirmations from anon, authenticated;
revoke all on sequence public.csuite_queue_events_id_seq from anon, authenticated;

-- The QC checklist. Apple must-haves are a fixed list; the launch items come from docs/launch-checklist-2026-12.md
-- sections A2 to A5 (items already ticked there start ticked; "[~]" items that moved elsewhere are left out).
-- Running this again never overwrites a tick made in HQ.
insert into public.csuite_checklist (slug, grp, label, due_date, sort, done_at) values
  ('apple-legal-pages', 'apple', 'Privacy Policy, Terms and Community Guidelines are live on the website and linked in Settings', '2026-12-27', 10, now()),
  ('apple-mailing-address', 'apple', 'A mailing address for Barone Latto LLC is filled in on the Privacy Policy and Terms', '2026-12-27', 15, null),
  ('apple-signup-open', 'apple', 'Sign-up is switched to open', '2026-12-27', 20, null),
  ('apple-word-filter', 'apple', 'The message word filter covers DMs, trip chat and round comments', '2026-12-27', 30, now()),
  ('apple-block-report', 'apple', 'Blocking and reporting work everywhere people can post', '2026-12-27', 40, now()),
  ('apple-bans', 'apple', 'Admins can ban someone for good or for a set time, and act on reports within 24 hours', '2026-12-27', 50, now()),
  ('apple-deletion-levels', 'apple', 'Deleting one thing doesn''t wipe everything', '2026-12-27', 60, null),
  ('apple-review-login', 'apple', 'Apple''s reviewer has a working demo login', '2026-12-27', 70, null),
  ('apple-store-listing', 'apple', 'The App Store listing has screenshots, description, privacy answers and a support link', '2026-12-27', 80, null),
  ('launch-balata-live', 'launch', 'Balata Live is finished', '2026-12-27', 110, null),
  ('launch-predict-notifications', 'launch', 'Predict notifications round 2 is built', '2026-12-27', 120, null),
  ('launch-pairs-leaderboard', 'launch', 'The Pairs leaderboard works', '2026-12-27', 130, null),
  ('launch-ease-of-settings', 'launch', 'Settings are easy to use', '2026-12-27', 140, null),
  ('launch-trip-onboarding', 'launch', 'Trip onboarding is fixed', '2026-12-27', 150, null),
  ('launch-singles-in-settings', 'launch', 'Pairs trips get Singles in settings', '2026-12-27', 210, null),
  ('launch-two-teams', 'launch', 'Two teams are available with two players', '2026-12-27', 220, now()),
  ('launch-live-sheet-slide', 'launch', 'The live sheet slides down from anywhere, not only the top', '2026-12-27', 230, now()),
  ('launch-play-swipe', 'launch', 'Swiping left on Play opens the menu again', '2026-12-27', 240, now()),
  ('launch-trip-invites', 'launch', 'Trip invitations to friends work', '2026-12-27', 250, now()),
  ('launch-notification-button', 'launch', '"Turn on notifications" goes to iPhone Settings', '2026-12-27', 260, now()),
  ('launch-mm-landing', 'launch', 'The Maroon Masters has a landing page when you go into it', '2027-01-04', 310, null),
  ('launch-starting-reminders', 'launch', 'Starting-soon reminders and the "not set up right" warning work', '2027-01-04', 320, now()),
  ('launch-spectator-links', 'launch', 'Spectator Balata Live links are open to the public', '2027-01-04', 330, now()),
  ('launch-two-phone-live-test', 'launch', 'The live round features are tested on two phones', '2027-01-04', 340, null),
  ('launch-notification-runthrough', 'launch', 'Every notification type is checked on a real phone', '2027-01-04', 350, null),
  ('launch-release-notes', 'launch', 'Release notes are saved automatically for every build', '2026-12-27', 410, now()),
  ('launch-prod-sql', 'launch', 'The waiting SQL files are run in production', '2026-12-27', 420, null),
  ('launch-deploy-and-build', 'launch', 'The website is deployed, then one TestFlight build, then a two-phone test', '2026-12-27', 430, null)
on conflict (slug) do nothing;

-- Check it: the tables exist (empty to start) and the checklist is seeded.
select grp, count(*) as items, count(done_at) as ticked from public.csuite_checklist group by grp order by grp;
select (select count(*) from public.csuite_runs) as runs, (select count(*) from public.csuite_queue) as queue_items;
