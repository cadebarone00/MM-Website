-- Reopen Matches (project_specs.md "Reopen Matches, and a settings button on the team leaderboard", owner 2026-12-31).
--
-- What this does, in plain words:
--   1. Adds "reopen": the organizer or a co-organizer can open a CONFIRMED match selection back up, so players can be
--      moved and the matches confirmed again. Nobody is taken out of their spot. The rounds stop counting as "matches
--      set" until they are confirmed again (that is what makes Predict return the picks taken on them).
--      It is refused once a round in the selection has started (a group pressed Start, or a score is in).
--   2. Lets a co-organizer press Confirm (until now only the organizer could), so a co-organizer who reopens matches
--      can also set them again. Reset stays the organizer's.
--
-- Nothing is deleted and no existing data is changed by running this file. Until it is run, the Reopen Matches button
-- answers "Reopening isn't switched on yet" and everything else works as before.
-- Run after match_selection_captain_start.sql. Safe to run more than once.
begin;

-- Is this person the trip's organizer or one of its co-organizers? (The co-organizer table may not be installed: then
-- only the organizer counts.)
create or replace function public.golf_trip_runs_matches(p_profile uuid, p_trip uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare v_co boolean := false;
begin
  if exists(select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_profile and role = 'organizer' and invitation_status = 'accepted') then return true; end if;
  if to_regclass('public.golf_trip_co_organizers') is null then return false; end if;
  execute 'select exists(select 1 from public.golf_trip_co_organizers c join public.golf_trip_members m on m.id = c.member_id
    where c.golf_trip_id = $1 and m.golf_trip_id = $1 and m.profile_id = $2 and m.invitation_status = ''accepted'')' into v_co using p_trip, p_profile;
  return v_co;
end;
$$;

-- Open a confirmed selection back up. p_version = the version the app was looking at; p_round_numbers = the rounds the
-- selection covers (1-based), so the database can refuse by itself if one of them has started.
create or replace function public.reopen_golf_trip_match_selection_box(p_profile uuid, p_trip uuid, p_box text, p_version integer, p_round_numbers integer[])
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_row golf_trip_match_selection_box;
  v_version integer;
  v_started boolean := false;
begin
  perform id from golf_trips where id = p_trip for update; -- one save at a time per trip
  if not golf_trip_runs_matches(p_profile, p_trip) then
    raise exception 'Only the organizer or a co-organizer can reopen matches.' using errcode = '42501';
  end if;
  select * into v_row from golf_trip_match_selection_box where golf_trip_id = p_trip and box_id = p_box;
  if v_row.golf_trip_id is null then raise exception 'These matches are not set yet.' using errcode = '22023'; end if;
  if v_row.version <> p_version then raise exception 'Someone else just changed this match selection. It has been reloaded.' using errcode = '40001'; end if;
  if v_row.completed_at is null or v_row.state->>'confirmedAt' is null then raise exception 'These matches are not confirmed, so there is nothing to reopen.' using errcode = '22023'; end if;
  -- Play locks a round's matches: once a group has started, or a score is in, they stay as they are.
  -- (Asked in a way that still works on a database where trip scoring is not installed: then nothing has started.)
  if to_regclass('public.scoring_groups') is not null and to_regclass('public.hole_score_entries') is not null then
    execute 'select exists(select 1 from public.scoring_groups g join public.golf_trip_rounds r on r.id = g.golf_trip_round_id
      where r.golf_trip_id = $1 and r.round_number = any($2)
        and (g.started_at is not null or exists(select 1 from public.hole_score_entries e where e.group_id = g.id)))'
      into v_started using p_trip, coalesce(p_round_numbers, '{}'::integer[]);
    if v_started then
      raise exception 'A round in this selection has already started, so its matches can''t be reopened.' using errcode = '22023';
    end if;
  end if;
  v_version := v_row.version + 1;
  update golf_trip_match_selection_box set
    state = (state - 'confirmedAt') || jsonb_build_object('confirmedAt', null, 'reopenedAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')),
    completed_at = null, version = v_version, updated_at = now()
    where golf_trip_id = p_trip and box_id = p_box;
  insert into golf_trip_match_selection_box_versions(golf_trip_id, box_id, version) values (p_trip, p_box, v_version)
    on conflict (golf_trip_id, box_id) do update set version = excluded.version, updated_at = now();
  -- The rounds are no longer "matches set". The pairings themselves stay as they are until they are confirmed again.
  update golf_trip_setup set
    settings = jsonb_set(settings, '{completedMatchDrafts}',
      (select coalesce(jsonb_agg(k), '[]'::jsonb) from jsonb_array_elements_text(coalesce(settings->'completedMatchDrafts', '[]'::jsonb)) k where not (k = any(v_row.round_keys)))),
    revision = revision + 1, last_write_id = gen_random_uuid(), updated_at = now()
    where golf_trip_id = p_trip;
  return jsonb_build_object('version', v_version, 'rounds', to_jsonb(v_row.round_keys));
end;
$$;

-- The same function as in match_selection_captain_start.sql, with ONE change: a co-organizer may confirm
-- (golf_trip_runs_matches). Reset stays the organizer's.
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
  -- Resetting is the organizer's. Confirming is the organizer's or a co-organizer's (owner 2026-12-31). Starting
  -- (creating the row) is checked by the server, which lets a captain or co-captain start too (owner 2026-12-15); only
  -- the server (service_role) can call this function.
  if p_state = '{}'::jsonb and not v_organizer then
    raise exception 'Only the organizer can reset match selection.' using errcode = '42501';
  end if;
  if p_results is not null and not golf_trip_runs_matches(p_profile, p_trip) then
    raise exception 'Only the organizer or a co-organizer can confirm match selection.' using errcode = '42501';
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

revoke all on function public.golf_trip_runs_matches(uuid, uuid) from public, anon, authenticated;
revoke all on function public.reopen_golf_trip_match_selection_box(uuid, uuid, text, integer, integer[]) from public, anon, authenticated;
revoke all on function public.save_golf_trip_match_selection_box(uuid, uuid, text, integer, text, text[], jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.reopen_golf_trip_match_selection_box(uuid, uuid, text, integer, integer[]) to service_role;
grant execute on function public.save_golf_trip_match_selection_box(uuid, uuid, text, integer, text, text[], jsonb, jsonb) to service_role;

commit;

-- Check: should answer one row with both names.
select string_agg(proname, ', ' order by proname) as installed from pg_proc
  where pronamespace = 'public'::regnamespace and proname in ('reopen_golf_trip_match_selection_box', 'golf_trip_runs_matches');
