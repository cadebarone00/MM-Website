-- supabase/golf_trip_shared_ball.sql
-- One shared score per side on trips (project_specs.md "One shared score per side", owner 2026-12-30).
--
-- What it does, in one sentence: in Alternate Shot, Scramble and Chapman one player enters the side's score, it is saved
-- for every partner at once, one submit closes the card for all of them, and the round never counts toward a handicap.
--
-- Safe to run more than once. Run AFTER golf_trip_scorekeeper.sql and rounds_everywhere.sql. If either of those (or
-- golf_trip_round_pars.sql) is ever run again, run this one again after it. Until this file is run, trips score as before.
-- The website works out who is on which side from the trip's setup and passes it in; only the website can call these.
begin;

-- Which player enters each side's score (only once someone has scored or used Hand Over). side_id = the side's first player.
create table if not exists public.trip_ball_editors (
  group_id uuid not null references public.scoring_groups(id) on delete cascade,
  side_id uuid not null,
  editor_profile_id uuid not null,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  primary key (group_id, side_id)
);
alter table public.trip_ball_editors enable row level security;
revoke all on public.trip_ball_editors from public, anon, authenticated;

-- The one-ball format a round was scored in ('Alternate Shot' …); null = everyone played their own ball.
alter table public.golf_trip_rounds add column if not exists ball_format text;

create or replace function public.trip_shared_ball_ready() returns boolean language sql immutable as $$ select true $$;
revoke all on function public.trip_shared_ball_ready() from public, anon, authenticated;
grant execute on function public.trip_shared_ball_ready() to service_role;

-- Once a group shares a ball, a score can only go in through the functions below: an older app's own-card entry for one
-- partner would leave the two partners with different numbers.
create or replace function public.guard_trip_shared_ball() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('balata.ball_write', true), '') <> '1' and exists (select 1 from trip_ball_editors where group_id = new.group_id) then
    raise exception 'Your side shares one score this round. Update the app to keep score.' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.guard_trip_shared_ball() from public, anon, authenticated;
drop trigger if exists trip_shared_ball_guard on public.hole_score_entries;
create trigger trip_shared_ball_guard before insert or update on public.hole_score_entries for each row execute function public.guard_trip_shared_ball();

-- Who may enter a side's score right now: the group's scorekeeper, else the player picked, else the side's first player.
create or replace function public.trip_ball_editor(p_group uuid, p_players uuid[]) returns uuid
language sql stable security definer set search_path = public as $$
  select case when trip_round_scoring_mode(g.golf_trip_round_id) = 'scorekeeper' then trip_group_scorekeeper(g.id)
    else coalesce((select e.editor_profile_id from trip_ball_editors e where e.group_id = g.id and e.side_id = p_players[1] and e.editor_profile_id = any (p_players)), p_players[1]) end
  from scoring_groups g where g.id = p_group;
$$;
revoke all on function public.trip_ball_editor(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.trip_ball_editor(uuid, uuid[]) to service_role;

-- The checks every function below starts with: a trip group (locked), the signed-in player and every player on the side in it.
create or replace function public.trip_ball_group(p_profile uuid, p_group uuid, p_players uuid[]) returns public.scoring_groups
language plpgsql security definer set search_path = public as $$
declare v_group scoring_groups;
begin
  select * into v_group from scoring_groups where id = p_group for update;
  if v_group.id is null or v_group.source <> 'trip' or not is_scoring_group_player(p_group, p_profile) then
    raise exception 'Group not found.' using errcode = 'P0002';
  end if;
  if coalesce(cardinality(p_players), 0) = 0 or (select count(*) from scoring_group_players where group_id = p_group and profile_id = any (p_players)) <> cardinality(p_players) then
    raise exception 'That side isn''t in your group.' using errcode = '42501';
  end if;
  return v_group;
end $$;
revoke all on function public.trip_ball_group(uuid, uuid, uuid[]) from public, anon, authenticated;

-- One side's holes, strokes only. p_players = the side being scored (its first player's row is the one versions follow).
-- p_keeper_side = null: the side's own score, by its editor. Otherwise (Attesting) p_keeper_side is the side keeping score
-- for p_players, entered by p_keeper_side's editor and saved beside the side's own score, to be compared.
create or replace function public.save_trip_ball_ops(p_profile uuid, p_group uuid, p_format text, p_players uuid[], p_keeper_side uuid[], p_ops jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_group scoring_groups := trip_ball_group(p_profile, p_group, p_players || coalesce(p_keeper_side, '{}'));
  v_writers uuid[] := coalesce(p_keeper_side, p_players);
  v_by uuid := case when p_keeper_side is null then p_players[1] else p_keeper_side[1] end;
  v_mode text := trip_round_scoring_mode(v_group.golf_trip_round_id);
  v_op jsonb; v_entry jsonb; v_hole integer; v_op_id uuid; v_strokes integer;
  v_row hole_score_entries;
  v_player uuid;
  v_results jsonb := '[]'::jsonb;
  v_round_number integer;
begin
  if p_format is null or p_format not in ('Alternate Shot', 'Scramble', 'Chapman') then raise exception 'This round isn''t one ball a side.' using errcode = '22023'; end if;
  if p_keeper_side is not null and v_mode is distinct from 'attesting' then raise exception 'This round does not use attestation.' using errcode = '42501'; end if;
  if p_keeper_side is not null and p_keeper_side && p_players then raise exception 'Check the sides.' using errcode = '22023'; end if;
  if trip_ball_editor(p_group, v_writers) is distinct from p_profile then
    raise exception 'Someone else is keeping your side''s score now.' using errcode = '42501';
  end if;
  if exists (select 1 from scoring_group_players where group_id = p_group and profile_id = any (p_players) and submitted_at is not null) then
    raise exception 'That card is already submitted.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_ops) <> 'array' or jsonb_array_length(p_ops) not between 1 and 18 then raise exception 'Send 1 to 18 holes.' using errcode = '22023'; end if;
  if v_group.started_at is null and not exists (select 1 from scoring_group_players where group_id = p_group and profile_id = p_profile and started_at is not null) then
    raise exception 'Start the round first.' using errcode = '42501';
  end if;
  -- My Start is my side's, and theirs for the score I keep: every row below is then accepted.
  update scoring_group_players set started_at = coalesce(started_at, now()) where group_id = p_group and profile_id = any (p_players || v_writers) and started_at is null;
  perform set_config('balata.ball_write', '1', true);
  insert into trip_ball_editors (group_id, side_id, editor_profile_id, updated_by) values (p_group, v_writers[1], p_profile, p_profile) on conflict do nothing;
  update golf_trip_rounds set ball_format = p_format where id = v_group.golf_trip_round_id and ball_format is distinct from p_format;

  for v_op in select value from jsonb_array_elements(p_ops) loop
    v_entry := v_op->'entry';
    v_hole := (v_entry->>'hole')::integer; v_op_id := (v_op->>'opId')::uuid; v_strokes := (v_entry->>'strokes')::integer;
    if v_hole is null or v_hole not between 1 and 18 or v_op_id is null then raise exception 'Check the hole scores.' using errcode = '22023'; end if;
    select * into v_row from hole_score_entries where group_id = p_group and scored_profile_id = p_players[1] and entered_by_profile_id = v_by and hole = v_hole for update;
    if v_row.id is not null and v_row.last_op_id = v_op_id then
      v_results := v_results || jsonb_build_object('opId', v_op_id, 'status', 'duplicate', 'version', v_row.version);
    elsif coalesce(v_row.version, 0) <> coalesce((v_op->>'baseVersion')::integer, 0)
          and not (v_row.last_op_id is not null and v_row.last_op_id::text in (select jsonb_array_elements_text(coalesce(v_op->'supersedes', '[]'::jsonb)))) then
      v_results := v_results || jsonb_build_object('opId', v_op_id, 'status', 'conflict', 'version', coalesce(v_row.version, 0),
        'server', jsonb_build_object('hole', v_hole, 'strokes', v_row.strokes, 'putts', null, 'fairway', null, 'green', null, 'penaltyFairway', false, 'penaltyGreen', false));
    else
      -- The same number for every player on the side, with no personal stats: it was a shared ball.
      foreach v_player in array p_players loop
        insert into hole_score_entries (group_id, scored_profile_id, entered_by_profile_id, hole, strokes, client_updated_at, last_op_id)
        values (p_group, v_player, case when p_keeper_side is null then v_player else v_by end, v_hole, v_strokes, coalesce((v_op->>'clientUpdatedAt')::timestamptz, now()), v_op_id)
        on conflict (group_id, scored_profile_id, entered_by_profile_id, hole) do update set
          strokes = excluded.strokes, putts = null, fairway = null, green = null, penalty_fairway = false, penalty_green = false,
          client_updated_at = excluded.client_updated_at, last_op_id = excluded.last_op_id, version = hole_score_entries.version + 1, updated_at = now();
        insert into trip_scorekeeper_entries (group_id, scored_profile_id, hole, strokes, entered_by) values (p_group, v_player, v_hole, v_strokes, p_profile);
      end loop;
      select version into v_row.version from hole_score_entries where group_id = p_group and scored_profile_id = p_players[1] and entered_by_profile_id = v_by and hole = v_hole;
      v_results := v_results || jsonb_build_object('opId', v_op_id, 'status', 'applied', 'version', v_row.version);
    end if;
  end loop;

  update scoring_groups set assignments_locked_at = coalesce(assignments_locked_at, now()) where id = p_group;
  select r.round_number into v_round_number from golf_trip_rounds r where r.id = v_group.golf_trip_round_id;
  return jsonb_build_object('results', v_results, 'scoring', get_trip_round_scoring(p_profile, v_group.golf_trip_id, v_round_number));
end $$;
revoke all on function public.save_trip_ball_ops(uuid, uuid, text, uuid[], uuid[], jsonb) from public, anon, authenticated;
grant execute on function public.save_trip_ball_ops(uuid, uuid, text, uuid[], uuid[], jsonb) to service_role;

-- Hand Over: anyone on the side (a dead phone can't hand anything over), or whoever runs the trip's rounds, picks who enters it.
create or replace function public.set_trip_ball_editor(p_profile uuid, p_trip uuid, p_group uuid, p_players uuid[], p_editor uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_group scoring_groups;
begin
  select * into v_group from scoring_groups where id = p_group and golf_trip_id = p_trip and source = 'trip' for update;
  if v_group.id is null then raise exception 'Group not found.' using errcode = 'P0002'; end if;
  if (select count(*) from scoring_group_players where group_id = p_group and profile_id = any (p_players)) <> cardinality(p_players) then
    raise exception 'That side isn''t in this group.' using errcode = '22023';
  end if;
  if not (p_profile = any (p_players)) and not golf_trip_runs_rounds(p_profile, p_trip) then
    raise exception 'Only your side or the organizer can hand over the score.' using errcode = '42501';
  end if;
  if trip_round_scoring_mode(v_group.golf_trip_round_id) = 'scorekeeper' then raise exception 'Your group''s scorekeeper enters every score this round.' using errcode = '22023'; end if;
  if not (p_editor = any (p_players)) then raise exception 'Pick a player on that side.' using errcode = '22023'; end if;
  if exists (select 1 from scoring_group_players where group_id = p_group and profile_id = any (p_players) and submitted_at is not null) then
    raise exception 'That card is already submitted.' using errcode = '22023';
  end if;
  insert into trip_ball_editors (group_id, side_id, editor_profile_id, updated_by) values (p_group, p_players[1], p_editor, p_profile)
    on conflict (group_id, side_id) do update set editor_profile_id = excluded.editor_profile_id, updated_by = excluded.updated_by, updated_at = now();
  return p_editor;
end $$;
revoke all on function public.set_trip_ball_editor(uuid, uuid, uuid, uuid[], uuid) from public, anon, authenticated;
grant execute on function public.set_trip_ball_editor(uuid, uuid, uuid, uuid[], uuid) to service_role;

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
  v_card jsonb; v_version integer; v_submission scorecard_submissions;
begin
  select * into v_round from golf_trip_rounds where id = v_group.golf_trip_round_id;
  if p_format is null or p_format not in ('Alternate Shot', 'Scramble', 'Chapman') then raise exception 'This round isn''t one ball a side.' using errcode = '22023'; end if;
  if trip_ball_editor(p_group, p_players) is distinct from p_profile then raise exception 'Only the player keeping your side''s score can submit it.' using errcode = '42501'; end if;
  if not exists (select 1 from scoring_group_players where group_id = p_group and profile_id = any (p_players) and submitted_at is null) then
    return jsonb_build_object('status', 'already-submitted', 'scoring', get_trip_round_scoring(p_profile, v_group.golf_trip_id, v_round.round_number));
  end if;
  select coalesce(array_agg(h order by h), '{}') into v_holes from generate_series(1, 18) h where exists (
    select 1 from unnest(p_players) p where not exists (select 1 from hole_score_entries e
      where e.group_id = p_group and e.scored_profile_id = p and e.entered_by_profile_id = p and e.hole = h and e.strokes is not null));
  if cardinality(v_holes) > 0 then
    return jsonb_build_object('status', 'rejected', 'reason', 'incomplete', 'holes', to_jsonb(v_holes), 'scoring', get_trip_round_scoring(p_profile, v_group.golf_trip_id, v_round.round_number));
  end if;
  if v_mode = 'attesting' then
    if p_kept_by is not null then
      select coalesce(array_agg(h order by h), '{}') into v_holes from generate_series(1, 18) h
        where trip_ball_strokes(p_group, p_players[1], p_players[1], h) is distinct from trip_ball_strokes(p_group, p_players[1], p_kept_by[1], h);
      if cardinality(v_holes) > 0 then
        return jsonb_build_object('status', 'rejected', 'reason', 'mismatch', 'holes', to_jsonb(v_holes), 'scoring', get_trip_round_scoring(p_profile, v_group.golf_trip_id, v_round.round_number));
      end if;
    end if;
    if p_keeps is not null then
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
    select coalesce(sum(e.version), 0), jsonb_agg(jsonb_build_object('hole', e.hole, 'strokes', e.strokes, 'putts', null, 'fairway', null, 'green', null,
        'penaltyFairway', false, 'penaltyGreen', false, 'attestStrokes', null) order by e.hole)
      into v_version, v_card from hole_score_entries e
      where e.group_id = p_group and e.scored_profile_id = v_player.profile_id and e.entered_by_profile_id = v_player.profile_id;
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
create or replace function public.trip_ball_strokes(p_group uuid, p_scored uuid, p_by uuid, p_hole integer) returns integer
language sql stable security definer set search_path = public as $$
  select strokes from hole_score_entries where group_id = p_group and scored_profile_id = p_scored and entered_by_profile_id = p_by and hole = p_hole;
$$;
revoke all on function public.trip_ball_strokes(uuid, uuid, uuid, integer) from public, anon, authenticated;
revoke all on function public.submit_trip_ball_side(uuid, uuid, text, uuid[], uuid[], uuid[]) from public, anon, authenticated;
grant execute on function public.submit_trip_ball_side(uuid, uuid, text, uuid[], uuid[], uuid[]) to service_role;

-- The organizer changes a hole on a side's card: the same change on every partner's, and on the copy the other side kept.
create or replace function public.organizer_set_trip_ball_hole(p_profile uuid, p_trip uuid, p_group uuid, p_players uuid[], p_kept_by uuid, p_hole integer, p_strokes integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_player uuid; v_answer jsonb;
begin
  perform set_config('balata.ball_write', '1', true);
  foreach v_player in array p_players loop
    if p_kept_by is not null then
      update hole_score_entries set strokes = p_strokes, version = version + 1, updated_at = now()
        where group_id = p_group and scored_profile_id = v_player and entered_by_profile_id = p_kept_by and hole = p_hole and strokes is distinct from p_strokes;
    end if;
    v_answer := organizer_set_trip_hole(p_profile, p_trip, p_group, v_player, p_hole, p_strokes, null, null, null, false, false); -- refuses anyone but the organizer
  end loop;
  return v_answer;
end $$;
revoke all on function public.organizer_set_trip_ball_hole(uuid, uuid, uuid, uuid[], uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.organizer_set_trip_ball_hole(uuid, uuid, uuid, uuid[], uuid, integer, integer) to service_role;

-- Profile rounds: a shared-ball card is saved under its real format and never counts toward a handicap. The function that
-- builds the round stays exactly as it is (kept as trip_submission_round_own); this one only changes a shared-ball round.
do $do$
begin
  if to_regprocedure('public.trip_submission_round(public.scorecard_submissions)') is not null
     and position('trip_submission_round_own' in pg_get_functiondef('public.trip_submission_round(public.scorecard_submissions)'::regprocedure)) = 0 then
    drop function if exists public.trip_submission_round_own(public.scorecard_submissions);
    alter function public.trip_submission_round(public.scorecard_submissions) rename to trip_submission_round_own;
  end if;
end $do$;
create or replace function public.trip_submission_round(s public.scorecard_submissions) returns jsonb
language sql stable security definer set search_path = public as $$
  select trip_submission_round_own(s) || case when r.ball_format is null then '{}'::jsonb else jsonb_build_object('format', r.ball_format, 'countsForHandicap', false,
    'differential', null, 'notCountedReason', r.ball_format || ' isn''t an own ball format') end
  from golf_trip_rounds r where r.id = s.golf_trip_round_id;
$$;
revoke all on function public.trip_submission_round(public.scorecard_submissions) from public, anon, authenticated;
revoke all on function public.trip_submission_round_own(public.scorecard_submissions) from public, anon, authenticated;

commit;
