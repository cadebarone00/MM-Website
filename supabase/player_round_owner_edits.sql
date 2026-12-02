-- supabase/player_round_owner_edits.sql
-- Profile → Rounds: edit / delete my Play rounds (project_specs.md, owner 2026-12-01).
-- Games and game money are settled when a round is submitted; after that the round on a player's profile is theirs.
-- These change ONLY that player's own row: never a friend's copy of the same group round, never round_game_money.
-- Only source 'personal' (Play + Import Round). Trip / tournament / tourney / league / history / legacy rounds are refused.
--
-- The server (app/api/app/rounds/mine) works out the new total, handicap eligibility and differential
-- (lib/platform/playerRoundOwnerEdits.ts); update_my_player_round_strokes re-checks them with assert_player_round and
-- refuses any change other than the strokes (same holes, same pars, same stats).
--
-- Prerequisite: player_rounds.sql. Safe to run more than once. Undo: see the bottom of this file.

begin;

-- Delete my round. True = deleted. Raises when it isn't mine or isn't a Play round.
create or replace function public.delete_my_player_round(p_profile uuid, p_source_key text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_row public.player_rounds;
begin
  select * into v_row from player_rounds where profile_id = p_profile and source_key = p_source_key for update;
  if not found then
    raise exception 'Round not found.' using errcode = 'P0002';
  end if;
  if v_row.source <> 'personal' then
    raise exception 'Only your own Play rounds can be deleted.' using errcode = '42501';
  end if;
  delete from player_rounds where id = v_row.id;
  return true;
end;
$$;

-- Change the strokes on my round. p_round carries holes, total, countsForHandicap, notCountedReason, differential.
-- Returns the round as the app reads it (player_round_json).
create or replace function public.update_my_player_round_strokes(p_profile uuid, p_source_key text, p_round jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_old public.player_rounds;
  v_row public.player_rounds;
  v_holes jsonb := coalesce(p_round->'holes', '[]'::jsonb);
  v_merged jsonb;
begin
  select * into v_old from player_rounds where profile_id = p_profile and source_key = p_source_key for update;
  if not found then
    raise exception 'Round not found.' using errcode = 'P0002';
  end if;
  if v_old.source <> 'personal' then
    raise exception 'Only your own Play rounds can be changed.' using errcode = '42501';
  end if;
  if jsonb_typeof(v_holes) <> 'array' or jsonb_array_length(v_old.holes) = 0 or jsonb_array_length(v_holes) <> jsonb_array_length(v_old.holes) then
    raise exception 'Enter a score for every hole.' using errcode = '22023';
  end if;
  -- Only strokes may change: every hole minus its strokes must be exactly what was saved.
  if (select jsonb_agg(h - 'strokes' order by n) from jsonb_array_elements(v_holes) with ordinality as t(h, n))
     is distinct from (select jsonb_agg(h - 'strokes' order by n) from jsonb_array_elements(v_old.holes) with ordinality as t(h, n)) then
    raise exception 'Only hole scores can be changed.' using errcode = '22023';
  end if;

  v_merged := player_round_json(v_old) || jsonb_build_object(
    'holes', v_holes, 'total', p_round->'total', 'countsForHandicap', coalesce(p_round->'countsForHandicap', 'false'::jsonb),
    'notCountedReason', p_round->'notCountedReason', 'differential', p_round->'differential');
  perform assert_player_round(p_profile, v_merged);

  update player_rounds set
    holes = v_holes, total = (v_merged->>'total')::integer,
    counts_for_handicap = (v_merged->>'countsForHandicap')::boolean,
    not_counted_reason = v_merged->>'notCountedReason', differential = (v_merged->>'differential')::numeric,
    updated_at = now()
  where id = v_old.id
  returning * into v_row;
  return player_round_json(v_row);
end;
$$;

revoke all on function public.delete_my_player_round(uuid, text) from public, anon, authenticated;
revoke all on function public.update_my_player_round_strokes(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.delete_my_player_round(uuid, text) to service_role;
grant execute on function public.update_my_player_round_strokes(uuid, text, jsonb) to service_role;

commit;

-- Undo:
--   drop function if exists public.delete_my_player_round(uuid, text), public.update_my_player_round_strokes(uuid, text, jsonb);
