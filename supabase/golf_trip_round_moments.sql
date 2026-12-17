-- supabase/golf_trip_round_moments.sql
-- Round Moments Step 2 (project_specs.md "Round Moments" -> "Step 2 plan", approved 2026-12-17).
-- * golf_trip_rounds gets turned_on_at / turned_on_by: the organizer (or a co-organizer) turns a round on for everyone.
-- * scoring_group_players gets started_at: each player presses Start on their own.
-- * turn_on_trip_round: organizer / co-organizer only, rounds in order (round N needs the round before it turned on).
-- * start_trip_group (same name, so TestFlight builds already out keep working) now stamps only MY Start:
--     - refused until the round is turned on (an organizer / co-organizer pressing Start turns it on first);
--     - refused while I have an earlier round started and not submitted;
--     - the GROUP counts as started (scoring_groups.started_at) once all but one of its players pressed Start.
-- * start_trip_round_all (the old "start everyone") now just turns the round on.
-- * Scores: I can enter scores as soon as I pressed Start, even before my group counts as started.
--
-- Run after golf_trip_start_round.sql. Adds only, deletes nothing. Safe to run more than once.

begin;

alter table public.golf_trip_rounds add column if not exists turned_on_at timestamptz;
alter table public.golf_trip_rounds add column if not exists turned_on_by uuid references public.profiles(id);
alter table public.scoring_group_players add column if not exists started_at timestamptz;

-- Rounds and groups already started the old way count as turned on / pressed.
update public.scoring_group_players p set started_at = g.started_at
  from public.scoring_groups g where g.id = p.group_id and g.source = 'trip' and g.started_at is not null and p.started_at is null;
update public.golf_trip_rounds r set turned_on_at = s.first_start
  from (select golf_trip_round_id, min(started_at) first_start from public.scoring_groups
        where source = 'trip' and started_at is not null group by golf_trip_round_id) s
  where s.golf_trip_round_id = r.id and r.turned_on_at is null;

-- The organizer, or (when that table is installed) a co-organizer.
create or replace function public.golf_trip_runs_rounds(p_profile uuid, p_trip uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if exists (select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_profile and role = 'organizer') then return true; end if;
  if to_regclass('public.golf_trip_co_organizers') is not null then
    return exists (select 1 from golf_trip_co_organizers c join golf_trip_members m on m.id = c.member_id
                   where c.golf_trip_id = p_trip and m.profile_id = p_profile);
  end if;
  return false;
end;
$$;
revoke all on function public.golf_trip_runs_rounds(uuid, uuid) from public, anon, authenticated;
grant execute on function public.golf_trip_runs_rounds(uuid, uuid) to service_role;

-- Turn a round on for everyone. Returns { roundNumber, turnedOnAt, turnedOnBy }; a second tap changes nothing.
create or replace function public.turn_on_trip_round(p_profile uuid, p_trip uuid, p_round_number integer)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_round golf_trip_rounds;
  v_before golf_trip_rounds;
begin
  if not golf_trip_runs_rounds(p_profile, p_trip) then
    raise exception 'Only the organizer can turn a round on.' using errcode = '42501';
  end if;
  select * into v_round from golf_trip_rounds where golf_trip_id = p_trip and round_number = p_round_number for update;
  if v_round.id is null then raise exception 'Round not found.' using errcode = 'P0002'; end if;
  if v_round.turned_on_at is null then
    -- Rounds go in order (owner 2026-12-16): the round before this one (deleted rounds are gone from the table) must be on.
    select * into v_before from golf_trip_rounds where golf_trip_id = p_trip and round_number < p_round_number
      order by round_number desc limit 1;
    if v_before.id is not null and v_before.turned_on_at is null then
      raise exception 'It looks like Round % hasn''t been started yet. Start Round % or edit that round first.', v_before.round_number, v_before.round_number
        using errcode = '22023';
    end if;
    update golf_trip_rounds set turned_on_at = now(), turned_on_by = p_profile where id = v_round.id returning * into v_round;
  end if;
  return jsonb_build_object('roundNumber', v_round.round_number, 'turnedOnAt', v_round.turned_on_at, 'turnedOnBy', v_round.turned_on_by);
end;
$$;
revoke all on function public.turn_on_trip_round(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.turn_on_trip_round(uuid, uuid, integer) to service_role;

-- Press Start. Same answer shape as before: { groupId, startedAt, startedBy } of the GROUP (startedAt null until all
-- but one pressed), plus myStartedAt.
create or replace function public.start_trip_group(p_profile uuid, p_trip uuid, p_group uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_group scoring_groups;
  v_round golf_trip_rounds;
  v_player scoring_group_players;
  v_open integer;
  v_total integer;
  v_pressed integer;
begin
  select * into v_group from scoring_groups where id = p_group and golf_trip_id = p_trip and source = 'trip' for update;
  if v_group.id is null then raise exception 'Group not found.' using errcode = 'P0002'; end if;
  select * into v_round from golf_trip_rounds where id = v_group.golf_trip_round_id;
  select * into v_player from scoring_group_players where group_id = p_group and profile_id = p_profile;

  if v_player.group_id is null then
    -- Not in this group: only the organizer, and for them it means "turn this round on" (old app builds' button).
    if not golf_trip_runs_rounds(p_profile, p_trip) then
      raise exception 'Only a player in this group or the organizer can start it.' using errcode = '42501';
    end if;
    perform turn_on_trip_round(p_profile, p_trip, v_round.round_number);
    return jsonb_build_object('groupId', v_group.id, 'startedAt', v_group.started_at, 'startedBy', v_group.started_by, 'myStartedAt', null);
  end if;

  if v_round.turned_on_at is null then
    if golf_trip_runs_rounds(p_profile, p_trip) then
      perform turn_on_trip_round(p_profile, p_trip, v_round.round_number); -- the organizer's own Start turns it on
    else
      raise exception 'Waiting for the organizer to start this round.' using errcode = '42501';
    end if;
  end if;

  if v_player.started_at is null then
    -- One round at a time: an earlier round I started must be submitted first.
    select r.round_number into v_open from scoring_group_players p
      join scoring_groups g on g.id = p.group_id and g.source = 'trip' and g.golf_trip_id = p_trip
      join golf_trip_rounds r on r.id = g.golf_trip_round_id
      where p.profile_id = p_profile and p.started_at is not null and p.submitted_at is null and r.round_number < v_round.round_number
      order by r.round_number limit 1;
    if v_open is not null then
      raise exception 'Submit Round % first.', v_open using errcode = '42501';
    end if;
    update scoring_group_players set started_at = now() where group_id = p_group and profile_id = p_profile returning * into v_player;
    -- The first press freezes the groups (as a first score does), so a regroup can't drop anyone's Start.
    update scoring_groups set assignments_locked_at = coalesce(assignments_locked_at, now()) where id = p_group returning * into v_group;
  end if;

  -- The group counts as started once all but one pressed (one press starts a twosome).
  if v_group.started_at is null then
    select count(*), count(started_at) into v_total, v_pressed from scoring_group_players where group_id = p_group;
    if v_pressed >= greatest(1, v_total - 1) then
      update scoring_groups set started_at = now(), started_by = p_profile where id = p_group returning * into v_group;
    end if;
  end if;
  return jsonb_build_object('groupId', v_group.id, 'startedAt', v_group.started_at, 'startedBy', v_group.started_by, 'myStartedAt', v_player.started_at);
end;
$$;
revoke all on function public.start_trip_group(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.start_trip_group(uuid, uuid, uuid) to service_role;

-- The old "start everyone" button now turns the round on. Returns 1 when it turned on now, 0 when it already was.
create or replace function public.start_trip_round_all(p_profile uuid, p_trip uuid, p_round_number integer)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_was timestamptz;
begin
  if not golf_trip_runs_rounds(p_profile, p_trip) then
    raise exception 'Only the organizer can start every group.' using errcode = '42501';
  end if;
  select turned_on_at into v_was from golf_trip_rounds where golf_trip_id = p_trip and round_number = p_round_number;
  perform turn_on_trip_round(p_profile, p_trip, p_round_number);
  return case when v_was is null then 1 else 0 end;
end;
$$;
revoke all on function public.start_trip_round_all(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.start_trip_round_all(uuid, uuid, integer) to service_role;

-- Scores: the group started, or the person entering pressed Start in this group (owner 2026-12-17: yes, right away).
create or replace function public.require_started_trip_group() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from scoring_groups g where g.id = new.group_id and g.source = 'trip' and g.started_at is null)
     and not exists (select 1 from scoring_group_players p where p.group_id = new.group_id and p.profile_id = new.entered_by_profile_id and p.started_at is not null) then
    raise exception 'Start the round first.' using errcode = '42501';
  end if;
  return new;
end;
$$;

commit;
