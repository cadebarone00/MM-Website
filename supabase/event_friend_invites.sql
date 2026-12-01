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
-- Tourneys build on tournament_invites.sql: a friend invite is a code_tournament_invites row with profile_id set (no
-- email, no link); accepting joins through join_code_tournament, like the email link does.
-- Leagues had no invites (code only): league_invites holds friend invites; accepting joins through join_league.
--
-- Access: the server only (service-role key); the profile id always comes from the signed-in session.
-- Prerequisites: golf_trips.sql, golf_trip_invitations.sql, profile_friends.sql, profile_suggestions.sql,
--   tournament_codes.sql, tournament_invites.sql, leagues.sql. Safe to run more than once.

begin;

alter table public.golf_trips add column if not exists players_can_invite boolean not null default false;
alter table public.code_tournaments add column if not exists players_can_invite boolean not null default false;
alter table public.leagues add column if not exists players_can_invite boolean not null default false;

-- Trips: whose friend invite this member row is.
alter table public.golf_trip_members add column if not exists invited_profile uuid references public.profiles(id) on delete cascade;
create unique index if not exists golf_trip_members_open_friend_invite_key
  on public.golf_trip_members (golf_trip_id, invited_profile) where invitation_status = 'pending' and invited_profile is not null;

-- Tourneys: a friend invite names the account instead of an email + link.
alter table public.code_tournament_invites add column if not exists profile_id uuid references public.profiles(id) on delete cascade;
alter table public.code_tournament_invites add column if not exists invited_by uuid references public.profiles(id) on delete set null;
alter table public.code_tournament_invites add column if not exists declined_at timestamptz;
alter table public.code_tournament_invites alter column email drop not null;
alter table public.code_tournament_invites alter column token_hash drop not null;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'code_tournament_invites_email_or_profile') then
    alter table public.code_tournament_invites add constraint code_tournament_invites_email_or_profile check (email is not null or profile_id is not null);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'code_tournament_invites_token_or_profile') then
    alter table public.code_tournament_invites add constraint code_tournament_invites_token_or_profile check (token_hash is not null or profile_id is not null);
  end if;
end $$;
create unique index if not exists code_tournament_invites_open_friend_key
  on public.code_tournament_invites (tournament_id, profile_id) where profile_id is not null and accepted_at is null and declined_at is null;

-- Leagues: friend invites (nobody reads or writes the table directly; the functions below do).
create table if not exists public.league_invites (
  id uuid primary key default gen_random_uuid(),
  league_id uuid not null references public.leagues(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  invited_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  declined_at timestamptz
);
create unique index if not exists league_invites_open_key on public.league_invites (league_id, profile_id) where accepted_at is null and declined_at is null;
create index if not exists league_invites_profile_idx on public.league_invites (profile_id);
alter table public.league_invites enable row level security;
revoke all on public.league_invites from public, anon, authenticated;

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
    when 'tourney' then exists (select 1 from code_tournaments where id = p_id and organizer = p_profile)
    when 'league' then exists (select 1 from leagues where id = p_id and organizer = p_profile)
    else false end;
$$;

-- In it (the organizer counts). Tourneys / Leagues use their own member checks, so a player who left isn't "in".
create or replace function public.event_is_member(p_profile uuid, p_kind text, p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select case p_kind
    when 'trip' then exists (select 1 from golf_trip_members where golf_trip_id = p_id and profile_id = p_profile and invitation_status = 'accepted')
    when 'tourney' then code_tournament_is_member(p_profile, p_id)
    when 'league' then league_is_member(p_profile, p_id)
    else false end;
$$;

create or replace function public.event_players_can_invite(p_kind text, p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(case p_kind
    when 'trip' then (select players_can_invite from golf_trips where id = p_id)
    when 'tourney' then (select players_can_invite from code_tournaments where id = p_id)
    when 'league' then (select players_can_invite from leagues where id = p_id)
    else false end, false);
$$;

create or replace function public.event_has_ended(p_kind text, p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select case p_kind
    when 'tourney' then coalesce((select status <> 'live' from code_tournaments where id = p_id), false)
    when 'league' then coalesce((select status <> 'live' from leagues where id = p_id), false)
    else false end;
$$;

-- Tourneys refuse new players once a round's scoring has started (tournament_field_lock.sql). Read through to_jsonb so
-- this works before that file has been run (no column = never started).
create or replace function public.event_scoring_started(p_kind text, p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select case p_kind
    when 'tourney' then exists (select 1 from code_tournament_rounds r where r.tournament_id = p_id and (to_jsonb(r) ->> 'scoring_started_at') is not null)
    else false end;
$$;

create or replace function public.event_can_invite(p_profile uuid, p_kind text, p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select not event_has_ended(p_kind, p_id) and not event_scoring_started(p_kind, p_id) and (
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
  if p_kind = 'tourney' then update code_tournaments set players_can_invite = p_on where id = p_id; end if;
  if p_kind = 'league' then update leagues set players_can_invite = p_on where id = p_id; end if;
  return p_on;
end $$;

-- Is p_friend's invite to it still waiting? (Open = not answered yet.)
create or replace function public.event_open_invite(p_kind text, p_id uuid, p_friend uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select case p_kind
    when 'trip' then exists (select 1 from golf_trip_members where golf_trip_id = p_id and invited_profile = p_friend and invitation_status = 'pending')
    when 'tourney' then exists (select 1 from code_tournament_invites where tournament_id = p_id and profile_id = p_friend and accepted_at is null and declined_at is null)
    when 'league' then exists (select 1 from league_invites where league_id = p_id and profile_id = p_friend and accepted_at is null and declined_at is null)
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
declare v_friend profiles%rowtype; v_invite uuid; v_name text; v_email text;
begin
  perform event_check_kind(p_kind);
  if p_friend = p_profile then raise exception 'That''s you.' using errcode = '22023'; end if;
  if event_has_ended(p_kind, p_id) then raise exception 'This one has ended.' using errcode = '22023'; end if;
  if event_scoring_started(p_kind, p_id) then raise exception 'Scoring has started, so no new players can join.' using errcode = '22023'; end if;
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
  v_name := coalesce(nullif(btrim(v_friend.display_name), ''), 'Golfer');

  begin
    if p_kind = 'trip' then
      if p_token is null or length(p_token) < 32 then raise exception 'Invite secret is too short.' using errcode = '22023'; end if;
      v_email := nullif(lower(btrim(coalesce(v_friend.email, ''))), '');
      -- An unclaimed invite already meant for this friend (a friend invite they declined, or an earlier email invite to
      -- their address): reopen it with a new link instead of a second row (the email is unique per trip).
      select id into v_invite from golf_trip_members
        where golf_trip_id = p_id and role = 'member' and profile_id is null
          and (invited_profile = p_friend or (v_email is not null and lower(email) = v_email))
        order by (invited_profile = p_friend) desc nulls last, created_at desc limit 1
        for update;
      if v_invite is not null then
        update golf_trip_members set invited_profile = p_friend, invited_by = p_profile, invitation_status = 'pending', declined_at = null,
          invite_token_hash = golf_trip_invite_hash(p_token)
        where id = v_invite;
      else
        -- The friend's account email only goes on the row when the organizer invites (the organizer sees member emails
        -- in Trip Settings); a player's invite never shows the organizer someone's login email.
        insert into golf_trip_members (golf_trip_id, display_name, email, role, invitation_status, invite_token_hash, invited_by, invited_profile)
        values (p_id, left(v_name, 120), case when event_is_organizer(p_profile, 'trip', p_id) then v_email end,
                'member', 'pending', golf_trip_invite_hash(p_token), p_profile, p_friend)
        returning id into v_invite;
      end if;
    elsif p_kind = 'tourney' then
      insert into code_tournament_invites (tournament_id, name, profile_id, invited_by)
      values (p_id, left(v_name, 80), p_friend, p_profile)
      returning id into v_invite;
    elsif p_kind = 'league' then
      insert into league_invites (league_id, profile_id, invited_by) values (p_id, p_friend, p_profile)
      returning id into v_invite;
    end if;
  exception when unique_violation then
    raise exception 'Already invited.' using errcode = '22023';
  end;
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
    union all
    select 'tourney', i.id, t.id, t.name, coalesce(o.display_name, 'Someone'),
           t.scoring, t.scoring = 'Net' and i.handicap is null, i.created_at, i.created_at
      from code_tournament_invites i join code_tournaments t on t.id = i.tournament_id left join profiles o on o.id = i.invited_by
      where i.profile_id = p_profile and i.accepted_at is null and i.declined_at is null and t.status = 'live'
        and not code_tournament_is_member(p_profile, t.id) and not event_scoring_started('tourney', t.id)
    union all
    select 'league', i.id, l.id, l.name, coalesce(o.display_name, 'Someone'),
           l.scoring, l.scoring = 'Net', i.created_at, i.created_at
      from league_invites i join leagues l on l.id = i.league_id left join profiles o on o.id = i.invited_by
      where i.profile_id = p_profile and i.accepted_at is null and i.declined_at is null and l.status = 'live'
        and not league_is_member(p_profile, l.id)
  ) i;
$$;

-- A handicap index for a Net event: the invite's own, or the one typed on accept (-10 to 54).
create or replace function public.event_invite_handicap(p_scoring text, p_saved numeric, p_typed numeric)
returns numeric language plpgsql immutable as $$
declare v numeric := coalesce(p_saved, p_typed);
begin
  if (p_scoring = 'Net' and v is null) or (v is not null and v not between -10 and 54) then
    raise exception 'Enter a handicap index from -10 to 54.' using errcode = '22023';
  end if;
  return v;
end $$;

create or replace function public.answer_event_invite(p_profile uuid, p_kind text, p_invite uuid, p_accept boolean, p_handicap numeric)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_member golf_trip_members%rowtype; v_tinvite code_tournament_invites%rowtype; v_tourney code_tournaments%rowtype;
  v_linvite league_invites%rowtype; v_league leagues%rowtype;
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

  if p_kind = 'tourney' then
    select * into v_tinvite from code_tournament_invites where id = p_invite for update;
    if v_tinvite.id is null or v_tinvite.profile_id is distinct from p_profile then
      raise exception 'This invite isn''t yours.' using errcode = '42501';
    end if;
    select * into v_tourney from code_tournaments where id = v_tinvite.tournament_id;
    -- Already in it (this invite, or by code / email link): accepting again just opens it.
    if v_tinvite.accepted_at is not null or code_tournament_is_member(p_profile, v_tourney.id) then
      if p_accept and v_tinvite.accepted_at is null then
        update code_tournament_invites set accepted_by = p_profile, accepted_at = now() where id = v_tinvite.id;
      end if;
      return case when p_accept then v_tourney.id else null end;
    end if;
    if v_tinvite.declined_at is not null then raise exception 'This invite isn''t open any more.' using errcode = '22023'; end if;
    if not p_accept then
      update code_tournament_invites set declined_at = now() where id = v_tinvite.id;
      return null;
    end if;
    perform join_code_tournament(p_profile, v_tourney.code, event_invite_handicap(v_tourney.scoring, v_tinvite.handicap, p_handicap));
    update code_tournament_invites set accepted_by = p_profile, accepted_at = now() where id = v_tinvite.id;
    return v_tourney.id;
  end if;

  if p_kind = 'league' then
    select * into v_linvite from league_invites where id = p_invite for update;
    if v_linvite.id is null or v_linvite.profile_id is distinct from p_profile then
      raise exception 'This invite isn''t yours.' using errcode = '42501';
    end if;
    select * into v_league from leagues where id = v_linvite.league_id;
    -- Already in it (this invite, or by code): accepting again just opens it.
    if v_linvite.accepted_at is not null or league_is_member(p_profile, v_league.id) then
      if p_accept and v_linvite.accepted_at is null then update league_invites set accepted_at = now() where id = v_linvite.id; end if;
      return case when p_accept then v_league.id else null end;
    end if;
    if v_linvite.declined_at is not null then raise exception 'This invite isn''t open any more.' using errcode = '22023'; end if;
    if not p_accept then
      update league_invites set declined_at = now() where id = v_linvite.id;
      return null;
    end if;
    perform join_league(p_profile, v_league.code, event_invite_handicap(v_league.scoring, null, p_handicap));
    update league_invites set accepted_at = now() where id = v_linvite.id;
    return v_league.id;
  end if;

  raise exception 'Unknown invite type.' using errcode = '22023';
end $$;

do $$
declare f text;
begin
  foreach f in array array['event_check_kind(text)', 'event_is_organizer(uuid, text, uuid)', 'event_is_member(uuid, text, uuid)',
    'event_players_can_invite(text, uuid)', 'event_has_ended(text, uuid)', 'event_scoring_started(text, uuid)', 'event_can_invite(uuid, text, uuid)',
    'set_players_can_invite(uuid, text, uuid, boolean)', 'event_open_invite(text, uuid, uuid)', 'friend_invite_list(uuid, text, uuid)',
    'invite_friend(uuid, text, uuid, uuid, text)', 'my_event_invites(uuid)', 'event_invite_handicap(text, numeric, numeric)',
    'answer_event_invite(uuid, text, uuid, boolean, numeric)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

commit;

-- Undo (keeps every invite row; removes the friend-invite parts). Tourney friend invites have no email or link, so
-- delete them first if you put email / token_hash back to NOT NULL:
--   drop function if exists public.answer_event_invite(uuid, text, uuid, boolean, numeric), public.event_invite_handicap(text, numeric, numeric),
--     public.my_event_invites(uuid), public.invite_friend(uuid, text, uuid, uuid, text), public.friend_invite_list(uuid, text, uuid),
--     public.event_open_invite(text, uuid, uuid), public.set_players_can_invite(uuid, text, uuid, boolean),
--     public.event_can_invite(uuid, text, uuid), public.event_scoring_started(text, uuid), public.event_has_ended(text, uuid), public.event_players_can_invite(text, uuid),
--     public.event_is_member(uuid, text, uuid), public.event_is_organizer(uuid, text, uuid), public.event_check_kind(text);
--   drop table if exists public.league_invites;
--   drop index if exists public.golf_trip_members_open_friend_invite_key, public.code_tournament_invites_open_friend_key;
--   alter table public.code_tournament_invites drop constraint if exists code_tournament_invites_email_or_profile,
--     drop constraint if exists code_tournament_invites_token_or_profile, drop column if exists declined_at,
--     drop column if exists invited_by, drop column if exists profile_id;
--   alter table public.golf_trip_members drop column if exists invited_profile;
--   alter table public.golf_trips drop column if exists players_can_invite;
--   alter table public.code_tournaments drop column if exists players_can_invite;
--   alter table public.leagues drop column if exists players_can_invite;
