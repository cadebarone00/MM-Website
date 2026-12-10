-- My own round's switches while it's LIVE (project_specs.md "Round settings gear on my own LIVE round", owner 2026-12-08).
-- One row per golfer per live round (round_key = "<kind>:<source>": play:<id>, trip:<trip>:<round>, tourney:<id>:<round>,
-- league:<id>). When the round is saved the choice is copied onto player_rounds (round_private / engagement_off).
--
--   round_private    true = the live round is hidden from everyone but the golfer (Playing tab, live page, pushes).
--   engagement_off   true = comments & reactions hidden from everyone (golfer too) and closed; kept saved.
--
-- Access: service role only (the app's server checks the golfer). No policies on purpose.
-- Prerequisites: profiles, round_posts.sql. Safe to run more than once.
-- RUN in prod by Cade 2026-12-10.

begin;

create table if not exists public.live_round_settings (
  player uuid not null references public.profiles(id) on delete cascade,
  round_key text not null check (char_length(round_key) between 3 and 200),
  round_private boolean not null default false,
  engagement_off boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (player, round_key)
);

alter table public.live_round_settings enable row level security;
revoke all on public.live_round_settings from anon, authenticated;

commit;

-- Undo (development only):
--   drop table public.live_round_settings;
