-- supabase/round_game_money.sql
-- Profile → Stats: game P&L (project_specs.md "Stats trend graph + game P&L", owner 2026-11-30).
--   round_game_money  each player's final $ from a Play round's game (game + side games + earlier games after a
--                     "Next hole" change), saved by the server when the round ends. Guests have none.
-- Access: server only (service-role key). The app only ever sees its own rows, through /api/app/profile.
-- Prerequisites: schema.sql (profiles). Safe to run more than once.
-- Undo: drop table public.round_game_money;

create table if not exists public.round_game_money (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  -- The Play round (shared_rounds.id). Text so trip / league games can add their own keys later.
  round_key text not null check (length(round_key) between 1 and 200),
  date_played date not null,
  game text not null check (length(game) between 1 and 60),
  money numeric(10, 2) not null check (money between -100000 and 100000),
  created_at timestamptz not null default now(),
  primary key (profile_id, round_key)
);
create index if not exists round_game_money_profile on public.round_game_money (profile_id, date_played desc);
alter table public.round_game_money enable row level security;
-- No policies on purpose: browsers and the app can't read or write it directly.
revoke all on table public.round_game_money from public, anon, authenticated;
grant select, insert, update, delete on table public.round_game_money to service_role;
