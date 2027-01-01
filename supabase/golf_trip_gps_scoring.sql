-- supabase/golf_trip_gps_scoring.sql
-- GPS scoring on golf trips and 3D shots on Balata Live (project_specs.md "GPS scoring on trips + 3D shots on Balata Live").
--
-- What it does, in plain words:
--   * Pins and tees: when the pin setters have not set one yet, any player in a group on that round can set it. The first
--     save wins. Changing one that is already saved is still only for a pin setter, the organizer or a co-organizer.
--   * Shots: remembers when each shot was last changed, so Balata Live can wait 30 seconds before showing it.
--   * Balata Live: a new function hands the server a TRIP round's recent shots. This changes the old rule ("nobody else
--     ever sees a golfer's shots") for trip rounds only. Play rounds stay private.
--   * Pin setters: the organizer, a co-organizer or a team captain can save who the pin setters are, and nothing else.
--
-- How to run: paste this whole file into Supabase -> SQL Editor and press Run.
-- Prerequisites, already run: round_hole_markers.sql and round_hole_shots.sql. Safe to run more than once. Deletes nothing.

begin;

-- 1. A missing tee or pin: anyone in a group on the round.
create or replace function public.round_hole_marker_may_add(p_profile uuid, p_round uuid)
returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from golf_trip_rounds r
      join golf_trip_setup s on s.golf_trip_id = r.golf_trip_id and s.settings->>'teesAndPins' = 'setters'
      join golf_trip_members m on m.golf_trip_id = r.golf_trip_id and m.profile_id = p_profile and m.invitation_status = 'accepted'
      join scoring_groups g on g.golf_trip_round_id = r.id
      join scoring_group_players p on p.group_id = g.id and p.profile_id = p_profile
    where r.id = p_round);
$$;

create or replace function public.set_round_hole_marker(p_profile uuid, p_scope text, p_round uuid, p_hole integer, p_kind text,
  p_lat double precision, p_lng double precision, p_shared boolean)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_row round_hole_markers;
  v_owner uuid := case when p_shared then null else p_profile end;
begin
  if p_hole is null or p_hole not between 1 and 18 then raise exception 'Hole must be 1 to 18.' using errcode = '22023'; end if;
  if p_kind is null or p_kind not in ('tee', 'pin') then raise exception 'Pick tee or pin.' using errcode = '22023'; end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'That spot is not on the map.' using errcode = '22023';
  end if;
  -- This function only ever ADDS a marker (first save wins), so a player in the round may fill in a missing shared one.
  if not (p_scope is not distinct from 'trip' and p_shared is true and round_hole_marker_may_add(p_profile, p_round)) then
    perform round_hole_marker_check(p_profile, p_scope, p_round, p_shared);
  end if;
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

-- 2. When each shot was last changed: one time per shot, in shot order.
alter table public.round_hole_shots add column if not exists shot_times jsonb not null default '[]'::jsonb;

create or replace function public.save_round_hole_shots(p_profile uuid, p_scope text, p_round uuid, p_hole integer, p_shots jsonb)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_old jsonb; v_old_times jsonb; v_times jsonb; v_list jsonb;
begin
  if p_profile is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  if p_hole is null or p_hole not between 1 and 18 then raise exception 'Hole must be 1 to 18.' using errcode = '22023'; end if;
  if p_shots is null or jsonb_typeof(p_shots) <> 'object' then raise exception 'Shots must be an object.' using errcode = '22023'; end if;
  if pg_column_size(p_shots) > 16384 then raise exception 'Too many shots on one hole.' using errcode = '22023'; end if;
  perform round_hole_shots_check(p_profile, p_scope, p_round);
  select shots->'shots', shot_times into v_old, v_old_times from round_hole_shots
    where scope = p_scope and round_id = p_round and profile_id = p_profile and hole = p_hole for update;
  v_list := case when jsonb_typeof(p_shots->'shots') = 'array' then p_shots->'shots' else '[]'::jsonb end;
  -- A shot that is exactly as it was keeps its time; a new or changed one gets now.
  select coalesce(jsonb_agg(case when v_old->(i::integer - 1) = shot and v_old_times->(i::integer - 1) is not null
      then v_old_times->(i::integer - 1) else to_jsonb(now()) end order by i), '[]'::jsonb)
    into v_times from jsonb_array_elements(v_list) with ordinality as l(shot, i);
  insert into round_hole_shots (scope, round_id, profile_id, hole, shots, shot_times)
    values (p_scope, p_round, p_profile, p_hole, p_shots, v_times)
    on conflict (scope, round_id, profile_id, hole) do update set shots = excluded.shots, shot_times = excluded.shot_times, updated_at = now();
  return jsonb_build_object('status', 'saved');
end;
$$;

-- 3. A trip round's shots changed in the last 15 minutes, with how many seconds ago each shot last changed. For the
--    server only, which removes everything newer than 30 seconds before a watcher sees it.
create or replace function public.trip_round_recent_shots(p_round uuid)
returns table (profile_id uuid, hole integer, shots jsonb, ages jsonb)
language sql stable security definer set search_path = public, pg_temp as $$
  select s.profile_id, s.hole, s.shots,
    coalesce((select jsonb_agg(floor(extract(epoch from now() - (t #>> '{}')::timestamptz)) order by i) from jsonb_array_elements(s.shot_times) with ordinality as l(t, i)), '[]'::jsonb)
  from round_hole_shots s
  where s.scope = 'trip' and s.round_id = p_round and s.updated_at > now() - interval '15 minutes'
  order by s.updated_at desc limit 200;
$$;

-- 4. Who the pin setters are. Organizer, co-organizer or a team captain; only this one setting changes.
create or replace function public.set_trip_pin_setters(p_profile uuid, p_trip uuid, p_setters uuid[])
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_settings jsonb; v_before jsonb; v_ids uuid[];
begin
  if p_profile is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  select coalesce(settings, '{}'::jsonb) into v_settings from golf_trip_setup where golf_trip_id = p_trip for update;
  if v_settings is null then raise exception 'Trip not found.' using errcode = 'P0002'; end if;
  if not golf_trip_runs_rounds(p_profile, p_trip) and not (
       exists (select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_profile and invitation_status = 'accepted')
       and jsonb_typeof(v_settings->'draftCaptains') = 'object'
       and exists (select 1 from jsonb_each_text(v_settings->'draftCaptains') c where lower(c.value) = p_profile::text)) then
    raise exception 'Only an organizer or a captain can pick the pin setters.' using errcode = '42501';
  end if;
  select coalesce(array_agg(distinct id), '{}') into v_ids from unnest(coalesce(p_setters, '{}')) id;
  if cardinality(v_ids) > 8 then raise exception 'Pick up to 8 pin setters.' using errcode = '22023'; end if;
  if exists (select 1 from unnest(v_ids) as picked(pid) where not exists (select 1 from golf_trip_members m
      where m.golf_trip_id = p_trip and m.profile_id = picked.pid and (m.invitation_status = 'accepted' or m.role = 'organizer'))) then
    raise exception 'Pick players on this trip.' using errcode = '22023';
  end if;
  v_before := case when jsonb_typeof(v_settings->'pinSetters') = 'array' then v_settings->'pinSetters' else '[]'::jsonb end;
  update golf_trip_setup set settings = v_settings || jsonb_build_object('pinSetters', to_jsonb(v_ids)), revision = revision + 1 where golf_trip_id = p_trip;
  return jsonb_build_object('status', 'saved', 'pinSetters', to_jsonb(v_ids),
    'added', (select coalesce(jsonb_agg(id), '[]'::jsonb) from unnest(v_ids) id where not v_before ? id::text));
end;
$$;

revoke all on function public.round_hole_marker_may_add(uuid, uuid) from public, anon, authenticated;
revoke all on function public.set_round_hole_marker(uuid, text, uuid, integer, text, double precision, double precision, boolean) from public, anon, authenticated;
grant execute on function public.set_round_hole_marker(uuid, text, uuid, integer, text, double precision, double precision, boolean) to service_role;
revoke all on function public.save_round_hole_shots(uuid, text, uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.save_round_hole_shots(uuid, text, uuid, integer, jsonb) to service_role;
revoke all on function public.trip_round_recent_shots(uuid) from public, anon, authenticated;
grant execute on function public.trip_round_recent_shots(uuid) to service_role;
revoke all on function public.set_trip_pin_setters(uuid, uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.set_trip_pin_setters(uuid, uuid, uuid[]) to service_role;

commit;

notify pgrst, 'reload schema';
