-- supabase/live_follows.sql
-- Balata Live → Follow (project_specs.md "Balata Live — Follow", owner 2026-12-16).
-- One row per follow of a trip / tournament / league by a signed-in account. Following needs an account (owner 2026-12-16):
-- signed out, nothing is saved.
--
-- Access: service role only (the app's server checks who's asking). No policies on purpose.
-- Prerequisites: profiles. Safe to run more than once.
-- NOT run yet. Owner runs it in Supabase → SQL Editor.

begin;

create table if not exists public.live_follows (
  id uuid primary key default gen_random_uuid(),
  event_kind text not null check (event_kind in ('trip', 'tournament', 'league')),
  event_id uuid not null,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create unique index if not exists live_follows_account on public.live_follows (event_kind, event_id, profile_id);
create index if not exists live_follows_event on public.live_follows (event_kind, event_id, created_at desc);

alter table public.live_follows enable row level security;
revoke all on public.live_follows from anon, authenticated;

-- Each follower update goes out once per event + moment ("round:2:started", "round:2:final", "trip:final"), whichever path
-- (Start all, a group's Start round, the last card) gets there first.
create table if not exists public.live_follow_notices (
  event_kind text not null check (event_kind in ('trip', 'tournament', 'league')),
  event_id uuid not null,
  notice text not null check (char_length(notice) between 1 and 60),
  sent_at timestamptz not null default now(),
  primary key (event_kind, event_id, notice)
);
alter table public.live_follow_notices enable row level security;
revoke all on public.live_follow_notices from anon, authenticated;

commit;

-- Undo (development only):
--   drop table public.live_follow_notices;
--   drop table public.live_follows;
