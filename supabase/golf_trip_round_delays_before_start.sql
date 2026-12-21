-- supabase/golf_trip_round_delays_before_start.sql
-- Round delays before the round starts (owner 2026-12-21: "if there's a delay before the round that halts it from
-- starting, we need that"). The organizer / co-organizer can now start a rain, frost or other delay on a round that
-- hasn't been started yet. Same function as golf_trip_round_delays.sql without the "Turn the round on first" check.
-- Run after golf_trip_round_delays.sql. Changes one function, deletes nothing. Safe to run more than once.
begin;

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

commit;
