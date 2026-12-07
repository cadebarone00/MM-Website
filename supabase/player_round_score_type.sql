-- Round Setup Phase 2 (owner 2026-12-06): save the handicap score type — Home / Away / Competition — on player rounds.
-- Run once in Supabase (SQL Editor). Safe to run again. Additive only: one new nullable column; older rounds stay
-- empty (no score type). Needs supabase/player_rounds.sql first.
--
-- What it does:
--   1. player_rounds.score_type: 'home' | 'away' | 'competition' or null.
--   2. player_round_json: rounds read back by the app now include "scoreType" (left out when empty).
--   3. save_player_round: stores p_round->>'scoreType' (the server only sends one of the three, or null).
-- Before this file runs, the website still works: save_player_round ignores the extra field, so rounds just save
-- without a score type.

alter table public.player_rounds add column if not exists score_type text;
alter table public.player_rounds drop constraint if exists player_rounds_score_type_check;
alter table public.player_rounds add constraint player_rounds_score_type_check check (score_type is null or score_type in ('home', 'away', 'competition'));

-- One row as the app reads it (same as supabase/player_rounds.sql, plus scoreType).
create or replace function public.player_round_json(r public.player_rounds)
returns jsonb
language sql immutable set search_path = public as $$
  select jsonb_build_object(
    'profileId', r.profile_id, 'source', r.source, 'sourceKey', r.source_key, 'sourceLabel', r.source_label,
    'datePlayed', r.date_played, 'course', jsonb_build_object('ref', r.course_ref, 'name', r.course_name, 'place', r.course_place),
    'tee', case when r.tee_name is null then null else jsonb_build_object('name', r.tee_name, 'rating', r.tee_rating, 'slope', r.tee_slope) end,
    'holesPlayed', r.holes_played, 'format', r.format, 'holes', r.holes, 'total', r.total,
    'countsForHandicap', r.counts_for_handicap, 'notCountedReason', r.not_counted_reason, 'differential', r.differential,
    'enteredBy', r.entered_by, 'createdAt', r.created_at, 'removedFromProfile', r.removed_from_profile)
  || jsonb_strip_nulls(jsonb_build_object(
    'tripId', r.golf_trip_id, 'tripRoundId', r.golf_trip_round_id, 'editionId', r.edition_id, 'editionRoundId', r.edition_round_id,
    'tournamentPlayerId', r.tournament_player_id, 'personalRoundId', r.personal_round_id,
    'scorecardSubmissionId', r.scorecard_submission_id, 'submissionRevision', r.submission_revision,
    'visibility', r.visibility, 'updatedAt', r.updated_at, 'provenance', r.provenance, 'importedAt', r.imported_at,
    'scoreType', r.score_type));
$$;

-- Save my round (same as supabase/player_rounds.sql, plus score_type). New → { saved: true, round };
-- already saved → { saved: false, round: the one already saved } and nothing changes.
create or replace function public.save_player_round(p_profile uuid, p_round jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_holes jsonb := coalesce(p_round->'holes', '[]'::jsonb);
  v_total integer := (p_round->>'total')::integer;
  v_rating numeric := (p_round->'tee'->>'rating')::numeric;
  v_slope integer := (p_round->'tee'->>'slope')::integer;
  v_counts boolean := coalesce((p_round->>'countsForHandicap')::boolean, false);
  v_differential numeric := (p_round->>'differential')::numeric;
  v_score_type text := case when p_round->>'scoreType' in ('home', 'away', 'competition') then p_round->>'scoreType' end;
  v_row public.player_rounds;
begin
  perform assert_player_round(p_profile, p_round);

  insert into player_rounds (profile_id, source, source_key, source_label, date_played, course_ref, course_name, course_place,
    tee_name, tee_rating, tee_slope, holes_played, format, holes, total, counts_for_handicap, not_counted_reason, differential, entered_by, score_type)
  values (p_profile, p_round->>'source', p_round->>'sourceKey', nullif(trim(p_round->>'sourceLabel'), ''), (p_round->>'datePlayed')::date,
    nullif(p_round->'course'->>'ref', ''), trim(p_round->'course'->>'name'), coalesce(p_round->'course'->>'place', ''),
    nullif(trim(p_round->'tee'->>'name'), ''), v_rating, v_slope, (p_round->>'holesPlayed')::integer, trim(p_round->>'format'),
    v_holes, v_total, v_counts, p_round->>'notCountedReason', v_differential, p_round->>'enteredBy', v_score_type)
  on conflict (profile_id, source_key) do nothing
  returning * into v_row;

  if v_row.id is not null then
    return jsonb_build_object('saved', true, 'round', player_round_json(v_row));
  end if;
  select * into v_row from player_rounds where profile_id = p_profile and source_key = p_round->>'sourceKey';
  return jsonb_build_object('saved', false, 'round', player_round_json(v_row));
end;
$$;

-- Same access as before: only the server (service role) saves rounds.
revoke all on function public.player_round_json(public.player_rounds) from public, anon, authenticated;
revoke all on function public.save_player_round(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.save_player_round(uuid, jsonb) to service_role;

-- Check (should list the new column):
-- select column_name, data_type from information_schema.columns where table_name = 'player_rounds' and column_name = 'score_type';
