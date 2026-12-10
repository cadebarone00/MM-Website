-- supabase/player_round_stat_edits.sql
-- Edit my stats after a round is submitted (project_specs.md "Edit my stats after a round is submitted", owner 2026-12-10).
-- Scores stay locked: this changes ONLY putts / fairway / green / penalties on the golfer's own player_rounds row. Every
-- hole's number, par and strokes must stay exactly as saved; total, handicap and differential are never touched.
-- Any source (Play, Import, Trip, Tourney, League) with a hole-by-hole card. Friends' copies, leaderboards, game money
-- and Predict (which reads the trip's own scoring) never change.
--
-- The server (app/api/app/rounds/mine/stats) checks the values first (lib/platform/playerRoundStatEdits.ts); this
-- re-checks them.
--
-- Prerequisite: player_rounds.sql. Safe to run more than once. Undo: see the bottom of this file.
-- RUN in prod by Cade 2026-12-10.

begin;

create or replace function public.update_my_player_round_stats(p_profile uuid, p_source_key text, p_holes jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_old public.player_rounds;
  v_row public.player_rounds;
  v_stat_keys text[] := array['putts', 'fairway', 'green', 'penalties'];
begin
  select * into v_old from player_rounds where profile_id = p_profile and source_key = p_source_key for update;
  if not found then
    raise exception 'Round not found.' using errcode = 'P0002';
  end if;
  if jsonb_typeof(p_holes) <> 'array' or jsonb_array_length(v_old.holes) = 0 or jsonb_array_length(p_holes) <> jsonb_array_length(v_old.holes) then
    raise exception 'Send stats for every hole.' using errcode = '22023';
  end if;
  -- Scores stay locked: every hole minus its stats must be exactly what was saved.
  if (select jsonb_agg(h - v_stat_keys order by n) from jsonb_array_elements(p_holes) with ordinality as t(h, n))
     is distinct from (select jsonb_agg(h - v_stat_keys order by n) from jsonb_array_elements(v_old.holes) with ordinality as t(h, n)) then
    raise exception 'Only stats can be changed.' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_holes) h
    where (h ? 'putts' and jsonb_typeof(h->'putts') <> 'null' and (jsonb_typeof(h->'putts') <> 'number' or (h->>'putts')::numeric % 1 <> 0
             or (h->>'putts')::numeric not between 0 and 10 or (h->>'putts')::numeric > (h->>'strokes')::numeric))
       or (h ? 'fairway' and jsonb_typeof(h->'fairway') <> 'null' and (h->>'fairway') not in ('up', 'left', 'center', 'right', 'down'))
       or (h ? 'green' and jsonb_typeof(h->'green') <> 'null' and (h->>'green') not in ('up', 'left', 'center', 'right', 'down'))
       or (h ? 'penalties' and (jsonb_typeof(h->'penalties') <> 'object' or jsonb_typeof(h->'penalties'->'fairway') <> 'boolean' or jsonb_typeof(h->'penalties'->'green') <> 'boolean'))
  ) then
    raise exception 'Those stats aren''t allowed.' using errcode = '22023';
  end if;

  update player_rounds set holes = p_holes, updated_at = now() where id = v_old.id returning * into v_row;
  return player_round_json(v_row);
end;
$$;

revoke all on function public.update_my_player_round_stats(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.update_my_player_round_stats(uuid, text, jsonb) to service_role;

commit;

-- Undo:
--   drop function if exists public.update_my_player_round_stats(uuid, text, jsonb);
