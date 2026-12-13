-- Live drills (docs/superpowers/specs/2026-12-12-live-drills-design.md, owner 2026-12-12).
-- One row each time a golfer taps Start Drill. Friends see it live in Friends (red LIVE) until it's finished, then gold
-- FINAL for the rest of that day. A drill never finished stops showing after 3 hours.
--
--   drill_id     the app's drill id, e.g. "around-the-world" (mobile/src/lib/drills.ts)
--   drill_name   the drill's name when it was started, e.g. "Around the World"
--   section      Long Game / Irons / Short Game / Putting
--   score        what the card shows on the right; empty until each drill's scoring rules are built
--   finished_at  empty = still doing it
--
-- Access: service role only (the app's server checks the golfer). No policies on purpose.
-- Prerequisites: profiles. Safe to run more than once.

begin;

create table if not exists public.drill_sessions (
  id uuid primary key default gen_random_uuid(),
  player uuid not null references public.profiles(id) on delete cascade,
  drill_id text not null check (char_length(drill_id) between 1 and 60),
  drill_name text not null check (char_length(drill_name) between 1 and 80),
  section text check (section is null or char_length(section) <= 40),
  score text check (score is null or char_length(score) <= 40),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists drill_sessions_player_started on public.drill_sessions (player, started_at desc);

alter table public.drill_sessions enable row level security;
revoke all on public.drill_sessions from anon, authenticated;

commit;

-- Undo (development only):
--   drop table public.drill_sessions;
