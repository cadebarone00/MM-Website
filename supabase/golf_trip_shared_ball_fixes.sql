-- supabase/golf_trip_shared_ball_fixes.sql
-- Two fixes to one shared score per side (Alternate Shot, Scramble, Chapman), found in the review of 2026-12-31.
--
-- What it does, in plain words:
--   1. A player who WITHDREW no longer blocks a shared-ball round. Before, a side with a withdrawn player could never
--      submit (its card can never be finished), and in an Attesting round the OTHER side could not submit either,
--      because the card it keeps for that side could never match, and that side had stopped keeping ITS card. Now a
--      side with a withdrawn player closes its card as it stands, and the other side is not asked to match it or to
--      be matched by it. This is the same rule own-ball rounds
--      already follow (golf_trip_submit_both_green.sql, golf_trip_scorekeeper.sql).
--      Not covered: a SCOREKEEPER round, where the scorekeeper submits every side at once. There the withdrawn player
--      is not asked for scores but their partner still is, so the organizer's End Round Early closes that group.
--   2. The organizer's hole edit on a shared-ball card now also writes the copy the other side keeps, even when that
--      side never entered the hole. Before, it only changed a copy that already existed, so the organizer could not
--      clear a hole the other side had left empty.
--
-- It replaces two functions from golf_trip_shared_ball.sql and changes nothing else. Based on that file as of 2026-12-31.
-- Safe to run more than once. Run AFTER golf_trip_shared_ball.sql. If golf_trip_shared_ball.sql is ever run again, run
-- this one again after it. Until this file is run, shared-ball rounds work exactly as before.
begin;

-- One submit for the whole side (a scorekeeper's: every side in the group, passed together). Attesting also passes the
-- side kept (p_keeps) and the side keeping score for us (p_kept_by); every hole must match both ways.
-- Answers { status: 'submitted' | 'already-submitted', scoring } | { status: 'rejected', reason: 'incomplete' | 'mismatch' | 'attest-mismatch', holes, scoring }.
create or replace function public.submit_trip_ball_side(p_profile uuid, p_group uuid, p_format text, p_players uuid[], p_keeps uuid[], p_kept_by uuid[])
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_group scoring_groups := trip_ball_group(p_profile, p_group, p_players);
  v_round golf_trip_rounds;
  v_mode text := trip_round_scoring_mode(v_group.golf_trip_round_id);
  v_holes integer[];
  v_player scoring_group_players;
  v_card jsonb; v_version integer; v_played integer; v_submission scorecard_submissions;
  -- A side with a withdrawn player has stopped: its card will never be finished.
  v_side_out boolean := exists (select 1 from unnest(p_players) p where trip_scorekeeper_player_out(v_group.golf_trip_id, p));
  v_keeps_out boolean := p_keeps is not null and exists (select 1 from unnest(p_keeps) p where trip_scorekeeper_player_out(v_group.golf_trip_id, p));
  v_kept_by_out boolean := p_kept_by is not null and exists (select 1 from unnest(p_kept_by) p where trip_scorekeeper_player_out(v_group.golf_trip_id, p));
begin
  select * into v_round from golf_trip_rounds where id = v_group.golf_trip_round_id;
  if p_format is null or p_format not in ('Alternate Shot', 'Scramble', 'Chapman') then raise exception 'This round isn''t one ball a side.' using errcode = '22023'; end if;
  if trip_ball_editor(p_group, p_players) is distinct from p_profile then raise exception 'Only the player keeping your side''s score can submit it.' using errcode = '42501'; end if;
  if not exists (select 1 from scoring_group_players where group_id = p_group and profile_id = any (p_players) and submitted_at is null) then
    return jsonb_build_object('status', 'already-submitted', 'scoring', get_trip_round_scoring(p_profile, v_group.golf_trip_id, v_round.round_number));
  end if;
  -- Every hole needs a score for every player who is still in (a scorekeeper passes every side: one withdrawn side
  -- never blocks the others).
  select coalesce(array_agg(h order by h), '{}') into v_holes from generate_series(1, 18) h where exists (
    select 1 from unnest(p_players) p where not exists (select 1 from hole_score_entries e
      where e.group_id = p_group and e.scored_profile_id = p and e.entered_by_profile_id = p and e.hole = h and e.strokes is not null)
      -- Not asked of a withdrawn player, or (two or more on one ball) of that player's partners when this is one side.
      and not trip_scorekeeper_player_out(v_group.golf_trip_id, p)
      and not (v_side_out and v_mode is distinct from 'scorekeeper'));
  if cardinality(v_holes) > 0 then
    return jsonb_build_object('status', 'rejected', 'reason', 'incomplete', 'holes', to_jsonb(v_holes), 'scoring', get_trip_round_scoring(p_profile, v_group.golf_trip_id, v_round.round_number));
  end if;
  if v_mode = 'attesting' then
    -- My side against the copy the other side keeps: not asked once my side has a withdrawn player, or once the side
    -- keeping my score has one (they stopped, so their copy of my card stops too).
    if p_kept_by is not null and not v_side_out and not v_kept_by_out then
      select coalesce(array_agg(h order by h), '{}') into v_holes from generate_series(1, 18) h
        where trip_ball_strokes(p_group, p_players[1], p_players[1], h) is distinct from trip_ball_strokes(p_group, p_players[1], p_kept_by[1], h);
      if cardinality(v_holes) > 0 then
        return jsonb_build_object('status', 'rejected', 'reason', 'mismatch', 'holes', to_jsonb(v_holes), 'scoring', get_trip_round_scoring(p_profile, v_group.golf_trip_id, v_round.round_number));
      end if;
    end if;
    -- The copy I keep against that side's own score: not asked once THAT side has a withdrawn player, or once mine
    -- has (my side stopped, so it stopped keeping their card).
    if p_keeps is not null and not v_keeps_out and not v_side_out then
      select coalesce(array_agg(h order by h), '{}') into v_holes from generate_series(1, 18) h
        where trip_ball_strokes(p_group, p_keeps[1], p_keeps[1], h) is null
           or trip_ball_strokes(p_group, p_keeps[1], p_keeps[1], h) is distinct from trip_ball_strokes(p_group, p_keeps[1], p_players[1], h);
      if cardinality(v_holes) > 0 then
        return jsonb_build_object('status', 'rejected', 'reason', 'attest-mismatch', 'holes', to_jsonb(v_holes), 'scoring', get_trip_round_scoring(p_profile, v_group.golf_trip_id, v_round.round_number));
      end if;
    end if;
  end if;
  update golf_trip_rounds set ball_format = p_format where id = v_round.id and ball_format is distinct from p_format;

  for v_player in select * from scoring_group_players where group_id = p_group and profile_id = any (p_players) and submitted_at is null order by play_order loop
    select coalesce(sum(e.version), 0), count(e.hole) filter (where e.strokes is not null) into v_version, v_played from hole_score_entries e
      where e.group_id = p_group and e.scored_profile_id = v_player.profile_id and e.entered_by_profile_id = v_player.profile_id;
    -- All 18 holes, unplayed ones blank (a side that stopped closes as it stands; a saved card always lists 18).
    select jsonb_agg(jsonb_build_object('hole', h, 'strokes', e.strokes, 'putts', null, 'fairway', null, 'green', null,
        'penaltyFairway', false, 'penaltyGreen', false, 'attestStrokes', null) order by h)
      into v_card from generate_series(1, 18) h
      left join hole_score_entries e on e.group_id = p_group and e.scored_profile_id = v_player.profile_id
        and e.entered_by_profile_id = v_player.profile_id and e.hole = h;
    if v_played = 0 then
      -- Nothing was ever scored (the side stopped before its first hole): the card just closes.
      update scoring_group_players set submitted_at = now() where group_id = p_group and profile_id = v_player.profile_id;
      continue;
    end if;
    v_submission := null;
    insert into scorecard_submissions (group_id, golfer_profile_id, golf_trip_id, golf_trip_round_id, submitted_by, card_version, card, revision)
    values (p_group, v_player.profile_id, v_group.golf_trip_id, v_group.golf_trip_round_id, p_profile, v_version, v_card, 1)
    on conflict do nothing returning * into v_submission;
    if v_submission.id is not null then
      insert into scorecard_submission_revisions (group_id, golfer_profile_id, revision, submitted_at, submitted_by, card_version, card, correction_request_id)
      values (p_group, v_player.profile_id, 1, v_submission.submitted_at, p_profile, v_version, v_card, null);
      begin
        perform publish_trip_submission(v_submission);
      exception when others then
        raise notice 'Shared ball submit: % card not published to the profile: %', v_player.profile_id, sqlerrm; -- the card still closes
      end;
    end if;
    update scoring_group_players set submitted_at = coalesce(v_submission.submitted_at, now()) where group_id = p_group and profile_id = v_player.profile_id;
  end loop;
  return jsonb_build_object('status', 'submitted', 'scoring', get_trip_round_scoring(p_profile, v_group.golf_trip_id, v_round.round_number));
end $$;
revoke all on function public.submit_trip_ball_side(uuid, uuid, text, uuid[], uuid[], uuid[]) from public, anon, authenticated;
grant execute on function public.submit_trip_ball_side(uuid, uuid, text, uuid[], uuid[], uuid[]) to service_role;

-- The organizer changes a hole on a side's card: the same change on every partner's, and on the copy the other side
-- keeps (written even when that side never entered the hole, so the two always agree afterwards).
create or replace function public.organizer_set_trip_ball_hole(p_profile uuid, p_trip uuid, p_group uuid, p_players uuid[], p_kept_by uuid, p_hole integer, p_strokes integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_player uuid; v_answer jsonb;
begin
  perform set_config('balata.ball_write', '1', true);
  foreach v_player in array p_players loop
    v_answer := organizer_set_trip_hole(p_profile, p_trip, p_group, v_player, p_hole, p_strokes, null, null, null, false, false); -- refuses anyone but the organizer
    -- Only after the line above has accepted the organizer and the group.
    if p_kept_by is not null and p_strokes is not null then
      insert into hole_score_entries (group_id, scored_profile_id, entered_by_profile_id, hole, strokes, client_updated_at, last_op_id)
      values (p_group, v_player, p_kept_by, p_hole, p_strokes, now(), gen_random_uuid())
      on conflict (group_id, scored_profile_id, entered_by_profile_id, hole) do update set
        strokes = excluded.strokes, version = hole_score_entries.version + 1, updated_at = now()
        where hole_score_entries.strokes is distinct from excluded.strokes;
    elsif p_kept_by is not null then -- a hole cleared: clear the copy too, when there is one
      update hole_score_entries set strokes = null, version = version + 1, updated_at = now()
        where group_id = p_group and scored_profile_id = v_player and entered_by_profile_id = p_kept_by and hole = p_hole and strokes is not null;
    end if;
  end loop;
  return v_answer;
end $$;
revoke all on function public.organizer_set_trip_ball_hole(uuid, uuid, uuid, uuid[], uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.organizer_set_trip_ball_hole(uuid, uuid, uuid, uuid[], uuid, integer, integer) to service_role;

commit;
