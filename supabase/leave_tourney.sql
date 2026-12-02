-- supabase/leave_tourney.sql
-- Leave a Tourney (project_specs.md, "Leave a Tourney or League", approved 2026-12-01). The League half is
-- supabase/leave_league.sql (run it after leagues.sql).
-- A player takes themselves out: it drops off THEIR list and they can't open it, but their spot is only marked as left
-- (left_at), never deleted, so the leaderboard stays the same for everyone else. Rounds they submitted are already copied
-- to their profile (rounds_everywhere.sql) and stay there. Joining again with the code (or an invite) clears the mark:
-- they come back with their old scores and keep their old handicap (tournament_field_lock.sql refuses handicap changes
-- once scoring starts). The organizer can't leave (they delete it instead).
--
-- Prerequisites: tournament_codes.sql. Safe to run more than once.
-- Undo: drop function public.leave_code_tournament(uuid, uuid); re-run tournament_codes.sql (restores the member check
--       and join function); alter table public.code_tournament_players drop column left_at;

begin;

alter table public.code_tournament_players add column if not exists left_at timestamptz;

-- A player who left is no longer a member: off their list, can't open it.
create or replace function public.code_tournament_is_member(p_profile uuid, p_tournament uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from code_tournaments where id = p_tournament and organizer = p_profile)
      or exists (select 1 from code_tournament_players where tournament_id = p_tournament and profile_id = p_profile and left_at is null);
$$;

-- Joining again clears the left mark. Someone who left keeps their old handicap; everyone else works as before.
create or replace function public.join_code_tournament(p_profile uuid, p_code text, p_handicap numeric)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_status text;
begin
  select id, status into v_id, v_status from code_tournaments where code = code_tournament_clean_code(p_code);
  if v_id is null then raise exception 'No tournament has that code. Check it and try again.' using errcode = '22023'; end if;
  if v_status <> 'live' then raise exception 'This tournament has ended.' using errcode = '22023'; end if;
  if not exists (select 1 from code_tournament_players where tournament_id = v_id and profile_id = p_profile)
     and (select count(*) from code_tournament_players where tournament_id = v_id) >= 200 then
    raise exception 'This tournament is full (200 players).' using errcode = '22023';
  end if;
  insert into code_tournament_players (tournament_id, profile_id, handicap) values (v_id, p_profile, p_handicap)
  on conflict (tournament_id, profile_id) do update set
    handicap = case when code_tournament_players.left_at is not null then code_tournament_players.handicap else coalesce(excluded.handicap, code_tournament_players.handicap) end,
    left_at = null;
  return v_id;
end $$;

-- Leave: mark my spot as left. Allowed any time (before, during or after play). Not for the organizer.
create or replace function public.leave_code_tournament(p_profile uuid, p_tournament uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from code_tournaments where id = p_tournament and organizer = p_profile) then
    raise exception 'The organizer can''t leave their own tournament. Delete it instead.' using errcode = '22023';
  end if;
  update code_tournament_players set left_at = now() where tournament_id = p_tournament and profile_id = p_profile and left_at is null;
  if not found then raise exception 'You''re not in this tournament.' using errcode = '42501'; end if;
end $$;

do $$
declare f text;
begin
  foreach f in array array['code_tournament_is_member(uuid, uuid)', 'join_code_tournament(uuid, text, numeric)', 'leave_code_tournament(uuid, uuid)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

commit;
