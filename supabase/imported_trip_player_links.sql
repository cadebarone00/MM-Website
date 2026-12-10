-- Import a trip → Players (owner 2026-12-09, project_specs.md "Import a trip: Teams page, then Players page"): a player
-- picked from search is an account. Once the trip is saved, that account gets the trip invite for their own player spot
-- (the chat card + notification, like Invite players). Accepting it (answer_event_invite / the invite link) puts them in
-- that spot, so the scores already saved for it are theirs.
--
-- invite_friend can't be used: an imported trip has always ended, and the person may not be a friend. This only works
-- for the trip's creator, on an imported trip, on a player row nobody has claimed yet. Run once in Supabase.
create or replace function public.link_imported_trip_player(p_profile uuid, p_trip uuid, p_member uuid, p_user uuid, p_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_member golf_trip_members%rowtype;
begin
  if p_user = p_profile then raise exception 'That''s you.' using errcode = '22023'; end if;
  if not exists (select 1 from golf_trips where id = p_trip and imported and created_by = p_profile) then
    raise exception 'You can''t invite people to this one.' using errcode = '42501';
  end if;
  if not exists (select 1 from profiles where id = p_user and deleted_at is null) then
    raise exception 'That account isn''t there any more.' using errcode = '22023';
  end if;
  if profile_blocked_either(p_profile, p_user) then raise exception 'You can''t invite this golfer.' using errcode = '42501'; end if;
  if event_is_member(p_user, 'trip', p_trip) or event_is_organizer(p_user, 'trip', p_trip) then
    raise exception 'Already in.' using errcode = '22023';
  end if;
  if p_token is null or length(p_token) < 32 then raise exception 'Invite secret is too short.' using errcode = '22023'; end if;
  select * into v_member from golf_trip_members where id = p_member and golf_trip_id = p_trip for update;
  if v_member.id is null or v_member.profile_id is not null or v_member.role <> 'member' then
    raise exception 'That player spot is taken.' using errcode = '22023';
  end if;
  update golf_trip_members set invited_profile = p_user, invited_by = p_profile, invitation_status = 'pending', declined_at = null,
    invite_token_hash = golf_trip_invite_hash(p_token)
  where id = v_member.id;
  insert into event_invite_sends (sender, friend, kind, event_id) values (p_profile, p_user, 'trip', p_trip);
  perform dm_post_invite(p_profile, p_user, 'trip', v_member.id);
  return v_member.id;
end $$;

revoke all on function public.link_imported_trip_player(uuid, uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.link_imported_trip_player(uuid, uuid, uuid, uuid, text) to service_role;
