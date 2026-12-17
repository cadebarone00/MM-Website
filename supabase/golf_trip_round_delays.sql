-- supabase/golf_trip_round_delays.sql
-- Round Moments Step 5a (project_specs.md "Round Moments" -> "Step 5 plan", approved 2026-12-17): the organizer (or a
-- co-organizer) puts a turned-on round on hold for rain, frost or another reason, then resumes it.
-- * golf_trip_round_delays: one row per delay; ended_at null = play is suspended right now. At most one open per round.
-- * start_trip_round_delay / end_trip_round_delay: organizer / co-organizer only (golf_trip_runs_rounds). A second tap
--   changes nothing. Tee times are NOT moved and scores can still be entered.
--
-- Run after golf_trip_round_moments.sql. Adds only, deletes nothing. Safe to run more than once.

begin;

create table if not exists public.golf_trip_round_delays (
  id uuid primary key default gen_random_uuid(),
  golf_trip_id uuid not null references public.golf_trips(id) on delete cascade,
  round_number integer not null check (round_number between 1 and 62),
  kind text not null check (kind in ('rain', 'frost', 'other')),
  reason text check (reason is null or length(reason) <= 80),
  started_at timestamptz not null default now(),
  started_by uuid references public.profiles(id),
  ended_at timestamptz,
  ended_by uuid references public.profiles(id)
);
create unique index if not exists golf_trip_round_delays_one_open on public.golf_trip_round_delays(golf_trip_id, round_number) where ended_at is null;
create index if not exists golf_trip_round_delays_trip on public.golf_trip_round_delays(golf_trip_id, round_number, started_at desc);
alter table public.golf_trip_round_delays enable row level security;
revoke all on public.golf_trip_round_delays from public, anon, authenticated;
grant select, insert, update, delete on public.golf_trip_round_delays to service_role;

-- Start a delay. Returns { roundNumber, kind, reason, since }; while one is already on, returns that one unchanged.
create or replace function public.start_trip_round_delay(p_profile uuid, p_trip uuid, p_round_number integer, p_kind text, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_round golf_trip_rounds;
  v_delay golf_trip_round_delays;
begin
  if not golf_trip_runs_rounds(p_profile, p_trip) then
    raise exception 'Only the organizer can delay a round.' using errcode = '42501';
  end if;
  if p_kind is null or p_kind not in ('rain', 'frost', 'other') then raise exception 'Pick rain, frost or other.' using errcode = '22023'; end if;
  if p_kind = 'other' and nullif(btrim(coalesce(p_reason, '')), '') is null then raise exception 'Type the reason for the delay.' using errcode = '22023'; end if;
  select * into v_round from golf_trip_rounds where golf_trip_id = p_trip and round_number = p_round_number for update;
  if v_round.id is null then raise exception 'Round not found.' using errcode = 'P0002'; end if;
  if v_round.turned_on_at is null then raise exception 'Turn the round on first.' using errcode = '22023'; end if;
  select * into v_delay from golf_trip_round_delays where golf_trip_id = p_trip and round_number = p_round_number and ended_at is null;
  if v_delay.id is null then
    insert into golf_trip_round_delays (golf_trip_id, round_number, kind, reason, started_by)
    values (p_trip, p_round_number, p_kind, case when p_kind = 'other' then left(btrim(p_reason), 80) else null end, p_profile)
    returning * into v_delay;
  end if;
  return jsonb_build_object('roundNumber', v_delay.round_number, 'kind', v_delay.kind, 'reason', v_delay.reason, 'since', v_delay.started_at, 'id', v_delay.id);
end;
$$;
revoke all on function public.start_trip_round_delay(uuid, uuid, integer, text, text) from public, anon, authenticated;
grant execute on function public.start_trip_round_delay(uuid, uuid, integer, text, text) to service_role;

-- Resume play. Returns { roundNumber, resumedAt, id } (null id = nothing was on).
create or replace function public.end_trip_round_delay(p_profile uuid, p_trip uuid, p_round_number integer)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_delay golf_trip_round_delays;
begin
  if not golf_trip_runs_rounds(p_profile, p_trip) then
    raise exception 'Only the organizer can resume a round.' using errcode = '42501';
  end if;
  update golf_trip_round_delays set ended_at = now(), ended_by = p_profile
    where golf_trip_id = p_trip and round_number = p_round_number and ended_at is null
    returning * into v_delay;
  return jsonb_build_object('roundNumber', p_round_number, 'resumedAt', v_delay.ended_at, 'id', v_delay.id);
end;
$$;
revoke all on function public.end_trip_round_delay(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.end_trip_round_delay(uuid, uuid, integer) to service_role;

commit;
