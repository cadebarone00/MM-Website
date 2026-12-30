-- supabase/golf_trip_scorekeeper.sql
-- Scorekeeper on trips (owner 2026-12-30, docs/architecture/scoring-modes.md; spec
-- docs/superpowers/specs/2026-12-30-scoring-part-5c-scorekeeper-and-accept-design.md, build 1).
--
-- What it does, in one sentence: a trip round can be set to Scorekeeper, where one player of each playing group enters
-- everyone's scores and submits the round for the whole group, and every card goes straight to its player's profile.
--
-- * golf_trip_rounds.scoring_mode: 'scorekeeper' | 'individual' | 'attesting'. Empty = read from the old switch
--   (attestation_required: true = attesting, false = individual), so every existing round and every older app build
--   behaves exactly as before. Setting a mode keeps the old switch in step (only 'attesting' turns it on).
-- * scoring_groups.scorekeeper_profile_id: the group's scorekeeper. Empty = the group's first player (play order).
-- * set_trip_scoring_mode: the organizer picks the mode, until the round starts (the same lock as the attesting switch).
-- * set_trip_group_scorekeeper: the organizer (or a co-organizer) picks a group's scorekeeper, until that group's cards
--   are in. (The scorekeeper's phone died: hand it to someone else; scores already saved stay.)
-- * get_trip_scorekeeping: a member reads the round's mode and each group's scorekeeper.
-- * save_scorekeeper_hole_ops: the scorekeeper writes another player's score, strokes only. It is saved as THAT
--   player's own entry (scored = entered by = the player), the way the organizer's score edit saves one, so every
--   leaderboard, match, the results engine and Predict read it like any other score. Same op ids, versions and
--   answers (applied / duplicate / conflict) as save_hole_score_ops, so the phone's queue works unchanged. Who really
--   typed it is kept in trip_scorekeeper_entries. The scorekeeper's OWN card (with their stats) still goes through
--   save_hole_score_ops.
-- * submit_scorekeeper_group: the scorekeeper submits for everyone. Every player needs a score on all 18 holes; the
--   scorekeeper's own card also needs their stats, with putts lower than the score. Then every open card in the group
--   closes in one go (scorecard_submissions, submitted_by = the scorekeeper) and is published to its player's profile.
--
-- NOT changed: save_hole_score_ops, save_hole_scores, submit_trip_scorecard and every other existing function. A round
-- in Individual or Attesting mode runs exactly what it ran before this file. In a Scorekeeper round the old switch reads
-- "attesting off", so no attest entries can exist; the app's routes refuse a score or a submit from anyone but the
-- group's scorekeeper.
--
-- Run AFTER golf_trip_round_moments.sql, golf_trip_attestation_setting.sql and golf_trip_scoring_corrections.sql.
-- Adds only. Safe to run more than once. Until it is run, the app offers only Individual and Attesting.

begin;

alter table public.golf_trip_rounds add column if not exists scoring_mode text;
alter table public.golf_trip_rounds drop constraint if exists golf_trip_rounds_scoring_mode_check;
alter table public.golf_trip_rounds add constraint golf_trip_rounds_scoring_mode_check
  check (scoring_mode is null or scoring_mode in ('scorekeeper', 'individual', 'attesting'));
alter table public.scoring_groups add column if not exists scorekeeper_profile_id uuid references public.profiles(id) on delete set null;

-- Who really typed a score the scorekeeper entered for someone else. Never changed.
create table if not exists public.trip_scorekeeper_entries (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.scoring_groups(id) on delete cascade,
  scored_profile_id uuid not null,
  hole integer not null check (hole between 1 and 18),
  strokes integer check (strokes between 1 and 20),
  entered_by uuid not null,
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists trip_scorekeeper_entries_group_idx on public.trip_scorekeeper_entries (group_id, scored_profile_id, hole);
alter table public.trip_scorekeeper_entries enable row level security;
revoke all on public.trip_scorekeeper_entries from anon, authenticated;

-- A round's scoring mode: the one saved, else what the old attesting switch says.
create or replace function public.trip_round_scoring_mode(p_round uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(r.scoring_mode, case when r.attestation_required then 'attesting' else 'individual' end)
    from golf_trip_rounds r where r.id = p_round;
$$;
revoke all on function public.trip_round_scoring_mode(uuid) from public, anon, authenticated;
grant execute on function public.trip_round_scoring_mode(uuid) to service_role;

-- A group's scorekeeper: the one picked if they are still in the group, else the group's first player.
create or replace function public.trip_group_scorekeeper(p_group uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select g.scorekeeper_profile_id from scoring_groups g
       where g.id = p_group and exists (select 1 from scoring_group_players p where p.group_id = g.id and p.profile_id = g.scorekeeper_profile_id)),
    (select p.profile_id from scoring_group_players p where p.group_id = p_group order by p.play_order, p.profile_id limit 1));
$$;
revoke all on function public.trip_group_scorekeeper(uuid) from public, anon, authenticated;
grant execute on function public.trip_group_scorekeeper(uuid) to service_role;

-- The organizer picks the round's mode. The old switch does the checks (organizer only, not once the round has started)
-- and is kept in step, so older app builds and every existing function read the round correctly.
create or replace function public.set_trip_scoring_mode(p_actor uuid, p_trip uuid, p_round integer, p_mode text)
returns text language plpgsql security definer set search_path = public as $$
begin
  if p_mode is null or p_mode not in ('scorekeeper', 'individual', 'attesting') then
    raise exception 'Choose Scorekeeper, Individual or Attesting.' using errcode = '22023';
  end if;
  perform set_trip_attestation_required(p_actor, p_trip, p_round, p_mode = 'attesting');
  update golf_trip_rounds set scoring_mode = p_mode where golf_trip_id = p_trip and round_number = p_round;
  return p_mode;
end $$;
revoke all on function public.set_trip_scoring_mode(uuid, uuid, integer, text) from public, anon, authenticated;
grant execute on function public.set_trip_scoring_mode(uuid, uuid, integer, text) to service_role;

-- The organizer (or a co-organizer) picks a group's scorekeeper: one of its players, until the group's cards are in.
create or replace function public.set_trip_group_scorekeeper(p_actor uuid, p_trip uuid, p_group uuid, p_keeper uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_group scoring_groups;
begin
  if not golf_trip_runs_rounds(p_actor, p_trip) then
    raise exception 'Only the organizer can pick the scorekeeper.' using errcode = '42501';
  end if;
  select * into v_group from scoring_groups where id = p_group and golf_trip_id = p_trip for update;
  if v_group.id is null then raise exception 'Group not found.' using errcode = 'P0002'; end if;
  if not exists (select 1 from scoring_group_players where group_id = p_group and profile_id = p_keeper) then
    raise exception 'The scorekeeper has to be a player in that group.' using errcode = '22023';
  end if;
  if exists (select 1 from scoring_group_players where group_id = p_group and submitted_at is not null) then
    raise exception 'That group''s round is already submitted.' using errcode = '22023';
  end if;
  update scoring_groups set scorekeeper_profile_id = p_keeper where id = p_group;
  return p_keeper;
end $$;
revoke all on function public.set_trip_group_scorekeeper(uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.set_trip_group_scorekeeper(uuid, uuid, uuid, uuid) to service_role;

-- A member reads how the round is scored: { mode, groups: [{ groupId, scorekeeperId }] }. Null when not on the trip.
create or replace function public.get_trip_scorekeeping(p_profile uuid, p_trip uuid, p_round_number integer)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_round golf_trip_rounds; v_mode text;
begin
  if not exists (select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_profile and invitation_status = 'accepted') then return null; end if;
  select * into v_round from golf_trip_rounds where golf_trip_id = p_trip and round_number = p_round_number;
  if v_round.id is null then return null; end if;
  v_mode := trip_round_scoring_mode(v_round.id);
  return jsonb_build_object('mode', v_mode, 'groups', coalesce((
    select jsonb_agg(jsonb_build_object('groupId', g.id, 'scorekeeperId', case when v_mode = 'scorekeeper' then trip_group_scorekeeper(g.id) end) order by g.group_number)
      from scoring_groups g where g.golf_trip_round_id = v_round.id), '[]'::jsonb));
end $$;
revoke all on function public.get_trip_scorekeeping(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.get_trip_scorekeeping(uuid, uuid, integer) to service_role;

-- The scorekeeper writes another player's holes (strokes only), as that player's own entries.
create or replace function public.save_scorekeeper_hole_ops(p_profile uuid, p_group uuid, p_scored uuid, p_ops jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_group scoring_groups;
  v_scored scoring_group_players;
  v_op jsonb;
  v_entry jsonb;
  v_hole integer;
  v_op_id uuid;
  v_row hole_score_entries;
  v_results jsonb := '[]'::jsonb;
  v_round_number integer;
  v_correction scorecard_correction_requests;
begin
  -- The same lock as every score write and submit for this group.
  select * into v_group from scoring_groups where id = p_group for update;
  if v_group.id is null or not is_scoring_group_player(p_group, p_profile) then
    raise exception 'Group not found.' using errcode = 'P0002';
  end if;
  if v_group.source <> 'trip' or trip_round_scoring_mode(v_group.golf_trip_round_id) is distinct from 'scorekeeper' then
    raise exception 'This isn''t a Scorekeeper round.' using errcode = '22023';
  end if;
  if trip_group_scorekeeper(p_group) is distinct from p_profile then
    raise exception 'Only your group''s scorekeeper can enter scores.' using errcode = '42501';
  end if;
  if p_scored = p_profile then raise exception 'Enter your own card the usual way.' using errcode = '22023'; end if;
  select * into v_scored from scoring_group_players where group_id = p_group and profile_id = p_scored;
  if v_scored.profile_id is null then raise exception 'That golfer isn''t in your group.' using errcode = '42501'; end if;
  if v_scored.submitted_at is not null then raise exception 'That card is already submitted.' using errcode = '42501'; end if;
  if jsonb_typeof(p_ops) <> 'array' or jsonb_array_length(p_ops) not between 1 and 18 then
    raise exception 'Send 1 to 18 holes.' using errcode = '22023';
  end if;
  -- The scorekeeper has to have started (pressed Start, or the group has started), as for any score.
  if v_group.started_at is null and not exists (select 1 from scoring_group_players where group_id = p_group and profile_id = p_profile and started_at is not null) then
    raise exception 'Start the round first.' using errcode = '42501';
  end if;
  -- The scorekeeper's Start is the group's: the player being scored counts as started, so their entry is accepted.
  update scoring_group_players set started_at = coalesce(started_at, now()) where group_id = p_group and profile_id = p_scored;
  select * into v_correction from scorecard_correction_requests where group_id = p_group and golfer_profile_id = p_scored and status = 'approved';

  for v_op in select value from jsonb_array_elements(p_ops) loop
    v_entry := v_op->'entry';
    v_hole := (v_entry->>'hole')::integer;
    v_op_id := (v_op->>'opId')::uuid;
    if v_hole is null or v_hole not between 1 and 18 or v_op_id is null then
      raise exception 'Check the hole scores.' using errcode = '22023';
    end if;
    if v_entry->>'putts' is not null or v_entry->>'fairway' is not null or v_entry->>'green' is not null
       or coalesce((v_entry->>'penaltyFairway')::boolean, false) or coalesce((v_entry->>'penaltyGreen')::boolean, false) then
      raise exception 'A scorekeeper enters strokes only for the other players.' using errcode = '22023';
    end if;

    select * into v_row from hole_score_entries
      where group_id = p_group and scored_profile_id = p_scored and entered_by_profile_id = p_scored and hole = v_hole for update;

    if v_row.id is not null and v_row.last_op_id = v_op_id then
      v_results := v_results || jsonb_build_object('opId', v_op_id, 'status', 'duplicate', 'version', v_row.version);
    elsif v_correction.id is not null and not (v_hole = any (v_correction.holes)) then
      v_results := v_results || jsonb_build_object('opId', v_op_id, 'status', 'locked', 'version', coalesce(v_row.version, 0));
    elsif coalesce(v_row.version, 0) <> coalesce((v_op->>'baseVersion')::integer, 0)
          and not (v_row.last_op_id is not null and v_row.last_op_id::text in (select jsonb_array_elements_text(coalesce(v_op->'supersedes', '[]'::jsonb)))) then
      v_results := v_results || jsonb_build_object('opId', v_op_id, 'status', 'conflict', 'version', coalesce(v_row.version, 0),
        'server', jsonb_build_object('hole', v_hole, 'strokes', v_row.strokes, 'putts', v_row.putts, 'fairway', v_row.fairway, 'green', v_row.green,
          'penaltyFairway', coalesce(v_row.penalty_fairway, false), 'penaltyGreen', coalesce(v_row.penalty_green, false)));
    else
      insert into hole_score_entries (group_id, scored_profile_id, entered_by_profile_id, hole, strokes, client_updated_at, last_op_id)
      values (p_group, p_scored, p_scored, v_hole, (v_entry->>'strokes')::integer, coalesce((v_op->>'clientUpdatedAt')::timestamptz, now()), v_op_id)
      on conflict (group_id, scored_profile_id, entered_by_profile_id, hole) do update set
        strokes = excluded.strokes, client_updated_at = excluded.client_updated_at, last_op_id = excluded.last_op_id,
        version = hole_score_entries.version + 1, updated_at = now()
      returning * into v_row;
      insert into trip_scorekeeper_entries (group_id, scored_profile_id, hole, strokes, entered_by)
      values (p_group, p_scored, v_hole, (v_entry->>'strokes')::integer, p_profile);
      v_results := v_results || jsonb_build_object('opId', v_op_id, 'status', 'applied', 'version', v_row.version);
    end if;
  end loop;

  update scoring_groups set assignments_locked_at = coalesce(assignments_locked_at, now()) where id = p_group;
  select r.round_number into v_round_number from golf_trip_rounds r where r.id = v_group.golf_trip_round_id;
  return jsonb_build_object('results', v_results, 'scoring', get_trip_round_scoring(p_profile, v_group.golf_trip_id, v_round_number));
end $$;
revoke all on function public.save_scorekeeper_hole_ops(uuid, uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.save_scorekeeper_hole_ops(uuid, uuid, uuid, jsonb) to service_role;

-- The scorekeeper submits the round for the whole group.
-- Answers { status: 'submitted', players, scoring } | { status: 'already-submitted', scoring }
--       | { status: 'rejected', reason: 'incomplete', missing: [{ profileId, holes }], scoring }   (a score is missing)
--       | { status: 'rejected', reason: 'stats' | 'inconsistent', holes, scoring }                 (the scorekeeper's own card)
create or replace function public.submit_scorekeeper_group(p_profile uuid, p_group uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_group scoring_groups;
  v_round golf_trip_rounds;
  v_missing jsonb;
  v_holes integer[];
  v_player scoring_group_players;
  v_card jsonb;
  v_version integer;
  v_submission scorecard_submissions;
  v_count integer := 0;
begin
  select * into v_group from scoring_groups where id = p_group for update;
  if v_group.id is null or not is_scoring_group_player(p_group, p_profile) then
    raise exception 'Group not found.' using errcode = 'P0002';
  end if;
  if v_group.source <> 'trip' or trip_round_scoring_mode(v_group.golf_trip_round_id) is distinct from 'scorekeeper' then
    raise exception 'This isn''t a Scorekeeper round.' using errcode = '22023';
  end if;
  if trip_group_scorekeeper(p_group) is distinct from p_profile then
    raise exception 'Only your group''s scorekeeper can submit the round.' using errcode = '42501';
  end if;
  select * into v_round from golf_trip_rounds where id = v_group.golf_trip_round_id;
  if not exists (select 1 from scoring_group_players where group_id = p_group and submitted_at is null) then
    return jsonb_build_object('status', 'already-submitted', 'scoring', get_trip_round_scoring(p_profile, v_group.golf_trip_id, v_round.round_number));
  end if;

  -- Every open card needs a score on every hole.
  select jsonb_agg(jsonb_build_object('profileId', m.profile_id, 'holes', to_jsonb(m.holes)) order by m.play_order) into v_missing from (
    select p.profile_id, p.play_order, array_agg(h order by h) as holes
      from scoring_group_players p cross join generate_series(1, 18) h
      where p.group_id = p_group and p.submitted_at is null
        and not exists (select 1 from hole_score_entries e where e.group_id = p_group and e.scored_profile_id = p.profile_id
          and e.entered_by_profile_id = p.profile_id and e.hole = h and e.strokes is not null)
      group by p.profile_id, p.play_order) m;
  if v_missing is not null then
    return jsonb_build_object('status', 'rejected', 'reason', 'incomplete', 'missing', v_missing,
      'scoring', get_trip_round_scoring(p_profile, v_group.golf_trip_id, v_round.round_number));
  end if;

  -- The scorekeeper's own card: their stats on every hole (no fairway on a par 3), putts lower than the score.
  select coalesce(array_agg(h order by h), '{}') into v_holes from generate_series(1, 18) h
    where not exists (select 1 from hole_score_entries e where e.group_id = p_group and e.scored_profile_id = p_profile
      and e.entered_by_profile_id = p_profile and e.hole = h and e.putts is not null and e.green is not null
      and (e.fairway is not null or v_round.momentum_pars[h] = 3));
  if cardinality(v_holes) > 0 then
    return jsonb_build_object('status', 'rejected', 'reason', 'stats', 'holes', to_jsonb(v_holes),
      'scoring', get_trip_round_scoring(p_profile, v_group.golf_trip_id, v_round.round_number));
  end if;
  select coalesce(array_agg(e.hole order by e.hole), '{}') into v_holes from hole_score_entries e
    where e.group_id = p_group and e.scored_profile_id = p_profile and e.entered_by_profile_id = p_profile and e.putts >= e.strokes;
  if cardinality(v_holes) > 0 then
    return jsonb_build_object('status', 'rejected', 'reason', 'inconsistent', 'holes', to_jsonb(v_holes),
      'scoring', get_trip_round_scoring(p_profile, v_group.golf_trip_id, v_round.round_number));
  end if;

  -- Close every open card the way a normal submit does: a submission (the card as it stands) and its first revision,
  -- then the player's profile (publish_trip_submission). If publishing one card is refused, that card still closes.
  for v_player in select * from scoring_group_players where group_id = p_group and submitted_at is null order by play_order loop
    select coalesce(sum(e.version), 0) into v_version from hole_score_entries e
      where e.group_id = p_group and e.scored_profile_id = v_player.profile_id and e.entered_by_profile_id = v_player.profile_id;
    select jsonb_agg(jsonb_build_object('hole', e.hole, 'strokes', e.strokes, 'putts', e.putts, 'fairway', e.fairway, 'green', e.green,
        'penaltyFairway', coalesce(e.penalty_fairway, false), 'penaltyGreen', coalesce(e.penalty_green, false), 'attestStrokes', null) order by e.hole)
      into v_card from hole_score_entries e
      where e.group_id = p_group and e.scored_profile_id = v_player.profile_id and e.entered_by_profile_id = v_player.profile_id;
    v_submission := null;
    insert into scorecard_submissions (group_id, golfer_profile_id, golf_trip_id, golf_trip_round_id, submitted_by, card_version, card, revision)
    values (p_group, v_player.profile_id, v_group.golf_trip_id, v_group.golf_trip_round_id, p_profile, v_version, v_card, 1)
    on conflict do nothing
    returning * into v_submission;
    if v_submission.id is not null then
      insert into scorecard_submission_revisions (group_id, golfer_profile_id, revision, submitted_at, submitted_by, card_version, card, correction_request_id)
      values (p_group, v_player.profile_id, 1, v_submission.submitted_at, p_profile, v_version, v_card, null);
      begin
        perform publish_trip_submission(v_submission);
      exception when others then
        raise notice 'Scorekeeper submit: % card not published to the profile: %', v_player.profile_id, sqlerrm; -- the card still closes
      end;
    end if;
    update scoring_group_players set submitted_at = coalesce(v_submission.submitted_at, now()) where group_id = p_group and profile_id = v_player.profile_id;
    v_count := v_count + 1;
  end loop;
  return jsonb_build_object('status', 'submitted', 'players', v_count,
    'scoring', get_trip_round_scoring(p_profile, v_group.golf_trip_id, v_round.round_number));
end $$;
revoke all on function public.submit_scorekeeper_group(uuid, uuid) from public, anon, authenticated;
grant execute on function public.submit_scorekeeper_group(uuid, uuid) to service_role;

commit;
