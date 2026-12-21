-- supabase/golf_trip_predict_against_windows.sql
-- Predict notifications, round 2 (owner 2026-12-21, project_specs.md "Predict notifications, round 2", #4 Bets Against You,
-- grouped). A pick of 50+ coins against a player is not sent right away: it is added to that player's open 15-minute
-- window (one row per trip + player while unsent). The 5-minute reminders timer claims windows older than 15 minutes and
-- sends ONE message for each (lib/notifications/predictAgainstServer.ts). A pick that lands after the 15 minutes but
-- before the timer runs joins the same window (the open row is any unsent row).
-- Server only: RLS on with no policies; the two functions are for the service role.
-- Adds one table and two functions, deletes nothing. Safe to run more than once.
begin;

create table if not exists public.golf_trip_predict_against_windows (
  id uuid primary key default gen_random_uuid(),
  golf_trip_id uuid not null references public.golf_trips(id) on delete cascade,
  profile_id uuid not null,
  trip_name text not null,
  picks jsonb not null default '[]'::jsonb,
  opened_at timestamptz not null default now(),
  sent_at timestamptz
);
-- One open (unsent) window per trip + player.
create unique index if not exists golf_trip_predict_against_windows_open
  on public.golf_trip_predict_against_windows (golf_trip_id, profile_id) where sent_at is null;
-- The timer only looks at open windows.
create index if not exists golf_trip_predict_against_windows_opened
  on public.golf_trip_predict_against_windows (opened_at) where sent_at is null;
alter table public.golf_trip_predict_against_windows enable row level security;

-- Add one pick ({ bettor, words, coins, at }) to the player's open window, or open one. At most 50 picks kept.
create or replace function public.add_predict_against_pick(p_trip uuid, p_profile uuid, p_trip_name text, p_pick jsonb)
returns void
language sql security definer set search_path = public as $$
  insert into golf_trip_predict_against_windows as w (golf_trip_id, profile_id, trip_name, picks)
  values (p_trip, p_profile, coalesce(p_trip_name, ''), jsonb_build_array(p_pick))
  on conflict (golf_trip_id, profile_id) where sent_at is null
  do update set picks = case when jsonb_array_length(w.picks) >= 50 then w.picks else w.picks || excluded.picks end;
$$;
revoke all on function public.add_predict_against_pick(uuid, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.add_predict_against_pick(uuid, uuid, text, jsonb) to service_role;

-- Claim every window opened at least p_older_than ago (marks it sent and returns it). Atomic: two timers can't both get one.
create or replace function public.claim_predict_against_windows(p_older_than interval default '15 minutes')
returns setof public.golf_trip_predict_against_windows
language sql security definer set search_path = public as $$
  update golf_trip_predict_against_windows set sent_at = now()
  where sent_at is null and opened_at <= now() - p_older_than
  returning *;
$$;
revoke all on function public.claim_predict_against_windows(interval) from public, anon, authenticated;
grant execute on function public.claim_predict_against_windows(interval) to service_role;

commit;
