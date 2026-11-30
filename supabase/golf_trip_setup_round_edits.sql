-- supabase/golf_trip_setup_round_edits.sql
-- Golf Schedule: Add Round + the round screen (project_specs.md, 2026-11-29). Replaces save_golf_trip_setup from
-- golf_trip_setup.sql with ONE change: before, any change to the trip's rounds was refused as soon as ANY round had
-- scoring groups, so after the first round opened no course, round or date could change anywhere on the trip.
-- Now only rounds that have opened for scoring are fixed (number, day, date; and course once scored); the trip's
-- dates still can't change once scoring has begun. Everything else is the same.
-- Run after golf_trip_setup.sql and golf_trip_scoring.sql. Safe to run more than once.

begin;

create or replace function public.save_golf_trip_setup(
  p_profile uuid, p_trip uuid, p_revision integer, p_write uuid, p_settings jsonb,
  p_basis jsonb, p_arrival date, p_departure date, p_capacity integer, p_rounds jsonb
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_saved golf_trip_setup;
  v_trip golf_trips;
  v_rounds jsonb;
  v_scored boolean := false;
  v_revision integer;
begin
  select * into v_trip from golf_trips where id = p_trip for update;
  if not found or not exists(select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_profile and role = 'organizer' and invitation_status = 'accepted') then
    raise exception 'Trip not found.' using errcode = '42501';
  end if;
  select * into v_saved from golf_trip_setup where golf_trip_id = p_trip;
  if v_saved.last_write_id = p_write then return jsonb_build_object('revision',v_saved.revision); end if;
  if coalesce(v_saved.revision,0) <> p_revision then raise exception 'Settings changed on another device. Reload before editing.' using errcode = '40001'; end if;
  if jsonb_typeof(p_settings) <> 'object' or octet_length(p_settings::text) > 524288 or jsonb_typeof(p_rounds) <> 'array'
    or p_capacity not between 1 and 64 or p_arrival is null or p_departure is null or p_departure < p_arrival or p_departure - p_arrival > 30 then
    raise exception 'Invalid trip settings.' using errcode = '22023';
  end if;
  if p_capacity < (select count(*) from golf_trip_members where golf_trip_id = p_trip and invitation_status = 'accepted') then
    raise exception 'Remove a joined player before lowering the player count.' using errcode = '22023';
  end if;
  perform id from golf_trip_rounds where golf_trip_id = p_trip order by round_number for update;
  select coalesce(jsonb_agg(jsonb_build_object('roundNumber',round_number,'dayNumber',day_number,'playDate',play_date,'courseName',course_name) order by round_number),'[]') into v_rounds
    from golf_trip_rounds where golf_trip_id = p_trip;
  if to_regclass('public.scoring_groups') is not null then
    execute 'select exists(select 1 from public.scoring_groups where golf_trip_id = $1)' into v_scored using p_trip;
  end if;
  if v_scored and (p_arrival <> v_trip.start_date or p_departure <> v_trip.end_date) then
    raise exception 'This trip has scoring groups. Its dates cannot be changed.' using errcode = '42501';
  end if;
  -- Only rounds that have opened for scoring are fixed: each keeps its round number, day and date (so its groups and
  -- scores stay with it), and once it has a score it also keeps its course. Every other round can change or go.
  if v_scored and exists (
    select 1 from golf_trip_rounds gr
    where gr.golf_trip_id = p_trip
      and exists (select 1 from scoring_groups g where g.golf_trip_round_id = gr.id)
      and not exists (
        select 1 from jsonb_array_elements(p_rounds) r
        where (r->>'roundNumber')::integer = gr.round_number and (r->>'dayNumber')::integer = gr.day_number and (r->>'playDate')::date = gr.play_date
          and ((r->>'courseName') is not distinct from gr.course_name
               or not exists (select 1 from scoring_groups g join hole_score_entries e on e.group_id = g.id where g.golf_trip_round_id = gr.id))
      )
  ) then
    raise exception 'A round that has opened for scoring keeps its date and place in the schedule (and its course once scores are in). Change the other rounds instead.' using errcode = '42501';
  end if;
  if p_rounds <> v_rounds then
    delete from golf_trip_rounds where golf_trip_id = p_trip and round_number not in (select (r->>'roundNumber')::integer from jsonb_array_elements(p_rounds) r);
    insert into golf_trip_rounds(golf_trip_id,round_number,day_number,play_date,course_name)
      select p_trip,(r->>'roundNumber')::integer,(r->>'dayNumber')::integer,(r->>'playDate')::date,r->>'courseName' from jsonb_array_elements(p_rounds) r
      on conflict(golf_trip_id,round_number) do update set day_number=excluded.day_number,play_date=excluded.play_date,course_name=excluded.course_name;
  end if;
  update golf_trips set start_date=p_arrival,end_date=p_departure,expected_traveler_count=p_capacity,
    planned_rounds=jsonb_array_length(p_rounds),golf_days=(select count(distinct r->>'playDate') from jsonb_array_elements(p_rounds) r),
    includes_tournament=case when p_settings ? 'localCompetitionType' then case when p_settings->'localCompetitionType'->>'individual' is not null or p_settings->'localCompetitionType'->>'team' is not null then 'yes' else 'no' end else includes_tournament end
    where id=p_trip;
  v_revision := coalesce(v_saved.revision,0)+1;
  insert into golf_trip_setup(golf_trip_id,settings,basis,revision,last_write_id)
    values(p_trip,p_settings,coalesce(v_saved.basis,p_basis),v_revision,p_write)
    on conflict(golf_trip_id) do update set settings=excluded.settings,revision=excluded.revision,last_write_id=excluded.last_write_id,updated_at=now();
  return jsonb_build_object('revision',v_revision);
end;
$$;

revoke all on function public.save_golf_trip_setup(uuid,uuid,integer,uuid,jsonb,jsonb,date,date,integer,jsonb) from public,anon,authenticated;
grant execute on function public.save_golf_trip_setup(uuid,uuid,integer,uuid,jsonb,jsonb,date,date,integer,jsonb) to service_role;

commit;
