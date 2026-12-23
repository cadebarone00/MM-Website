-- supabase/round_follows_likes.sql
-- Round sheet top bar (docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md, owner 2026-12-23):
-- Follow Round + Like on ONE golfer's round. Every row is (round key, golfer, person), so following Cam in a trip round
-- never follows his playing partners. Round key = the same key comments use (lib/platform/liveRoundEngagement.ts roundKey,
-- the canonical key for a saved round), so a round's likes and follows carry from live to its saved page.
--
-- No ended_at: "after the card is submitted" is worked out from the live round's status, so no submit route needs a change.
-- After submit nobody can follow; the list stays; a follower can remove themselves (delete their row).
-- Following or liking needs an account (profile ids NOT NULL).
--
-- Access: service role only (the app's server checks who's asking). No policies on purpose.
-- Prerequisites: profiles. Safe to run more than once.
-- NOT run yet. Owner runs it in Supabase → SQL Editor.

begin;

create table if not exists public.round_follows (
  id uuid primary key default gen_random_uuid(),
  round_key text not null check (char_length(round_key) between 3 and 200),
  player uuid not null references public.profiles(id) on delete cascade,
  follower uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create unique index if not exists round_follows_one on public.round_follows (round_key, player, follower);
create index if not exists round_follows_round on public.round_follows (round_key, player, created_at desc);
-- "Rounds I follow" (Part 2 follower alerts).
create index if not exists round_follows_follower on public.round_follows (follower, created_at desc);
alter table public.round_follows enable row level security;
revoke all on public.round_follows from anon, authenticated;

create table if not exists public.round_likes (
  id uuid primary key default gen_random_uuid(),
  round_key text not null check (char_length(round_key) between 3 and 200),
  player uuid not null references public.profiles(id) on delete cascade,
  liker uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create unique index if not exists round_likes_one on public.round_likes (round_key, player, liker);
create index if not exists round_likes_round on public.round_likes (round_key, player, created_at desc);
alter table public.round_likes enable row level security;
revoke all on public.round_likes from anon, authenticated;

commit;

-- Undo (development only):
--   drop table public.round_likes;
--   drop table public.round_follows;
