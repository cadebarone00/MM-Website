-- Match selection: captains can start a match draft (owner 2026-12-15).
-- Re-creates save_golf_trip_match_selection_box with one change: starting no longer needs the organizer (the server
-- checks the starter is the organizer, a captain or a co-captain). Reset and confirm stay organizer-only.
-- Safe to run more than once. Needs golf_trip_match_selection_boxes.sql first.

create or replace function public.save_golf_trip_match_selection_box(p_profile uuid, p_trip uuid, p_box text, p_version integer, p_type text, p_rounds text[], p_state jsonb, p_results jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_row golf_trip_match_selection_box;
  v_version integer;
  v_organizer boolean;
  v_round text;
begin
  perform id from golf_trips where id = p_trip for update; -- one save at a time per trip
  if not exists(select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_profile and invitation_status = 'accepted') then
    raise exception 'Trip not found.' using errcode = '42501';
  end if;
  v_organizer := exists(select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_profile and role = 'organizer' and invitation_status = 'accepted');
  select * into v_row from golf_trip_match_selection_box where golf_trip_id = p_trip and box_id = p_box;
  if coalesce(v_row.version, 0) <> p_version then raise exception 'Someone else just changed this match selection. It has been reloaded.' using errcode = '40001'; end if;
  if v_row.completed_at is not null then raise exception 'These matches are already set.' using errcode = '22023'; end if;
  -- Resetting and confirming are the organizer's. Starting (creating the row) is checked by the server, which lets a
  -- captain or co-captain start too (owner 2026-12-15); only the server (service_role) can call this function.
  if (p_state = '{}'::jsonb or p_results is not null) and not v_organizer then
    raise exception 'Only the organizer can reset or confirm match selection.' using errcode = '42501';
  end if;
  if p_type not in ('Response', 'Ranks', 'Randomized', 'Manual') or p_rounds is null or cardinality(p_rounds) < 1 or cardinality(p_rounds) > 64
    or exists(select 1 from unnest(p_rounds) k where k !~ '^[0-9]{1,2}-[0-9]$')
    or jsonb_typeof(p_state) <> 'object' or jsonb_typeof(coalesce(p_state->'spots', '[]'::jsonb)) <> 'array' then
    raise exception 'Invalid match selection.' using errcode = '22023';
  end if;
  if exists(select 1 from golf_trip_match_selection s where s.golf_trip_id = p_trip and s.round_key = any(p_rounds) and s.state <> '{}'::jsonb) then
    raise exception 'A round in this match selection already has its own selection. Take that round out of the box.' using errcode = '22023';
  end if;
  if p_results is not null and (p_state->>'confirmedAt' is null or p_state->>'completedAt' is null or jsonb_typeof(p_results) <> 'object') then
    raise exception 'Complete and confirm selections first.' using errcode = '22023';
  end if;
  -- Every placed player is an accepted member, in one of the box's rounds, and nobody is placed twice in the same round.
  if exists(select 1 from jsonb_array_elements(coalesce(p_state->'spots', '[]'::jsonb)) s
      where not (s->>'round' = any(p_rounds))
        or not exists(select 1 from golf_trip_members m where m.golf_trip_id = p_trip and m.invitation_status = 'accepted' and m.profile_id::text = s->>'profileId'))
    or (select count(*) from jsonb_array_elements(coalesce(p_state->'spots', '[]'::jsonb)))
      <> (select count(distinct (s->>'round', s->>'profileId')) from jsonb_array_elements(coalesce(p_state->'spots', '[]'::jsonb)) s) then
    raise exception 'A player can only be placed once per round, and only trip members can be placed.' using errcode = '22023';
  end if;
  v_version := coalesce(v_row.version, 0) + 1;
  insert into golf_trip_match_selection_box(golf_trip_id, box_id, selection_type, round_keys, version, state, completed_at)
    values (p_trip, p_box, p_type, p_rounds, v_version, p_state, case when p_results is not null then now() end)
    on conflict (golf_trip_id, box_id) do update set selection_type = excluded.selection_type, round_keys = excluded.round_keys, version = excluded.version,
      state = excluded.state, completed_at = excluded.completed_at, updated_at = now();
  insert into golf_trip_match_selection_box_versions(golf_trip_id, box_id, version) values (p_trip, p_box, v_version)
    on conflict (golf_trip_id, box_id) do update set version = excluded.version, updated_at = now();
  -- Started boxes lock their rounds / method / type in Settings; Reset unlocks them.
  update golf_trip_setup set
    settings = case when p_state = '{}'::jsonb
      then jsonb_set(settings, '{startedMatchBoxes}', coalesce(settings->'startedMatchBoxes', '{}'::jsonb) - p_box)
      else jsonb_set(settings, '{startedMatchBoxes}', coalesce(settings->'startedMatchBoxes', '{}'::jsonb) || jsonb_build_object(p_box, jsonb_build_object('rounds', to_jsonb(p_rounds), 'type', p_type))) end,
    revision = revision + 1, last_write_id = gen_random_uuid(), updated_at = now()
    where golf_trip_id = p_trip
      and (p_state = '{}'::jsonb) = (coalesce(settings->'startedMatchBoxes', '{}'::jsonb) ? p_box);
  -- Confirmed: save every round's matches and mark each round done (Home shows "Matches Selected").
  if p_results is not null then
    for v_round in select unnest(p_rounds) loop
      if jsonb_typeof(p_results->v_round) <> 'array' then raise exception 'Invalid match results.' using errcode = '22023'; end if;
      update golf_trip_setup set
        settings = jsonb_set(jsonb_set(jsonb_set(settings,
          '{matchSelectionResults}', coalesce(settings->'matchSelectionResults', '{}'::jsonb) || jsonb_build_object(v_round, p_results->v_round)),
          '{completedMatchDrafts}', (select coalesce(jsonb_agg(distinct k), '[]'::jsonb) from (select jsonb_array_elements_text(coalesce(settings->'completedMatchDrafts', '[]'::jsonb)) k union select v_round) keys)),
          '{teeMatches}', coalesce(settings->'teeMatches', '{}'::jsonb) || jsonb_build_object(v_round, (select coalesce(jsonb_object_agg((ord - 1)::text, result), '{}'::jsonb) from jsonb_array_elements(p_results->v_round) with ordinality as x(result, ord)))),
        revision = revision + 1, last_write_id = gen_random_uuid(), updated_at = now()
        where golf_trip_id = p_trip;
    end loop;
  end if;
  return jsonb_build_object('version', v_version);
end;
$$;

revoke all on function public.save_golf_trip_match_selection_box(uuid, uuid, text, integer, text, text[], jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.save_golf_trip_match_selection_box(uuid, uuid, text, integer, text, text[], jsonb, jsonb) to service_role;
