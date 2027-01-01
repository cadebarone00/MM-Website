-- supabase/golf_trip_setup_move_unstarted_rounds.sql
-- A trip round that has not started can change its date (owner 2026-12-31, project_specs.md "A round that has not
-- started can change its date").
--
-- What was wrong: save_golf_trip_setup froze the date of any round that had playing groups. Playing groups are made
-- by themselves as soon as a round is saved for today, so a new round could not be moved to another day: the save was
-- refused ("A round that has opened for scoring keeps its date...").
--
-- Replaces save_golf_trip_setup (golf_trip_co_organizer_schedule.sql) with TWO changes; everything else is copied
-- unchanged, the organizer / co-organizer check included:
--   1. A round is only fixed once it has STARTED: it has playing groups and the organizer turned it on, or a group
--      pressed Start, or a score is in, or a card is submitted. (The same "started" as Regroup, golf_trip_regroup.sql,
--      plus turned on.) Started rounds are exactly as protected as before.
--   2. When a round that has not started moves (number, day or date), its not-started playing groups are deleted.
--      They hold no scores. They are made again from the round's groups when the round next opens.
--
-- Run after golf_trip_co_organizer_schedule.sql, golf_trip_round_moments.sql (turned_on_at) and golf_trip_regroup.sql
-- (started_at). Safe to run more than once. Undo: re-run golf_trip_co_organizer_schedule.sql.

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
  if not found or not exists(select 1 from golf_trip_members m where m.golf_trip_id = p_trip and m.profile_id = p_profile and m.invitation_status = 'accepted'
      and (m.role = 'organizer' or exists(select 1 from golf_trip_co_organizers c where c.golf_trip_id = p_trip and c.member_id = m.id))) then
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
  -- Only rounds that have STARTED are fixed (owner 2026-12-31; it used to be any round that had playing groups, and those
  -- are made the moment a round is saved for today, so a brand-new round could never change its date). Started = it has
  -- playing groups and: the organizer turned the round on, or a group pressed Start, or a score is in, or a card is
  -- submitted. A started round keeps its round number, day and date (so its groups and scores stay with it), and once it
  -- has a score it also keeps its course. Every other round can change or go.
  if v_scored and exists (
    select 1 from golf_trip_rounds gr
    where gr.golf_trip_id = p_trip
      and exists (select 1 from scoring_groups g where g.golf_trip_round_id = gr.id)
      and (gr.turned_on_at is not null
        or exists (select 1 from scoring_groups g where g.golf_trip_round_id = gr.id and (g.started_at is not null or g.assignments_locked_at is not null))
        or exists (select 1 from scoring_groups g join hole_score_entries e on e.group_id = g.id where g.golf_trip_round_id = gr.id)
        or exists (select 1 from scoring_groups g join scoring_group_players p on p.group_id = g.id where g.golf_trip_round_id = gr.id and p.submitted_at is not null))
      and not exists (
        select 1 from jsonb_array_elements(p_rounds) r
        where (r->>'roundNumber')::integer = gr.round_number and (r->>'dayNumber')::integer = gr.day_number and (r->>'playDate')::date = gr.play_date
          and ((r->>'courseName') is not distinct from gr.course_name
               or not exists (select 1 from scoring_groups g join hole_score_entries e on e.group_id = g.id where g.golf_trip_round_id = gr.id))
      )
  ) then
    raise exception 'A round that has started keeps its date and place in the schedule (and its course once scores are in). Change the other rounds instead.' using errcode = '42501';
  end if;
  -- A round that has NOT started and is moving (its number, day or date changes): its playing groups are cleared, so
  -- they never end up on a different round. They are made again from the round's groups the next time it opens.
  -- Every round still here with groups and no exact match has not started (a started one was refused just above).
  if v_scored then
    delete from scoring_groups g using golf_trip_rounds gr
    where gr.golf_trip_id = p_trip and g.golf_trip_round_id = gr.id
      and not exists (
        select 1 from jsonb_array_elements(p_rounds) r
        where (r->>'roundNumber')::integer = gr.round_number and (r->>'dayNumber')::integer = gr.day_number and (r->>'playDate')::date = gr.play_date
      );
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
