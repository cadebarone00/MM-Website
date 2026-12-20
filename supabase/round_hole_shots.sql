-- supabase/round_hole_shots.sql
-- GPS scoring plan 3 (docs/superpowers/specs/2026-12-18-gps-scoring-design.md): the shots each golfer drops on the
-- map, kept per hole of a round.
-- What it adds:
-- * round_hole_shots: one row per golfer per hole of one round (a trip round or a Play round). Every row is that
--   golfer's own; nobody else's phone ever sees it. Saving a hole again replaces that golfer's row for the hole.
-- * save_round_hole_shots / round_hole_shots_for: the server calls these with the signed-in user's id
--   (service-role key only).
-- Who may save and read (same rules as round_hole_markers.sql):
--   trip rounds: an accepted member of the trip, or the organizer / a co-organizer;
--   Play rounds (shared_rounds.sql): the host or a joined player.
--
-- How to run: the owner pastes this whole file into Supabase -> SQL Editor and presses Run.
-- Prerequisites: golf_trips.sql, golf_trip_co_organizers.sql, golf_trip_round_moments.sql (golf_trip_runs_rounds) and
-- shared_rounds.sql already run. Adds only; changes and deletes nothing that is already there. Safe to run more
-- than once (create table if not exists, create or replace function).

begin;

create table if not exists public.round_hole_shots (
  id uuid primary key default gen_random_uuid(),
  scope text not null check (scope in ('trip', 'play')),
  round_id uuid not null,
  profile_id uuid not null,
  hole integer not null check (hole between 1 and 18),
  shots jsonb not null,
  updated_at timestamptz not null default now(),
  unique (scope, round_id, profile_id, hole)
);
create index if not exists round_hole_shots_player on public.round_hole_shots (scope, round_id, profile_id);
alter table public.round_hole_shots enable row level security;
revoke all on public.round_hole_shots from public, anon, authenticated;
grant select, insert, update, delete on public.round_hole_shots to service_role;

-- Raises unless p_profile is on this round. 42501 no profile / not allowed, 22023 bad scope, P0002 unknown round.
create or replace function public.round_hole_shots_check(p_profile uuid, p_scope text, p_round uuid)
returns void
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_trip uuid;
begin
  if p_profile is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  if p_scope is null or p_scope not in ('trip', 'play') then raise exception 'Pick trip or play.' using errcode = '22023'; end if;
  if p_scope = 'trip' then
    select golf_trip_id into v_trip from golf_trip_rounds where id = p_round;
    if v_trip is null then raise exception 'Round not found.' using errcode = 'P0002'; end if;
    if not exists (select 1 from golf_trip_members where golf_trip_id = v_trip and profile_id = p_profile and invitation_status = 'accepted')
       and not golf_trip_runs_rounds(p_profile, v_trip) then
      raise exception 'You''re not on this trip.' using errcode = '42501';
    end if;
  else
    if not exists (select 1 from shared_rounds where id = p_round) then raise exception 'Round not found.' using errcode = 'P0002'; end if;
    if not (shared_round_is_host(p_profile, p_round)
        or exists (select 1 from shared_round_players where round_id = p_round and profile_id = p_profile and status = 'joined')) then
      raise exception 'You''re not in this round.' using errcode = '42501';
    end if;
  end if;
end;
$$;

-- Save p_profile's shots for one hole. Replaces their earlier save for that hole. Returns { status: 'saved' }.
-- 22023 when the hole is not 1 to 18, the shots are not a JSON object, or they are bigger than 16 kB.
create or replace function public.save_round_hole_shots(p_profile uuid, p_scope text, p_round uuid, p_hole integer, p_shots jsonb)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_profile is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  if p_hole is null or p_hole not between 1 and 18 then raise exception 'Hole must be 1 to 18.' using errcode = '22023'; end if;
  if p_shots is null or jsonb_typeof(p_shots) <> 'object' then raise exception 'Shots must be an object.' using errcode = '22023'; end if;
  if pg_column_size(p_shots) > 16384 then raise exception 'Too many shots on one hole.' using errcode = '22023'; end if;
  perform round_hole_shots_check(p_profile, p_scope, p_round);
  insert into round_hole_shots (scope, round_id, profile_id, hole, shots)
    values (p_scope, p_round, p_profile, p_hole, p_shots)
    on conflict (scope, round_id, profile_id, hole) do update set shots = excluded.shots, updated_at = now();
  return jsonb_build_object('status', 'saved');
end;
$$;

-- p_profile's own saved shots on this round, by hole. Never anyone else's.
create or replace function public.round_hole_shots_for(p_profile uuid, p_scope text, p_round uuid)
returns table (hole integer, shots jsonb, updated_at timestamptz)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform round_hole_shots_check(p_profile, p_scope, p_round);
  return query select s.hole, s.shots, s.updated_at from round_hole_shots s
    where s.scope = p_scope and s.round_id = p_round and s.profile_id = p_profile
    order by s.hole;
end;
$$;

revoke all on function public.round_hole_shots_check(uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.save_round_hole_shots(uuid, text, uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.save_round_hole_shots(uuid, text, uuid, integer, jsonb) to service_role;
revoke all on function public.round_hole_shots_for(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.round_hole_shots_for(uuid, text, uuid) to service_role;

commit;

notify pgrst, 'reload schema';

-- Undo (deletes every saved shot):
--   drop function if exists public.round_hole_shots_for(uuid, text, uuid);
--   drop function if exists public.save_round_hole_shots(uuid, text, uuid, integer, jsonb);
--   drop function if exists public.round_hole_shots_check(uuid, text, uuid);
--   drop table if exists public.round_hole_shots;
