-- supabase/golf_trip_organizer_submit.sql
-- Submit for them (owner 2027-01-02, docs/superpowers/specs/2027-01-02-six-fixes-design.md part 5).
--
-- What it does, in one sentence: the organizer or a co-organizer turns in a player's card for them, when that player
-- never pressed Submit themselves.
--
-- * organizer_submit_trip_scorecard(p_profile, p_trip, p_group, p_golfer): every hole 1-18 must have a score on the
--   player's own card. Nothing else is asked (no stats, no attester match): the organizer's press counts as the check.
--   The card goes in exactly like the player's own submit (scorecard_submissions revision 1, its revision row, the
--   player's round history in the same transaction), with submitted_by = the organizer, so it is logged who did it.
-- * Asking twice answers 'already-submitted'. A card that was reopened for a correction is the player's to resubmit.
-- * Answers { status: 'submitted' | 'already-submitted' | 'rejected', reason?: 'incomplete', holes?: [...] }.
--
-- Run after golf_trip_submit_both_green.sql (and golf_trip_co_organizers.sql if co-organizers should use it).
-- Adds only. Safe to run more than once.
begin;

create or replace function public.organizer_submit_trip_scorecard(p_profile uuid, p_trip uuid, p_group uuid, p_golfer uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_group scoring_groups;
  v_existing scorecard_submissions;
  v_holes integer[];
  v_version integer;
  v_card jsonb;
  v_runs boolean;
begin
  -- The organizer, or a co-organizer (owner 2027-01-02: they can do everything the organizer can).
  v_runs := exists (select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_profile and role = 'organizer' and invitation_status = 'accepted');
  if not v_runs and to_regclass('public.golf_trip_co_organizers') is not null then
    execute 'select exists (select 1 from public.golf_trip_co_organizers c join public.golf_trip_members m on m.id = c.member_id
             where c.golf_trip_id = $1 and m.profile_id = $2 and m.invitation_status = ''accepted'')' into v_runs using p_trip, p_profile;
  end if;
  if not v_runs then raise exception 'Only the organizer or a co-organizer can submit a card for a player.' using errcode = '42501'; end if;

  select * into v_group from scoring_groups where id = p_group and golf_trip_id = p_trip for update;
  if v_group.id is null or not exists (select 1 from scoring_group_players where group_id = p_group and profile_id = p_golfer) then
    raise exception 'Group not found.' using errcode = 'P0002';
  end if;

  select * into v_existing from scorecard_submissions where group_id = p_group and golfer_profile_id = p_golfer;
  if v_existing.id is not null and v_existing.reopened_at is null then
    return jsonb_build_object('status', 'already-submitted', 'submittedAt', v_existing.submitted_at);
  end if;
  if v_existing.id is not null then
    raise exception 'This card was reopened for a correction. The player resubmits it.' using errcode = '22023';
  end if;

  select coalesce(array_agg(h order by h), '{}') into v_holes from generate_series(1, 18) h
    where not exists (select 1 from hole_score_entries e where e.group_id = p_group and e.scored_profile_id = p_golfer
      and e.entered_by_profile_id = p_golfer and e.hole = h and e.strokes is not null);
  if cardinality(v_holes) > 0 then
    return jsonb_build_object('status', 'rejected', 'reason', 'incomplete', 'holes', to_jsonb(v_holes));
  end if;

  select coalesce(sum(e.version), 0) into v_version from hole_score_entries e
    where e.group_id = p_group and e.scored_profile_id = p_golfer and e.entered_by_profile_id = p_golfer;
  select jsonb_agg(jsonb_build_object('hole', e.hole, 'strokes', e.strokes, 'putts', e.putts, 'fairway', e.fairway, 'green', e.green,
      'penaltyFairway', e.penalty_fairway, 'penaltyGreen', e.penalty_green, 'attestStrokes', null) order by e.hole)
    into v_card from hole_score_entries e
    where e.group_id = p_group and e.scored_profile_id = p_golfer and e.entered_by_profile_id = p_golfer;

  insert into scorecard_submissions (group_id, golfer_profile_id, golf_trip_id, golf_trip_round_id, submitted_by, card_version, card, revision)
  values (p_group, p_golfer, v_group.golf_trip_id, v_group.golf_trip_round_id, p_profile, v_version, v_card, 1)
  returning * into v_existing;
  insert into scorecard_submission_revisions (group_id, golfer_profile_id, revision, submitted_at, submitted_by, card_version, card, correction_request_id)
  values (p_group, p_golfer, 1, v_existing.submitted_at, p_profile, v_version, v_card, null);
  update scoring_group_players set submitted_at = v_existing.submitted_at where group_id = p_group and profile_id = p_golfer;
  perform publish_trip_submission(v_existing);
  return jsonb_build_object('status', 'submitted', 'submittedAt', v_existing.submitted_at, 'revision', 1);
end;
$$;

revoke all on function public.organizer_submit_trip_scorecard(uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.organizer_submit_trip_scorecard(uuid, uuid, uuid, uuid) to service_role;

commit;
