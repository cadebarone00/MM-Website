-- supabase/event_friend_invites.sql
-- Invite friends to a Trip, Tourney or League from the app (project_specs.md "Invite friends to a Trip, Tourney or
-- League from the app", approved 2026-12-01). The organizer can always invite; players can too when the organizer turns
-- "Players can invite friends" on (players_can_invite, off by default). Only friends (profile_friend_ids) can be
-- invited. The friend gets an Accept / Decline invite on the app's Invites page. Nobody is added without saying yes.
--
-- kind is 'trip' | 'tourney' | 'league'. Functions:
--   event_can_invite(profile, kind, id)                 may this profile send friend invites for it?
--   set_players_can_invite(profile, kind, id, on)       organizer only
--   friend_invite_list(profile, kind, id)               my friends + none / invited / joined (null for outsiders)
--   invite_friend(profile, kind, id, friend, token)     send one; token = the trip invite link's secret (trips only)
--   my_event_invites(profile)                           my waiting invites, newest first
--   answer_event_invite(profile, kind, invite, accept, handicap)  accept → the event's id; decline → null
--
-- Trips build on golf_trip_invitations.sql: a friend invite is the usual invited member row, plus invited_profile
-- saying whose it is (so it shows on their Invites page and only they can answer it from there; the link still works).
--
-- Access: the server only (service-role key); the profile id always comes from the signed-in session.
-- Prerequisites: golf_trips.sql, golf_trip_invitations.sql, profile_friends.sql, profile_suggestions.sql,
--   tournament_codes.sql, tournament_invites.sql, leagues.sql. Safe to run more than once.

begin;

alter table public.golf_trips add column if not exists players_can_invite boolean not null default false;
alter table public.code_tournaments add column if not exists players_can_invite boolean not null default false;
alter table public.leagues add column if not exists players_can_invite boolean not null default false;

alter table public.golf_trip_members add column if not exists invited_profile uuid references public.profiles(id) on delete cascade;
create unique index if not exists golf_trip_members_open_friend_invite_key
  on public.golf_trip_members (golf_trip_id, invited_profile) where invitation_status = 'pending' and invited_profile is not null;

create or replace function public.event_check_kind(p_kind text)
returns void language plpgsql immutable as $$
begin
  if p_kind is null or p_kind not in ('trip', 'tourney', 'league') then
    raise exception 'Unknown invite type.' using errcode = '22023';
  end if;
end $$;

create or replace function public.event_is_organizer(p_profile uuid, p_kind text, p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select case p_kind
    when 'trip' then exists (select 1 from golf_trip_members where golf_trip_id = p_id and profile_id = p_profile and role = 'organizer')
    else false end;
$$;

create or replace function public.event_is_member(p_profile uuid, p_kind text, p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select case p_kind
    when 'trip' then exists (select 1 from golf_trip_members where golf_trip_id = p_id and profile_id = p_profile and invitation_status = 'accepted')
    else false end;
$$;

create or replace function public.event_players_can_invite(p_kind text, p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(case p_kind
    when 'trip' then (select players_can_invite from golf_trips where id = p_id)
    else false end, false);
$$;

create or replace function public.event_has_ended(p_kind text, p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select false;
$$;

create or replace function public.event_can_invite(p_profile uuid, p_kind text, p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select not event_has_ended(p_kind, p_id) and (
    event_is_organizer(p_profile, p_kind, p_id)
    or (event_players_can_invite(p_kind, p_id) and event_is_member(p_profile, p_kind, p_id)));
$$;

create or replace function public.set_players_can_invite(p_profile uuid, p_kind text, p_id uuid, p_on boolean)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform event_check_kind(p_kind);
  if p_on is null then raise exception 'Pick Yes or No.' using errcode = '22023'; end if;
  if not event_is_organizer(p_profile, p_kind, p_id) then
    raise exception 'Only the organizer can change this.' using errcode = '42501';
  end if;
  if p_kind = 'trip' then update golf_trips set players_can_invite = p_on where id = p_id; end if;
  return p_on;
end $$;

-- Is p_friend's invite to it still waiting? (Open = not answered yet.)
create or replace function public.event_open_invite(p_kind text, p_id uuid, p_friend uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select case p_kind
    when 'trip' then exists (select 1 from golf_trip_members where golf_trip_id = p_id and invited_profile = p_friend and invitation_status = 'pending')
    else false end;
$$;

create or replace function public.friend_invite_list(p_profile uuid, p_kind text, p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_organizer boolean;
begin
  perform event_check_kind(p_kind);
  v_organizer := event_is_organizer(p_profile, p_kind, p_id);
  if not v_organizer and not event_is_member(p_profile, p_kind, p_id) then return null; end if;
  return jsonb_build_object(
    'canInvite', event_can_invite(p_profile, p_kind, p_id),
    'playersCanInvite', event_players_can_invite(p_kind, p_id),
    'isOrganizer', v_organizer,
    'friends', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.display_name, 'username', p.username, 'avatarPath', p.avatar_path,
        'status', case when event_is_member(p.id, p_kind, p_id) or event_is_organizer(p.id, p_kind, p_id) then 'joined'
                       when event_open_invite(p_kind, p_id, p.id) then 'invited' else 'none' end)
        order by lower(p.display_name), p.id), '[]'::jsonb)
      from profiles p
      where p.id in (select profile_friend_ids(p_profile)) and p.deleted_at is null and p.display_name is not null));
end $$;

create or replace function public.invite_friend(p_profile uuid, p_kind text, p_id uuid, p_friend uuid, p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_friend profiles%rowtype; v_invite uuid;
begin
  perform event_check_kind(p_kind);
  if p_friend = p_profile then raise exception 'That''s you.' using errcode = '22023'; end if;
  if event_has_ended(p_kind, p_id) then raise exception 'This one has ended.' using errcode = '22023'; end if;
  if not event_can_invite(p_profile, p_kind, p_id) then
    raise exception 'You can''t invite people to this one.' using errcode = '42501';
  end if;
  if p_friend not in (select profile_friend_ids(p_profile)) then
    raise exception 'You can only invite friends.' using errcode = '22023';
  end if;
  select * into v_friend from profiles where id = p_friend and deleted_at is null;
  if v_friend.id is null then raise exception 'You can only invite friends.' using errcode = '22023'; end if;
  if event_is_member(p_friend, p_kind, p_id) or event_is_organizer(p_friend, p_kind, p_id) then
    raise exception 'Already in.' using errcode = '22023';
  end if;
  if event_open_invite(p_kind, p_id, p_friend) then raise exception 'Already invited.' using errcode = '22023'; end if;

  if p_kind = 'trip' then
    if p_token is null or length(p_token) < 32 then raise exception 'Invite secret is too short.' using errcode = '22023'; end if;
    begin
      insert into golf_trip_members (golf_trip_id, display_name, email, role, invitation_status, invite_token_hash, invited_by, invited_profile)
      values (p_id, left(coalesce(nullif(btrim(v_friend.display_name), ''), 'Golfer'), 120), nullif(lower(btrim(coalesce(v_friend.email, ''))), ''),
              'member', 'pending', golf_trip_invite_hash(p_token), p_profile, p_friend)
      returning id into v_invite;
    exception when unique_violation then
      raise exception 'Already invited.' using errcode = '22023';
    end;
  end if;
  return jsonb_build_object('inviteId', v_invite);
end $$;

create or replace function public.my_event_invites(p_profile uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(to_jsonb(i) - 'at' order by i.at desc), '[]'::jsonb) from (
    select 'trip' as kind, m.id as "inviteId", t.id as "eventId", t.name, coalesce(o.display_name, 'Someone') as "inviterName",
           null::text as scoring, false as "needsHandicap", m.created_at as "createdAt", m.created_at as at
      from golf_trip_members m join golf_trips t on t.id = m.golf_trip_id left join profiles o on o.id = m.invited_by
      where m.invited_profile = p_profile and m.invitation_status = 'pending'
        and not event_is_member(p_profile, 'trip', t.id) and not event_is_organizer(p_profile, 'trip', t.id)
  ) i;
$$;

create or replace function public.answer_event_invite(p_profile uuid, p_kind text, p_invite uuid, p_accept boolean, p_handicap numeric)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_member golf_trip_members%rowtype;
begin
  perform event_check_kind(p_kind);
  if p_accept is null then raise exception 'Accept or decline.' using errcode = '22023'; end if;
  if p_kind = 'trip' then
    select * into v_member from golf_trip_members where id = p_invite for update;
    if v_member.id is null or v_member.invited_profile is distinct from p_profile then
      raise exception 'This invite isn''t yours.' using errcode = '42501';
    end if;
    -- Already on the trip (this invite, or another way): accepting again just opens it.
    if v_member.profile_id = p_profile or event_is_member(p_profile, 'trip', v_member.golf_trip_id) or event_is_organizer(p_profile, 'trip', v_member.golf_trip_id) then
      return case when p_accept then v_member.golf_trip_id else null end;
    end if;
    if v_member.invitation_status <> 'pending' or v_member.profile_id is not null then
      raise exception 'This invite isn''t open any more.' using errcode = '22023';
    end if;
    if not p_accept then
      update golf_trip_members set invitation_status = 'declined', declined_at = now(), invite_token_hash = null where id = v_member.id;
      return null;
    end if;
    begin
      update golf_trip_members set profile_id = p_profile, invitation_status = 'accepted', claimed_at = now() where id = v_member.id and profile_id is null;
    exception when unique_violation then
      null; -- joined this trip another way at the same moment
    end;
    return v_member.golf_trip_id;
  end if;
  raise exception 'Unknown invite type.' using errcode = '22023';
end $$;

do $$
declare f text;
begin
  foreach f in array array['event_check_kind(text)', 'event_is_organizer(uuid, text, uuid)', 'event_is_member(uuid, text, uuid)',
    'event_players_can_invite(text, uuid)', 'event_has_ended(text, uuid)', 'event_can_invite(uuid, text, uuid)',
    'set_players_can_invite(uuid, text, uuid, boolean)', 'event_open_invite(text, uuid, uuid)', 'friend_invite_list(uuid, text, uuid)',
    'invite_friend(uuid, text, uuid, uuid, text)', 'my_event_invites(uuid)', 'answer_event_invite(uuid, text, uuid, boolean, numeric)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

commit;

-- Undo (keeps every invite row; removes the friend-invite parts):
--   drop function if exists public.answer_event_invite(uuid, text, uuid, boolean, numeric), public.my_event_invites(uuid),
--     public.invite_friend(uuid, text, uuid, uuid, text), public.friend_invite_list(uuid, text, uuid),
--     public.event_open_invite(text, uuid, uuid), public.set_players_can_invite(uuid, text, uuid, boolean),
--     public.event_can_invite(uuid, text, uuid), public.event_has_ended(text, uuid), public.event_players_can_invite(text, uuid),
--     public.event_is_member(uuid, text, uuid), public.event_is_organizer(uuid, text, uuid), public.event_check_kind(text);
--   drop index if exists public.golf_trip_members_open_friend_invite_key;
--   alter table public.golf_trip_members drop column if exists invited_profile;
--   alter table public.golf_trips drop column if exists players_can_invite;
--   alter table public.code_tournaments drop column if exists players_can_invite;
--   alter table public.leagues drop column if exists players_can_invite;
