-- supabase/live_follows.sql
-- Balata Live → Follow (project_specs.md "Balata Live — Follow", owner 2026-12-16).
-- One row per follow of a trip / tournament / league: either a signed-in account (profile_id; gets updates) or a
-- signed-out browser (browser_id = our random cookie; counted only). ip_hash (salted sha256) only limits signed-out follows.
--
-- Access: service role only (the app's server checks who's asking). No policies on purpose.
-- Prerequisites: profiles. Safe to run more than once.
-- NOT run yet. Owner runs it in Supabase → SQL Editor.

begin;

create table if not exists public.live_follows (
  id uuid primary key default gen_random_uuid(),
  event_kind text not null check (event_kind in ('trip', 'tournament', 'league')),
  event_id uuid not null,
  profile_id uuid references public.profiles(id) on delete cascade,
  browser_id text check (char_length(browser_id) between 22 and 64),
  ip_hash text check (char_length(ip_hash) <= 128),
  created_at timestamptz not null default now(),
  check ((profile_id is null) <> (browser_id is null))
);

-- Not partial on purpose: upsert's ON CONFLICT (cols) can't use a partial index; NULLs are distinct, so it's the same rule.
create unique index if not exists live_follows_account on public.live_follows (event_kind, event_id, profile_id);
create unique index if not exists live_follows_browser on public.live_follows (event_kind, event_id, browser_id);
create index if not exists live_follows_event on public.live_follows (event_kind, event_id, created_at desc);
create index if not exists live_follows_ip on public.live_follows (ip_hash, created_at) where ip_hash is not null;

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
