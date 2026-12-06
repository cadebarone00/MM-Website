begin;
create table if not exists public.golf_trip_co_organizers (
  golf_trip_id uuid not null references public.golf_trips(id) on delete cascade,
  member_id uuid not null references public.golf_trip_members(id) on delete cascade,
  primary key (golf_trip_id, member_id)
);
alter table public.golf_trip_co_organizers enable row level security;
revoke all on public.golf_trip_co_organizers from public, anon, authenticated;
grant all on public.golf_trip_co_organizers to service_role;
create or replace function public.set_golf_trip_co_organizer(p_profile uuid, p_trip uuid, p_member uuid, p_enabled boolean)
returns void language plpgsql security definer set search_path=public as $$
begin
  perform id from golf_trips where id=p_trip for update;
  if not found or not exists(select 1 from golf_trip_members where golf_trip_id=p_trip and profile_id=p_profile and role='organizer' and invitation_status='accepted') then
    raise exception 'Only the organizer can manage co-organizers.' using errcode='42501';
  end if;
  if not exists(select 1 from golf_trip_members where golf_trip_id=p_trip and id=p_member and role='member' and profile_id is not null and invitation_status='accepted') then
    raise exception 'Choose an accepted trip member.' using errcode='22023';
  end if;
  if p_enabled then insert into golf_trip_co_organizers values(p_trip,p_member) on conflict do nothing;
  else delete from golf_trip_co_organizers where golf_trip_id=p_trip and member_id=p_member; end if;
end;
$$;
revoke all on function public.set_golf_trip_co_organizer(uuid,uuid,uuid,boolean) from public, anon, authenticated;
grant execute on function public.set_golf_trip_co_organizer(uuid,uuid,uuid,boolean) to service_role;
commit;
