-- supabase/golf_trip_round_restart.sql
-- Round Moments Step 5b (project_specs.md "Round Moments" -> "Step 5 plan", approved 2026-12-17).
-- * restart_trip_round: the organizer / a co-organizer clears a started round so it can start again (wrong tees, course,
--   format; or turned on by mistake). Its groups, scores, cards, corrections and organizer edits go (they cascade from
--   its scoring groups), the rounds it put on players' profiles go, it's turned off and any delay ends. Its tee times,
--   course and settings stay. After this the round can also be deleted in Golf Schedule like any unplayed round.
-- * end_trip_round_early: "Count it as is". Every card in the round that's still out closes as it stands, like a normal
--   submit (a submission + the player's profile history), and any delay ends. The app also marks the round `endedEarly` so unfinished matches go to whoever is ahead.
--
-- Run after golf_trip_round_moments.sql and golf_trip_round_delays.sql. Safe to run more than once.

begin;

create or replace function public.restart_trip_round(p_profile uuid, p_trip uuid, p_round_number integer)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_round golf_trip_rounds;
  v_groups integer;
begin
  if not golf_trip_runs_rounds(p_profile, p_trip) then
    raise exception 'Only the organizer can restart a round.' using errcode = '42501';
  end if;
  select * into v_round from golf_trip_rounds where golf_trip_id = p_trip and round_number = p_round_number for update;
  if v_round.id is null then raise exception 'Round not found.' using errcode = 'P0002'; end if;
  -- Wait for score writes in flight (they lock their group), then clear.
  perform 1 from scoring_groups where golf_trip_round_id = v_round.id order by id for update;
  if to_regclass('public.player_rounds') is not null then
    execute 'delete from public.player_rounds where golf_trip_round_id = $1' using v_round.id;
  end if;
  if to_regclass('public.golf_trip_override_events') is not null then
    execute 'delete from public.golf_trip_override_events where golf_trip_round_id = $1' using v_round.id;
  end if;
  delete from scoring_groups where golf_trip_round_id = v_round.id;
  get diagnostics v_groups = row_count;
  update golf_trip_rounds set turned_on_at = null, turned_on_by = null where id = v_round.id;
  update golf_trip_round_delays set ended_at = now(), ended_by = p_profile where golf_trip_id = p_trip and round_number = p_round_number and ended_at is null;
  return jsonb_build_object('roundNumber', p_round_number, 'groupsCleared', v_groups);
end;
$$;
revoke all on function public.restart_trip_round(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.restart_trip_round(uuid, uuid, integer) to service_role;

create or replace function public.end_trip_round_early(p_profile uuid, p_trip uuid, p_round_number integer)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_round golf_trip_rounds;
  v_closed integer;
  v_player scoring_group_players;
  v_card jsonb;
  v_version integer;
  v_played integer;
  v_submission scorecard_submissions;
begin
  if not golf_trip_runs_rounds(p_profile, p_trip) then
    raise exception 'Only the organizer can end a round early.' using errcode = '42501';
  end if;
  select * into v_round from golf_trip_rounds where golf_trip_id = p_trip and round_number = p_round_number for update;
  if v_round.id is null then raise exception 'Round not found.' using errcode = 'P0002'; end if;
  if v_round.turned_on_at is null then raise exception 'This round hasn''t been turned on.' using errcode = '22023'; end if;
  perform 1 from scoring_groups where golf_trip_round_id = v_round.id order by id for update;
  -- Each open card closes the way a normal submit does: a submission (the card as it stands) + its first revision, then
  -- the player's profile history (publish_trip_submission). A card with no scores just closes. If publishing one card
  -- is refused (e.g. too few holes for a profile round), that card still closes; the rest go on.
  v_closed := 0;
  for v_player in select p.* from scoring_group_players p join scoring_groups g on g.id = p.group_id
      where g.golf_trip_round_id = v_round.id and p.submitted_at is null loop
    v_closed := v_closed + 1;
    -- All 18 holes, unplayed ones blank (a saved card always lists 18).
    select coalesce(sum(e.version), 0), count(e.hole) filter (where e.strokes is not null) into v_version, v_played from hole_score_entries e
      where e.group_id = v_player.group_id and e.scored_profile_id = v_player.profile_id and e.entered_by_profile_id = v_player.profile_id;
    select jsonb_agg(jsonb_build_object('hole', h, 'strokes', e.strokes, 'putts', e.putts, 'fairway', e.fairway, 'green', e.green,
        'penaltyFairway', coalesce(e.penalty_fairway, false), 'penaltyGreen', coalesce(e.penalty_green, false), 'attestStrokes', null) order by h)
      into v_card from generate_series(1, 18) h
      left join hole_score_entries e on e.group_id = v_player.group_id and e.scored_profile_id = v_player.profile_id
        and e.entered_by_profile_id = v_player.profile_id and e.hole = h;
    if v_played = 0 or to_regclass('public.scorecard_submissions') is null then
      update scoring_group_players set submitted_at = now() where group_id = v_player.group_id and profile_id = v_player.profile_id;
      continue;
    end if;
    v_submission := null;
    insert into scorecard_submissions (group_id, golfer_profile_id, golf_trip_id, golf_trip_round_id, submitted_by, card_version, card, revision)
    values (v_player.group_id, v_player.profile_id, p_trip, v_round.id, p_profile, v_version, v_card, 1)
    on conflict do nothing
    returning * into v_submission;
    if v_submission.id is not null then
      insert into scorecard_submission_revisions (group_id, golfer_profile_id, revision, submitted_at, submitted_by, card_version, card, correction_request_id)
      values (v_player.group_id, v_player.profile_id, 1, v_submission.submitted_at, p_profile, v_version, v_card, null);
      begin
        perform publish_trip_submission(v_submission);
      exception when others then
        raise notice 'End early: % card not published to the profile: %', v_player.profile_id, sqlerrm; -- the card still closes
      end;
    end if;
    update scoring_group_players set submitted_at = now() where group_id = v_player.group_id and profile_id = v_player.profile_id;
  end loop;
  update golf_trip_round_delays set ended_at = now(), ended_by = p_profile where golf_trip_id = p_trip and round_number = p_round_number and ended_at is null;
  return jsonb_build_object('roundNumber', p_round_number, 'cardsClosed', v_closed);
end;
$$;
revoke all on function public.end_trip_round_early(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.end_trip_round_early(uuid, uuid, integer) to service_role;

commit;
