-- supabase/round_alerts.sql
-- Round alerts, Part 2 of the round sheet spec (docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md,
-- plan docs/superpowers/plans/2026-12-24-round-alerts.md): 59 Watch, PR Watch, birdie streaks, eagles, aces, the turn,
-- running hot, struggling.
--   round_alerts_sent      each alert goes out once per golfer's round (a re-saved hole never sends it again)
--   round_alert_baseline   the golfer's scoring average to par, best 18 and 18-hole count, frozen at the round's first
--                          check, so the server doesn't load every saved round on every hole
--   live_round_settings.struggling_off   the golfer's "Struggling alerts" switch in the round gear (on by default)
-- Access: service role only. Prerequisites: live_round_settings.sql. Safe to run more than once.
-- NOT run yet. Owner runs it in Supabase → SQL Editor.

begin;

create table if not exists public.round_alerts_sent (
  round_key text not null check (char_length(round_key) between 3 and 200),
  player uuid not null references public.profiles(id) on delete cascade,
  event text not null check (char_length(event) between 1 and 40),
  sent_at timestamptz not null default now(),
  primary key (round_key, player, event)
);
alter table public.round_alerts_sent enable row level security;
revoke all on public.round_alerts_sent from anon, authenticated;

create or replace function public.claim_round_alert(p_key text, p_player uuid, p_event text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  insert into round_alerts_sent (round_key, player, event) values (p_key, p_player, p_event) on conflict do nothing;
  get diagnostics v_count = row_count;
  return v_count = 1;
end $$;
revoke all on function public.claim_round_alert(text, uuid, text) from public, anon, authenticated;
grant execute on function public.claim_round_alert(text, uuid, text) to service_role;

create table if not exists public.round_alert_baseline (
  round_key text not null check (char_length(round_key) between 3 and 200),
  player uuid not null references public.profiles(id) on delete cascade,
  average_to_par numeric,
  scoring_average numeric,
  best_total integer,
  eighteens integer not null default 0,
  made_at timestamptz not null default now(),
  primary key (round_key, player)
);
alter table public.round_alert_baseline enable row level security;
revoke all on public.round_alert_baseline from anon, authenticated;

alter table public.live_round_settings add column if not exists struggling_off boolean not null default false;

commit;

-- Undo (development only):
--   alter table public.live_round_settings drop column if exists struggling_off;
--   drop table if exists public.round_alert_baseline;
--   drop function if exists public.claim_round_alert(text, uuid, text);
--   drop table if exists public.round_alerts_sent;
