-- Apply after golf_trip_group_initialization.sql. Organizer-only changes must be made before any group starts scoring.
begin;
create or replace function public.set_trip_group_attesters(p_actor uuid, p_trip uuid, p_round integer, p_group uuid, p_assignments jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_round golf_trip_rounds; v_group scoring_groups; v_count integer;
begin
  if not exists (select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_actor and role = 'organizer' and invitation_status = 'accepted') then
    raise exception 'Only the organizer can change attesters.' using errcode = '42501';
  end if;
  select * into v_round from golf_trip_rounds where golf_trip_id = p_trip and round_number = p_round for update;
  if v_round.id is null then raise exception 'Round not found.' using errcode = 'P0002'; end if;
  -- Serialize against all score writes and group changes before deciding whether the round has started.
  perform 1 from scoring_groups where golf_trip_round_id = v_round.id order by id for update;
  select * into v_group from scoring_groups where id = p_group and golf_trip_round_id = v_round.id and golf_trip_id = p_trip;
  if v_group.id is null then raise exception 'Group not found.' using errcode = 'P0002'; end if;
  if exists (select 1 from scoring_groups where golf_trip_round_id = v_round.id and (assignments_locked_at is not null or started_at is not null))
    or exists (select 1 from hole_score_entries e join scoring_groups g on g.id = e.group_id where g.golf_trip_round_id = v_round.id) then
    raise exception 'Attesters cannot change after scoring starts.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_assignments) is distinct from 'array' then raise exception 'Check the assignments.' using errcode = '22023'; end if;
  select count(*) into v_count from scoring_group_players where group_id = p_group;
  if v_count < 2 or jsonb_array_length(p_assignments) <> v_count then raise exception 'Assign one attester to every player.' using errcode = '22023'; end if;
  if exists (select 1 from jsonb_array_elements(p_assignments) a where jsonb_typeof(a) <> 'object'
      or coalesce(a->>'playerId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or coalesce(a->>'attesterId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') then
    raise exception 'Check the assignments.' using errcode = '22023';
  end if;
  if exists (select 1 from jsonb_array_elements(p_assignments) a where (a->>'playerId')::uuid = (a->>'attesterId')::uuid
    or not exists (select 1 from scoring_group_players where group_id = p_group and profile_id = (a->>'playerId')::uuid)
    or not exists (select 1 from scoring_group_players where group_id = p_group and profile_id = (a->>'attesterId')::uuid))
    or (select count(distinct (a->>'playerId')::uuid) from jsonb_array_elements(p_assignments) a) <> v_count
    or (select count(distinct (a->>'attesterId')::uuid) from jsonb_array_elements(p_assignments) a) <> v_count then
    raise exception 'Every player must have a different in-group attester.' using errcode = '22023';
  end if;
  update scoring_group_players p set attester_profile_id = (a.value->>'attesterId')::uuid
    from jsonb_array_elements(p_assignments) a(value) where p.group_id = p_group and p.profile_id = (a.value->>'playerId')::uuid;
  return get_trip_round_scoring(p_actor, p_trip, p_round);
end $$;
revoke all on function public.set_trip_group_attesters(uuid, uuid, integer, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.set_trip_group_attesters(uuid, uuid, integer, uuid, jsonb) to service_role;
commit;
