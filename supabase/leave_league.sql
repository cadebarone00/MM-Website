-- supabase/leave_league.sql
-- Leave a League (project_specs.md, "Leave a Tourney or League", approved 2026-12-01). The Tourney half is
-- supabase/leave_tourney.sql.
-- A player takes themselves out: it drops off THEIR list and they can't open it, but their spot is only marked as left
-- (left_at), never deleted, so the leaderboard, skins, pairs and groups stay the same for everyone else. Rounds they
-- submitted are already copied to their profile (rounds_everywhere.sql) and stay there. Joining again with the code
-- clears the mark: they come back with their old scores and old handicap. The organizer can't leave (they delete it).
--
-- Prerequisites: leagues.sql (run that first). Safe to run more than once.
-- Undo: drop function public.leave_league(uuid, uuid); re-run leagues.sql (restores the member check and join
--       function); alter table public.league_players drop column left_at;

begin;

alter table public.league_players add column if not exists left_at timestamptz;

-- A player who left is no longer a member: off their list, can't open it.
create or replace function public.league_is_member(p_profile uuid, p_league uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from leagues where id = p_league and organizer = p_profile)
      or exists (select 1 from league_players where league_id = p_league and profile_id = p_profile and left_at is null);
$$;

-- Joining again clears the left mark. Someone who left keeps their old handicap; everyone else works as before.
create or replace function public.join_league(p_profile uuid, p_code text, p_handicap numeric)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_status text;
begin
  select id, status into v_id, v_status from leagues where code = league_clean_code(p_code);
  if v_id is null then raise exception 'No league has that code. Check it and try again.' using errcode = '22023'; end if;
  if v_status <> 'live' then raise exception 'This league has ended.' using errcode = '22023'; end if;
  if not exists (select 1 from league_players where league_id = v_id and profile_id = p_profile)
     and (select count(*) from league_players where league_id = v_id) >= 200 then
    raise exception 'This league is full (200 players).' using errcode = '22023';
  end if;
  insert into league_players (league_id, profile_id, handicap) values (v_id, p_profile, p_handicap)
  on conflict (league_id, profile_id) do update set
    handicap = case when league_players.left_at is not null then league_players.handicap else coalesce(excluded.handicap, league_players.handicap) end,
    left_at = null;
  return v_id;
end $$;

-- Leave: mark my spot as left. Allowed any time (before, during or after play). Not for the organizer.
create or replace function public.leave_league(p_profile uuid, p_league uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from leagues where id = p_league and organizer = p_profile) then
    raise exception 'The organizer can''t leave their own league. Delete it instead.' using errcode = '22023';
  end if;
  update league_players set left_at = now() where league_id = p_league and profile_id = p_profile and left_at is null;
  if not found then raise exception 'You''re not in this league.' using errcode = '42501'; end if;
end $$;

do $$
declare f text;
begin
  foreach f in array array['league_is_member(uuid, uuid)', 'join_league(uuid, text, numeric)', 'leave_league(uuid, uuid)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

commit;
