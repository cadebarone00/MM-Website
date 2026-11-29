-- supabase/golf_trip_start_round.sql
-- Start round (project_specs.md "Start round: a group starts its round, and that locks it", 2026-11-29).
-- * scoring_groups gets started_at / started_by. Groups that already have scores count as started (backfilled).
-- * start_trip_group: a player in the group, or the trip's organizer, starts it. A second tap changes nothing.
-- * start_trip_round_all: the organizer starts every group of a round at once.
-- * A trip group takes no scores until it has started (trigger on hole_score_entries).
-- * save_trip_scoring_groups (same as golf_trip_scoring_fix_groups.sql) no longer regroups once any group has started.
--
-- Run after golf_trip_scoring_fix_groups.sql and golf_trip_scoring_offline.sql. Safe to run more than once.
-- save_trip_scoring_groups is IDENTICAL in golf_trip_group_initialization.sql and golf_trip_start_round.sql (waits for
-- in-flight score writes AND stays frozen once a group has started), so the two files can run in either order.

begin;

alter table public.scoring_groups add column if not exists started_at timestamptz;
alter table public.scoring_groups add column if not exists started_by uuid references public.profiles(id);
update public.scoring_groups set started_at = assignments_locked_at where started_at is null and assignments_locked_at is not null;

create or replace function public.save_trip_scoring_groups(p_profile uuid, p_trip uuid, p_round_number integer, p_groups jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_round golf_trip_rounds;
  v_group jsonb;
  v_player jsonb;
  v_group_id uuid;
  v_number integer := 0;
  v_order integer;
  v_all uuid[] := '{}';
  v_ids uuid[];
  v_attesters uuid[];
begin
  if golf_trip_member_id(p_profile, p_trip) is null then raise exception 'Trip not found.' using errcode = 'P0002'; end if;
  -- Serialize: two phones opening scoring at once save the groups once.
  select * into v_round from golf_trip_rounds where golf_trip_id = p_trip and round_number = p_round_number for update;
  if v_round.id is null then raise exception 'Round not found.' using errcode = 'P0002'; end if;

  -- Score writes lock their group. Wait for them before checking whether groups may change,
  -- so replacing groups cannot cascade-delete a score that committed while we waited.
  perform 1 from scoring_groups where golf_trip_round_id = v_round.id order by id for update;

  -- Frozen once any group has started (Start round) or has a score: a regroup would lose the start.
  if exists (select 1 from scoring_groups where golf_trip_round_id = v_round.id and (assignments_locked_at is not null or started_at is not null)) then
    return get_trip_round_scoring(p_profile, p_trip, p_round_number);
  end if;

  if jsonb_typeof(p_groups) <> 'array' or jsonb_array_length(p_groups) = 0 then
    raise exception 'A round needs at least one group.' using errcode = '22023';
  end if;
  for v_group in select value from jsonb_array_elements(p_groups) loop
    if jsonb_typeof(v_group->'players') <> 'array' or jsonb_array_length(v_group->'players') < 2 then
      raise exception 'Every trip group needs at least 2 players.' using errcode = '22023';
    end if;
    select array_agg((p->>'profileId')::uuid), array_agg((p->>'attesterProfileId')::uuid)
      into v_ids, v_attesters from jsonb_array_elements(v_group->'players') p;
    -- u(pid), not "id": golf_trip_members has its own id column, which would shadow it.
    if exists (select 1 from unnest(v_ids) u(pid) where not exists (
        select 1 from golf_trip_members m where m.golf_trip_id = p_trip and m.profile_id = u.pid and m.invitation_status = 'accepted')) then
      raise exception 'Every player must be on this trip.' using errcode = '22023';
    end if;
    if (v_all && v_ids) or (select count(distinct id) from unnest(v_ids) id) <> array_length(v_ids, 1) then
      raise exception 'A player can only be in one group.' using errcode = '22023';
    end if;
    v_all := v_all || v_ids;
    -- Everyone attests exactly one other player in the group and is attested by exactly one.
    if exists (select 1 from unnest(v_attesters) a where a is null or not (a = any(v_ids)))
       or exists (select 1 from jsonb_array_elements(v_group->'players') p where p->>'attesterProfileId' = p->>'profileId')
       or (select count(distinct a) from unnest(v_attesters) a) <> array_length(v_ids, 1) then
      raise exception 'Every player attests exactly one other player in their group.' using errcode = '22023';
    end if;
  end loop;

  -- Nothing to do when the saved groups already match.
  if (select coalesce(jsonb_agg(players order by group_number), '[]'::jsonb) from (
        select g.group_number, jsonb_agg(jsonb_build_object('profileId', p.profile_id, 'attesterProfileId', p.attester_profile_id, 'side', p.side) order by p.play_order) players
        from scoring_groups g join scoring_group_players p on p.group_id = g.id where g.golf_trip_round_id = v_round.id group by g.group_number) s)
     = (select jsonb_agg(g.value->'players' order by g.n) from jsonb_array_elements(p_groups) with ordinality g(value, n)) then
    return get_trip_round_scoring(p_profile, p_trip, p_round_number);
  end if;

  delete from scoring_groups where golf_trip_round_id = v_round.id;
  for v_group in select g.value from jsonb_array_elements(p_groups) with ordinality g(value, n) order by g.n loop
    v_number := v_number + 1;
    insert into scoring_groups (source, golf_trip_id, golf_trip_round_id, group_number, created_by)
    values ('trip', p_trip, v_round.id, v_number, p_profile) returning id into v_group_id;
    v_order := 0;
    for v_player in select p.value from jsonb_array_elements(v_group->'players') with ordinality p(value, n) order by p.n loop
      v_order := v_order + 1;
      insert into scoring_group_players (group_id, profile_id, play_order, side, attester_profile_id)
      values (v_group_id, (v_player->>'profileId')::uuid, v_order, nullif(v_player->>'side', ''), (v_player->>'attesterProfileId')::uuid);
    end loop;
  end loop;
  return get_trip_round_scoring(p_profile, p_trip, p_round_number);
end;
$$;

revoke all on function public.save_trip_scoring_groups(uuid, uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.save_trip_scoring_groups(uuid, uuid, integer, jsonb) to service_role;

create or replace function public.start_trip_group(p_profile uuid, p_trip uuid, p_group uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_group scoring_groups;
begin
  select * into v_group from scoring_groups where id = p_group and golf_trip_id = p_trip and source = 'trip' for update;
  if v_group.id is null then raise exception 'Group not found.' using errcode = 'P0002'; end if;
  if not exists (select 1 from scoring_group_players where group_id = p_group and profile_id = p_profile)
     and not exists (select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_profile and role = 'organizer') then
    raise exception 'Only a player in this group or the organizer can start it.' using errcode = '42501';
  end if;
  if v_group.started_at is null then
    update scoring_groups set started_at = now(), started_by = p_profile where id = p_group returning * into v_group;
  end if;
  return jsonb_build_object('groupId', v_group.id, 'startedAt', v_group.started_at, 'startedBy', v_group.started_by);
end;
$$;
revoke all on function public.start_trip_group(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.start_trip_group(uuid, uuid, uuid) to service_role;

create or replace function public.start_trip_round_all(p_profile uuid, p_trip uuid, p_round_number integer)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_count integer;
begin
  if not exists (select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_profile and role = 'organizer') then
    raise exception 'Only the organizer can start every group.' using errcode = '42501';
  end if;
  update scoring_groups g set started_at = now(), started_by = p_profile
    from golf_trip_rounds r
    where g.golf_trip_round_id = r.id and r.golf_trip_id = p_trip and r.round_number = p_round_number and g.started_at is null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.start_trip_round_all(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.start_trip_round_all(uuid, uuid, integer) to service_role;

-- The Start round screen is the only way into scoring: a trip group's first score needs the group started.
create or replace function public.require_started_trip_group() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from scoring_groups g where g.id = new.group_id and g.source = 'trip' and g.started_at is null) then
    raise exception 'Start the round first.' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists hole_score_entries_require_start on public.hole_score_entries;
create trigger hole_score_entries_require_start before insert on public.hole_score_entries
  for each row execute function public.require_started_trip_group();

commit;
