-- supabase/round_hole_markers.sql
-- GPS scoring plan 2 (docs/superpowers/specs/2026-12-18-gps-scoring-design.md): where today's tee box and pin are,
-- dropped by players on the course.
-- * round_hole_markers: one row per saved marker (a tee or a pin on one hole of one round).
--     owner_profile_id null = shared with the whole round (trip "pin setters" mode);
--     owner_profile_id set  = that player's own marker (trip "everyone sets their own" mode, and every Play round).
--   First save wins: unique indexes keep one shared marker per round, hole and kind (one per player for personal ones);
--   a second save gets "already_set" with the marker that is there. Changing a marker needs its current revision,
--   and every old spot is kept in "previous" (oldest first).
-- * Who may save on a trip round reads golf_trip_setup.settings (lib/platform/tripGpsScoring.ts):
--     teesAndPins = 'setters' -> shared markers only, by accepted members in pinSetters or the organizer / co-organizers;
--     anything else ('own')    -> personal markers only, by any accepted member.
--   Play rounds (shared_rounds.sql): personal markers only, by the host or a joined player.
--   Reading (round_hole_markers_for) also follows the current mode: 'setters' lists only the shared markers, any other
--   mode only the caller's own. Switching mode mid-trip hides the other mode's markers (nothing is deleted); switching
--   back shows them again.
-- * set_round_hole_marker / change_round_hole_marker / round_hole_markers_for: the server calls these with the
--   signed-in user's id (service-role key only).
--
-- Prerequisites: golf_trips.sql, golf_trip_setup.sql, golf_trip_round_moments.sql (golf_trip_runs_rounds) and
-- shared_rounds.sql already run. Adds only, deletes nothing. Safe to run more than once.

begin;

create table if not exists public.round_hole_markers (
  id uuid primary key default gen_random_uuid(),
  golf_trip_round_id uuid references public.golf_trip_rounds(id) on delete cascade,
  shared_round_id uuid references public.shared_rounds(id) on delete cascade,
  owner_profile_id uuid,
  hole integer not null check (hole between 1 and 18),
  kind text not null check (kind in ('tee', 'pin')),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  set_by uuid not null,
  set_at timestamptz not null default now(),
  revision integer not null default 1 check (revision >= 1),
  previous jsonb not null default '[]' check (jsonb_typeof(previous) = 'array'),
  check ((golf_trip_round_id is null) <> (shared_round_id is null)),
  -- Play rounds are always personal.
  check (shared_round_id is null or owner_profile_id is not null)
);
create unique index if not exists round_hole_markers_trip_shared on public.round_hole_markers (golf_trip_round_id, hole, kind)
  where owner_profile_id is null;
create unique index if not exists round_hole_markers_trip_own on public.round_hole_markers (golf_trip_round_id, owner_profile_id, hole, kind)
  where owner_profile_id is not null;
create unique index if not exists round_hole_markers_play_own on public.round_hole_markers (shared_round_id, owner_profile_id, hole, kind);
create index if not exists round_hole_markers_trip_round on public.round_hole_markers (golf_trip_round_id);
create index if not exists round_hole_markers_play_round on public.round_hole_markers (shared_round_id);
alter table public.round_hole_markers enable row level security;
revoke all on public.round_hole_markers from public, anon, authenticated;
grant select, insert, update, delete on public.round_hole_markers to service_role;

-- One marker the way the server reads it: the row plus the name of who set it.
create or replace function public.round_hole_marker_json(m public.round_hole_markers)
returns jsonb
language sql stable security definer set search_path = public as $$
  select to_jsonb(m) || jsonb_build_object('set_by_name', (select p.display_name from profiles p where p.id = m.set_by));
$$;

-- Raises unless p_profile may save (p_shared = true: a shared marker; false: their own) on this round.
-- 22023 bad scope, P0002 unknown round, 42501 not allowed.
create or replace function public.round_hole_marker_check(p_profile uuid, p_scope text, p_round uuid, p_shared boolean)
returns void
language plpgsql stable security definer set search_path = public as $$
declare
  v_trip uuid;
  v_settings jsonb;
  v_setters boolean;
begin
  if p_scope is null or p_scope not in ('trip', 'play') then raise exception 'Pick trip or play.' using errcode = '22023'; end if;
  if p_shared is null then raise exception 'Say whether the marker is shared.' using errcode = '22023'; end if;
  if p_scope = 'trip' then
    select golf_trip_id into v_trip from golf_trip_rounds where id = p_round;
    if v_trip is null then raise exception 'Round not found.' using errcode = 'P0002'; end if;
    select coalesce(settings, '{}'::jsonb) into v_settings from golf_trip_setup where golf_trip_id = v_trip;
    v_setters := coalesce(v_settings->>'teesAndPins', '') = 'setters';
    if p_shared then
      -- A pin setter must still be an accepted member; ids in settings may be any case.
      if not v_setters or not (
           (jsonb_typeof(v_settings->'pinSetters') = 'array'
             and exists (select 1 from jsonb_array_elements_text(v_settings->'pinSetters') s where lower(s) = p_profile::text)
             and exists (select 1 from golf_trip_members where golf_trip_id = v_trip and profile_id = p_profile and invitation_status = 'accepted'))
           or golf_trip_runs_rounds(p_profile, v_trip)) then
        raise exception 'Only a pin setter or the organizer can set this.' using errcode = '42501';
      end if;
    else
      if v_setters or not exists (select 1 from golf_trip_members where golf_trip_id = v_trip and profile_id = p_profile and invitation_status = 'accepted') then
        raise exception 'You can''t set your own markers on this round.' using errcode = '42501';
      end if;
    end if;
  else
    if not exists (select 1 from shared_rounds where id = p_round) then raise exception 'Round not found.' using errcode = 'P0002'; end if;
    if p_shared or not (shared_round_is_host(p_profile, p_round)
        or exists (select 1 from shared_round_players where round_id = p_round and profile_id = p_profile and status = 'joined')) then
      raise exception 'You''re not in this round.' using errcode = '42501';
    end if;
  end if;
end;
$$;

-- Save a tee or pin. Returns { status: 'saved' | 'already_set', marker }. First save wins: when that marker is
-- already there (even saved a moment ago by another phone), nothing changes and the saved one comes back.
create or replace function public.set_round_hole_marker(p_profile uuid, p_scope text, p_round uuid, p_hole integer, p_kind text,
  p_lat double precision, p_lng double precision, p_shared boolean)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_row round_hole_markers;
  v_owner uuid := case when p_shared then null else p_profile end;
begin
  if p_hole is null or p_hole not between 1 and 18 then raise exception 'Hole must be 1 to 18.' using errcode = '22023'; end if;
  if p_kind is null or p_kind not in ('tee', 'pin') then raise exception 'Pick tee or pin.' using errcode = '22023'; end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'That spot is not on the map.' using errcode = '22023';
  end if;
  perform round_hole_marker_check(p_profile, p_scope, p_round, p_shared);
  insert into round_hole_markers (golf_trip_round_id, shared_round_id, owner_profile_id, hole, kind, lat, lng, set_by)
    values (case when p_scope = 'trip' then p_round end, case when p_scope = 'play' then p_round end, v_owner, p_hole, p_kind, p_lat, p_lng, p_profile)
    on conflict do nothing
    returning * into v_row;
  if v_row.id is not null then
    return jsonb_build_object('status', 'saved', 'marker', round_hole_marker_json(v_row));
  end if;
  select * into v_row from round_hole_markers m
    where (case when p_scope = 'trip' then m.golf_trip_round_id else m.shared_round_id end) = p_round
      and m.owner_profile_id is not distinct from v_owner and m.hole = p_hole and m.kind = p_kind;
  return jsonb_build_object('status', 'already_set', 'marker', round_hole_marker_json(v_row));
end;
$$;

-- Move a marker. The marker must belong to the round the caller names (p_scope + p_round): a marker on any other
-- round answers "not found", exactly like an unknown marker, before any permission is looked at.
-- Same permission as setting it (a shared one by a current pin setter or the organizer /
-- co-organizer, a personal one only by its owner). Returns { status: 'changed' | 'stale', marker }; stale = someone
-- changed it since p_expected_revision, and the current marker comes back unchanged.
-- (The first version took no scope or round; it was never run in production, so it is replaced.)
drop function if exists public.change_round_hole_marker(uuid, uuid, integer, double precision, double precision);
create or replace function public.change_round_hole_marker(p_profile uuid, p_scope text, p_round uuid, p_marker uuid,
  p_expected_revision integer, p_lat double precision, p_lng double precision)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_row round_hole_markers;
begin
  if p_scope is null or p_scope not in ('trip', 'play') then raise exception 'Pick trip or play.' using errcode = '22023'; end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'That spot is not on the map.' using errcode = '22023';
  end if;
  select * into v_row from round_hole_markers where id = p_marker for update;
  if v_row.id is null
     or (case when p_scope = 'trip' then v_row.golf_trip_round_id else v_row.shared_round_id end) is distinct from p_round then
    raise exception 'Marker not found.' using errcode = 'P0002';
  end if;
  perform round_hole_marker_check(p_profile, p_scope, p_round, v_row.owner_profile_id is null);
  if v_row.owner_profile_id is not null and v_row.owner_profile_id <> p_profile then
    raise exception 'Only its owner can move this marker.' using errcode = '42501';
  end if;
  if p_expected_revision is distinct from v_row.revision then
    return jsonb_build_object('status', 'stale', 'marker', round_hole_marker_json(v_row));
  end if;
  update round_hole_markers set
    previous = previous || jsonb_build_array(jsonb_build_object('lat', lat, 'lng', lng, 'set_by', set_by, 'set_at', set_at)),
    lat = p_lat, lng = p_lng, set_by = p_profile, set_at = now(), revision = revision + 1
    where id = p_marker returning * into v_row;
  return jsonb_build_object('status', 'changed', 'marker', round_hole_marker_json(v_row));
end;
$$;

-- The markers p_profile scores against, by hole then kind. Only for people on the round
-- (trip: accepted member or organizer / co-organizer; play: host or joined player).
-- Trip rounds follow the CURRENT "Tees and pins" mode: 'setters' -> the shared markers only; anything else -> p_profile's
-- own only. Markers saved under the other mode stay in the table untouched and come back if the mode is switched back.
-- Play rounds: p_profile's own (they never have shared ones).
create or replace function public.round_hole_markers_for(p_profile uuid, p_scope text, p_round uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_trip uuid;
  v_setters boolean := false;
begin
  if p_scope is null or p_scope not in ('trip', 'play') then raise exception 'Pick trip or play.' using errcode = '22023'; end if;
  if p_scope = 'trip' then
    select golf_trip_id into v_trip from golf_trip_rounds where id = p_round;
    if v_trip is null then raise exception 'Round not found.' using errcode = 'P0002'; end if;
    if not exists (select 1 from golf_trip_members where golf_trip_id = v_trip and profile_id = p_profile and invitation_status = 'accepted')
       and not golf_trip_runs_rounds(p_profile, v_trip) then
      raise exception 'You''re not on this trip.' using errcode = '42501';
    end if;
    v_setters := coalesce((select settings->>'teesAndPins' from golf_trip_setup where golf_trip_id = v_trip), '') = 'setters';
  else
    if not exists (select 1 from shared_rounds where id = p_round) then raise exception 'Round not found.' using errcode = 'P0002'; end if;
    if not (shared_round_is_host(p_profile, p_round)
        or exists (select 1 from shared_round_players where round_id = p_round and profile_id = p_profile and status = 'joined')) then
      raise exception 'You''re not in this round.' using errcode = '42501';
    end if;
  end if;
  return coalesce((select jsonb_agg(round_hole_marker_json(m) order by m.hole, m.kind, m.owner_profile_id nulls first)
    from round_hole_markers m
    where (case when p_scope = 'trip' then m.golf_trip_round_id else m.shared_round_id end) = p_round
      and (case when v_setters then m.owner_profile_id is null else m.owner_profile_id = p_profile end)), '[]'::jsonb);
end;
$$;

revoke all on function public.round_hole_marker_json(public.round_hole_markers) from public, anon, authenticated;
revoke all on function public.round_hole_marker_check(uuid, text, uuid, boolean) from public, anon, authenticated;
revoke all on function public.set_round_hole_marker(uuid, text, uuid, integer, text, double precision, double precision, boolean) from public, anon, authenticated;
grant execute on function public.set_round_hole_marker(uuid, text, uuid, integer, text, double precision, double precision, boolean) to service_role;
revoke all on function public.change_round_hole_marker(uuid, text, uuid, uuid, integer, double precision, double precision) from public, anon, authenticated;
grant execute on function public.change_round_hole_marker(uuid, text, uuid, uuid, integer, double precision, double precision) to service_role;
revoke all on function public.round_hole_markers_for(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.round_hole_markers_for(uuid, text, uuid) to service_role;

commit;

notify pgrst, 'reload schema';

-- Undo (deletes every saved tee and pin marker):
--   drop function if exists public.round_hole_markers_for(uuid, text, uuid);
--   drop function if exists public.change_round_hole_marker(uuid, text, uuid, uuid, integer, double precision, double precision);
--   drop function if exists public.set_round_hole_marker(uuid, text, uuid, integer, text, double precision, double precision, boolean);
--   drop function if exists public.round_hole_marker_check(uuid, text, uuid, boolean);
--   drop function if exists public.round_hole_marker_json(public.round_hole_markers);
--   drop table if exists public.round_hole_markers;
