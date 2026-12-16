-- Team Draft: Reset button (owner 2026-12-15). The live database was missing reset_golf_trip_team_draft, so Reset in the Draft Room failed.
-- Safe to run more than once. Clears every pick and sends the draft back to not-started; a confirmed draft can't be reset.
begin;
create or replace function public.reset_golf_trip_team_draft(p_profile uuid, p_trip uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform id from golf_trips where id = p_trip for update;
  if not exists(select 1 from golf_trip_members where golf_trip_id = p_trip and profile_id = p_profile and role = 'organizer' and invitation_status = 'accepted') then raise exception 'Only the organizer can reset the draft.' using errcode = '42501'; end if;
  perform golf_trip_id from golf_trip_team_draft where golf_trip_id = p_trip for update;
  if exists(select 1 from golf_trip_team_draft where golf_trip_id = p_trip and completed_at is not null) then raise exception 'Confirmed teams cannot be reset here.' using errcode = '22023'; end if;
  delete from golf_trip_team_draft_picks where golf_trip_id = p_trip;
  update golf_trip_team_draft set started_at = null, started_by = null where golf_trip_id = p_trip;
  return get_golf_trip_team_draft(p_profile, p_trip);
end;
$$;
revoke all on function public.reset_golf_trip_team_draft(uuid, uuid) from public, anon, authenticated;
grant execute on function public.reset_golf_trip_team_draft(uuid, uuid) to service_role;
commit;
