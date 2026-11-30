-- Apply after golf_trip_group_initialization.sql, golf_trip_round_pars.sql and golf_trip_start_round.sql.
-- Organizer-reviewed regrouping preserves unchanged groups, and fails if the reviewed state has changed.
begin;
create or replace function public.apply_trip_regroup(p_actor uuid, p_trip uuid, p_round integer, p_expected jsonb, p_groups jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r golf_trip_rounds; g jsonb; p jsonb; current_snapshot jsonb; ids uuid[]; attesters uuid[]; all_ids uuid[] := '{}';
  keep_ids uuid[] := '{}'; old_id uuid; new_id uuid; n integer; ord integer;
begin
  if not exists(select 1 from golf_trip_members where golf_trip_id=p_trip and profile_id=p_actor and role='organizer' and invitation_status='accepted') then
    raise exception 'Only the organizer can change groups.' using errcode='42501'; end if;
  select * into r from golf_trip_rounds where golf_trip_id=p_trip and round_number=p_round for update;
  if r.id is null then raise exception 'Round not found.' using errcode='P0002'; end if;
  perform 1 from scoring_groups where golf_trip_round_id=r.id order by id for update;
  if exists(select 1 from scoring_groups where golf_trip_round_id=r.id and (started_at is not null or assignments_locked_at is not null))
    or exists(select 1 from hole_score_entries e join scoring_groups sg on sg.id=e.group_id where sg.golf_trip_round_id=r.id)
    or exists(select 1 from scoring_group_players p join scoring_groups sg on sg.id=p.group_id where sg.golf_trip_round_id=r.id and p.submitted_at is not null)
    or exists(select 1 from scorecard_submissions sc join scoring_groups sg on sg.id=sc.group_id where sg.golf_trip_round_id=r.id) then
    raise exception 'Groups cannot change after the round starts.' using errcode='22023'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',sg.id,'number',sg.group_number,'startHole',sg.start_hole,
    'players',(select jsonb_agg(jsonb_build_object('profileId',p.profile_id,'attesterProfileId',p.attester_profile_id,'side',p.side) order by p.play_order)
      from scoring_group_players p where p.group_id=sg.id)) order by sg.group_number),'[]'::jsonb) into current_snapshot
    from scoring_groups sg where sg.golf_trip_round_id=r.id;
  if current_snapshot is distinct from p_expected then raise exception 'Groups changed since the review. Refresh and review again.' using errcode='40001'; end if;
  if jsonb_typeof(p_groups) is distinct from 'array' or jsonb_array_length(p_groups) < 1 or jsonb_array_length(p_groups) > 50 then
    raise exception 'Check the groups.' using errcode='22023'; end if;
  for g in select value from jsonb_array_elements(p_groups) loop
    if jsonb_typeof(g->'players') is distinct from 'array' or jsonb_array_length(g->'players') < 2 then
      raise exception 'Each group needs at least two players.' using errcode='22023'; end if;
    select array_agg((x->>'profileId')::uuid), array_agg((x->>'attesterProfileId')::uuid) into ids,attesters from jsonb_array_elements(g->'players') x;
    if all_ids && ids or (select count(distinct id) from unnest(ids) id) <> cardinality(ids)
      or exists(select 1 from unnest(ids) u(pid) where not exists(select 1 from golf_trip_members m where m.golf_trip_id=p_trip and m.profile_id=u.pid and m.invitation_status='accepted'))
      or exists(select 1 from unnest(attesters) a where a is null or not a=any(ids))
      or exists(select 1 from jsonb_array_elements(g->'players') x where x->>'profileId'=x->>'attesterProfileId')
      or (select count(distinct a) from unnest(attesters) a) <> cardinality(ids) then raise exception 'Invalid group or attester.' using errcode='22023'; end if;
    all_ids := all_ids || ids;
    old_id := nullif(g->>'existingGroupId','')::uuid;
    if old_id is not null then
      if old_id=any(keep_ids) or not exists(select 1 from scoring_groups where id=old_id and golf_trip_round_id=r.id)
        or (select array_agg(profile_id order by profile_id) from scoring_group_players where group_id=old_id) is distinct from (select array_agg(id order by id) from unnest(ids) id)
        or exists(select 1 from jsonb_array_elements(g->'players') x join scoring_group_players p on p.group_id=old_id and p.profile_id=(x->>'profileId')::uuid
          where p.attester_profile_id is distinct from (x->>'attesterProfileId')::uuid or p.side is distinct from nullif(x->>'side','')) then
        raise exception 'An existing group changed. Refresh and review again.' using errcode='40001'; end if;
      keep_ids := array_append(keep_ids,old_id);
    end if;
  end loop;
  if exists(select 1 from golf_trip_members m where m.golf_trip_id=p_trip and m.profile_id is not null and m.invitation_status='accepted' and not m.profile_id=any(all_ids)) then
    raise exception 'The roster changed. Refresh and review again.' using errcode='40001'; end if;
  delete from scoring_groups where golf_trip_round_id=r.id and not id=any(keep_ids);
  for g in select value from jsonb_array_elements(p_groups) loop
    if nullif(g->>'existingGroupId','') is not null then continue; end if;
    select x into n from generate_series(1,50) x where not exists(select 1 from scoring_groups where golf_trip_round_id=r.id and group_number=x) order by x limit 1;
    if n is null then raise exception 'Too many groups.' using errcode='22023'; end if;
    insert into scoring_groups(source,golf_trip_id,golf_trip_round_id,group_number,created_by) values('trip',p_trip,r.id,n,p_actor) returning id into new_id;
    ord := 0;
    for p in select value from jsonb_array_elements(g->'players') loop
      ord := ord + 1;
      insert into scoring_group_players(group_id,profile_id,play_order,side,attester_profile_id)
      values(new_id,(p->>'profileId')::uuid,ord,nullif(p->>'side',''),(p->>'attesterProfileId')::uuid);
    end loop;
  end loop;
  return get_trip_round_scoring(p_actor,p_trip,p_round);
end $$;
revoke all on function public.apply_trip_regroup(uuid,uuid,integer,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.apply_trip_regroup(uuid,uuid,integer,jsonb,jsonb) to service_role;
commit;
