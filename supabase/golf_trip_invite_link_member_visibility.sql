-- Let accepted trip members read the shared join link only while the organizer's
-- existing "Players can invite other players" permission is enabled.
-- Apply after invites_cleanup.sql and event_friend_invites.sql.
begin;

create or replace function public.golf_trip_link(p_profile uuid, p_trip uuid, p_new_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_trip golf_trips;
begin
  select * into v_trip from golf_trips where id = p_trip for update;
  if v_trip.id is null then return null; end if;
  if not event_is_organizer(p_profile, 'trip', p_trip)
     and not (coalesce(v_trip.players_can_invite, false) and event_is_member(p_profile, 'trip', p_trip)) then
    raise exception 'Only trip members can see the trip link when invitations are enabled.' using errcode = '42501';
  end if;
  if v_trip.join_code is null or v_trip.join_code_expires_at is not null then
    update golf_trips set join_code = p_new_key, join_code_expires_at = null where id = p_trip returning * into v_trip;
  end if;
  return jsonb_build_object('tripCode', v_trip.trip_code, 'key', v_trip.join_code, 'link', v_trip.trip_code || '-' || v_trip.join_code);
end $$;

create or replace function public.trip_players_can_invite(p_profile uuid, p_trip uuid)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare v_on boolean;
begin
  select coalesce(players_can_invite, false) into v_on from golf_trips where id = p_trip;
  if not found then return null; end if;
  if not event_is_organizer(p_profile, 'trip', p_trip)
     and not event_is_member(p_profile, 'trip', p_trip) then
    raise exception 'Only trip members can read this setting.' using errcode = '42501';
  end if;
  return coalesce(v_on, false);
end $$;

revoke all on function public.trip_players_can_invite(uuid, uuid) from public, anon, authenticated;
grant execute on function public.trip_players_can_invite(uuid, uuid) to service_role;

commit;
