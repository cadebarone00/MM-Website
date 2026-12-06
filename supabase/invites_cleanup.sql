-- supabase/invites_cleanup.sql
-- Invites cleanup (project_specs.md "Feature: Invites cleanup: resend in Messages (max 5 per friend / 30 min) + one
-- Trip link in Settings", approved 2026-12-06).
--
-- Part 1, in-app invites (Trip / Tourney / League):
--   - invite_friend no longer refuses "Already invited": sending again RESENDS the same invite (a trip gets a new link
--     secret on the same member row; a tourney / league reuses its open invite row) and posts a NEW card in the chat.
--   - At most 5 sends from one person to the same friend in any 30 minutes (event_invite_sends keeps every send).
--   - An older card for an invite that was sent again shows "resent" (no Accept / Decline on it).
--   - friend_invite_list adds retryAt per friend (when I can send to them again; null = now).
--
-- Part 2, the Trip link (trips only): one link per trip, /golf-trips/join/<TRIPID>-<key>. The Trip ID (trip_code,
-- golf_trip_codes.sql) never changes; the key is golf_trips.join_code. Organizer only can read it or Reset it (new
-- key). It doesn't expire (join_code_expires_at stays null). The old 30-minute links are wiped once, and the old
-- functions for them and for the 6-character trip invite code are removed.
--
-- Access: like the files it builds on: no direct reads/writes; the server calls these with the signed-in profile id.
-- Prerequisites: golf_trip_join_links.sql, golf_trip_codes.sql, join_codes.sql, event_friend_invites.sql,
--   direct_messages.sql. Safe to run more than once. Undo: see the bottom.

begin;

do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'golf_trips' and column_name = 'trip_code') then
    raise exception 'Run supabase/golf_trip_codes.sql first (it gives every trip its Trip ID).';
  end if;
end $$;

-- ——— Part 1: resend + the 5-per-30-minutes limit ————————————————————————————————————————————————————————————

create table if not exists public.event_invite_sends (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null references public.profiles(id) on delete cascade,
  friend uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('trip', 'tourney', 'league')),
  event_id uuid not null,
  created_at timestamptz not null default now()
);
create index if not exists event_invite_sends_pair_idx on public.event_invite_sends (sender, friend, created_at desc);
alter table public.event_invite_sends enable row level security;
revoke all on public.event_invite_sends from public, anon, authenticated;

-- When p_sender may next invite p_friend: null = now; otherwise 30 minutes after the 5th newest send in the window.
create or replace function public.event_invite_retry_at(p_sender uuid, p_friend uuid)
returns timestamptz language sql stable security definer set search_path = public as $$
  select s.created_at + interval '30 minutes' from event_invite_sends s
  where s.sender = p_sender and s.friend = p_friend and s.created_at > now() - interval '30 minutes'
  order by s.created_at desc offset 4 limit 1;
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
                       when event_open_invite(p_kind, p_id, p.id) then 'invited' else 'none' end,
        'retryAt', event_invite_retry_at(p_profile, p.id))
        order by lower(p.display_name), p.id), '[]'::jsonb)
      from profiles p
      where p.id in (select profile_friend_ids(p_profile)) and p.deleted_at is null and p.display_name is not null));
end $$;

-- invite_friend from direct_messages.sql, changed: sending again resends (no "Already invited"), the limit, and each
-- send is recorded. Returns { inviteId, retryAt }.
create or replace function public.invite_friend(p_profile uuid, p_kind text, p_id uuid, p_friend uuid, p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_friend profiles%rowtype; v_invite uuid; v_name text; v_email text; v_retry timestamptz;
begin
  perform event_check_kind(p_kind);
  if p_friend = p_profile then raise exception 'That''s you.' using errcode = '22023'; end if;
  if profile_blocked_either(p_profile, p_friend) then raise exception 'You can''t invite this golfer.' using errcode = '42501'; end if;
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
  v_name := coalesce(nullif(btrim(v_friend.display_name), ''), 'Golfer');

  -- One send at a time per sender + friend, so two quick taps can't both slip under the limit.
  perform pg_advisory_xact_lock(hashtextextended('event_invite:' || p_profile::text || ':' || p_friend::text, 0));
  v_retry := event_invite_retry_at(p_profile, p_friend);
  if v_retry is not null then
    raise exception 'You''ve sent % 5 invites in the last 30 minutes. Try again in % min.',
      v_name, greatest(1, ceil(extract(epoch from (v_retry - now())) / 60)::int) using errcode = '22023';
  end if;

  begin
    if p_kind = 'trip' then
      if p_token is null or length(p_token) < 32 then raise exception 'Invite secret is too short.' using errcode = '22023'; end if;
      v_email := nullif(lower(btrim(coalesce(v_friend.email, ''))), '');
      -- An unclaimed invite already meant for this friend (still waiting, declined, or an earlier email invite to their
      -- address): reopen it with a new link instead of a second row (the email is unique per trip).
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
        insert into golf_trip_members (golf_trip_id, display_name, email, role, invitation_status, invite_token_hash, invited_by, invited_profile)
        values (p_id, left(v_name, 120), case when event_is_organizer(p_profile, 'trip', p_id) then v_email end,
                'member', 'pending', golf_trip_invite_hash(p_token), p_profile, p_friend)
        returning id into v_invite;
      end if;
    elsif p_kind = 'tourney' then
      select id into v_invite from code_tournament_invites
        where tournament_id = p_id and profile_id = p_friend and accepted_at is null and declined_at is null
        order by created_at desc limit 1 for update;
      if v_invite is null then
        insert into code_tournament_invites (tournament_id, name, profile_id, invited_by)
        values (p_id, left(v_name, 80), p_friend, p_profile)
        returning id into v_invite;
      end if;
    elsif p_kind = 'league' then
      select id into v_invite from league_invites
        where league_id = p_id and profile_id = p_friend and accepted_at is null and declined_at is null
        order by created_at desc limit 1 for update;
      if v_invite is null then
        insert into league_invites (league_id, profile_id, invited_by) values (p_id, p_friend, p_profile)
        returning id into v_invite;
      end if;
    end if;
  exception when unique_violation then
    raise exception 'Someone just invited them. Try again.' using errcode = '22023';
  end;

  insert into event_invite_sends (sender, friend, kind, event_id) values (p_profile, p_friend, p_kind, p_id);
  -- Messages: every send is a new card in our chat (direct_messages.sql).
  perform dm_post_invite(p_profile, p_friend, p_kind, v_invite);
  return jsonb_build_object('inviteId', v_invite, 'retryAt', event_invite_retry_at(p_profile, p_friend));
end $$;

-- One message as the app sees it (direct_messages.sql), changed: a waiting invite card that was sent again later in
-- the same chat says "resent", so only the newest card has Accept / Decline.
create or replace function public.dm_message_json(p_me uuid, m dm_messages)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_card jsonb;
begin
  if m.invite_kind is not null then
    v_card := dm_invite_card(m.invite_kind, m.invite_id);
    if v_card ->> 'status' = 'waiting' and exists (
      select 1 from dm_messages n where n.thread_id = m.thread_id and n.invite_id = m.invite_id and n.created_at > m.created_at) then
      v_card := v_card || jsonb_build_object('status', 'resent');
    end if;
  end if;
  return jsonb_build_object('id', m.id, 'fromMe', m.sender = p_me, 'text', m.body, 'createdAt', m.created_at, 'invite', v_card);
end $$;

-- ——— Part 2: the Trip link ———————————————————————————————————————————————————————————————————————————————————

-- The old 30-minute links stop working (they're the ones with an expiry; Trip link keys have none, so a second run
-- leaves today's Trip links alone).
update public.golf_trips set join_code = null, join_code_expires_at = null where join_code_expires_at is not null;

-- Which trip a Trip link ("<TRIPID>-<key>") opens. Null when it doesn't match (wrong ID, reset key, old link).
create or replace function public.golf_trip_by_link(p_link text)
returns uuid language sql stable security definer set search_path = public as $$
  select t.id from golf_trips t
  where p_link ~ '^[A-Fa-f0-9]{8}-[A-Za-z0-9_-]{24,64}$'
    and t.trip_code = upper(left(p_link, 8)) and t.join_code = substr(p_link, 10) and t.join_code_expires_at is null;
$$;

-- Organizer only: the Trip link { tripCode, key, link }, made the first time it's asked for (p_new_key, made by the
-- server). Anyone else → refused. No such trip → null.
create or replace function public.golf_trip_link(p_profile uuid, p_trip uuid, p_new_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_trip golf_trips;
begin
  select * into v_trip from golf_trips where id = p_trip for update;
  if v_trip.id is null then return null; end if;
  if not event_is_organizer(p_profile, 'trip', p_trip) then
    raise exception 'Only the organizer can see the trip link.' using errcode = '42501';
  end if;
  if v_trip.join_code is null or v_trip.join_code_expires_at is not null then
    update golf_trips set join_code = p_new_key, join_code_expires_at = null where id = p_trip returning * into v_trip;
  end if;
  return jsonb_build_object('tripCode', v_trip.trip_code, 'key', v_trip.join_code, 'link', v_trip.trip_code || '-' || v_trip.join_code);
end $$;

-- Organizer only: a new key, so the old link stops working. The Trip ID stays the same.
create or replace function public.reset_golf_trip_link(p_profile uuid, p_trip uuid, p_new_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_trip golf_trips;
begin
  if not exists (select 1 from golf_trips where id = p_trip) then return null; end if;
  if not event_is_organizer(p_profile, 'trip', p_trip) then
    raise exception 'Only the organizer can reset the trip link.' using errcode = '42501';
  end if;
  update golf_trips set join_code = p_new_key, join_code_expires_at = null where id = p_trip returning * into v_trip;
  return jsonb_build_object('tripCode', v_trip.trip_code, 'key', v_trip.join_code, 'link', v_trip.trip_code || '-' || v_trip.join_code);
end $$;

-- What the join page shows to anyone holding the link (signed in or not). Never any email.
-- status: member (you're on it) | expired (not taking players: ended or scoring started) | open. No match → null.
create or replace function public.get_golf_trip_join_preview(p_profile uuid, p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'tripId', t.id, 'tripName', t.name, 'destination', t.destination, 'startDate', t.start_date, 'endDate', t.end_date,
    'organizerName', (select o.display_name from golf_trip_members o where o.golf_trip_id = t.id and o.role = 'organizer' limit 1),
    'status', case
      when p_profile is not null and exists (select 1 from golf_trip_members m where m.golf_trip_id = t.id and m.profile_id = p_profile) then 'member'
      when event_has_ended('trip', t.id) or event_scoring_started('trip', t.id) then 'expired'
      else 'open' end)
  from golf_trips t
  where t.id = golf_trip_by_link(p_code);
$$;

-- The signed-in golfer joins through the Trip link. { status: joined | already_member, tripId } or { status: expired | not_found }.
-- A waiting invite meant for them (a friend invite, or an email invite to their address) is claimed instead of a second row.
create or replace function public.join_golf_trip_by_code(p_profile uuid, p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_profile profiles; v_trip golf_trips; v_invite uuid; v_name text;
begin
  select * into v_profile from profiles where id = p_profile;
  if v_profile.id is null then raise exception 'No profile found.' using errcode = '42501'; end if;
  select * into v_trip from golf_trips where id = golf_trip_by_link(p_code) for update;
  if v_trip.id is null then return jsonb_build_object('status', 'not_found'); end if;
  if exists (select 1 from golf_trip_members where golf_trip_id = v_trip.id and profile_id = p_profile) then
    return jsonb_build_object('status', 'already_member', 'tripId', v_trip.id);
  end if;
  if event_has_ended('trip', v_trip.id) or event_scoring_started('trip', v_trip.id) then
    return jsonb_build_object('status', 'expired');
  end if;
  begin
    select id into v_invite from golf_trip_members
    where golf_trip_id = v_trip.id and profile_id is null and invitation_status = 'pending'
      and (invited_profile = p_profile or (v_profile.email is not null and lower(email) = lower(v_profile.email)))
    order by (invited_profile = p_profile) desc nulls last limit 1
    for update;
    if v_invite is not null then
      update golf_trip_members set profile_id = p_profile, invitation_status = 'accepted', claimed_at = now(), invite_token_hash = null
      where id = v_invite;
    else
      v_name := left(coalesce(nullif(trim(v_profile.display_name), ''), nullif(trim(v_profile.username), ''), 'Golfer'), 120);
      insert into golf_trip_members (golf_trip_id, profile_id, display_name, email, role, invitation_status, claimed_at)
      values (v_trip.id, p_profile, v_name,
        -- One email per trip: leave it off when another row (e.g. a declined invite) already has it.
        case when v_profile.email is not null and not exists (
          select 1 from golf_trip_members x where x.golf_trip_id = v_trip.id and lower(x.email) = lower(v_profile.email)) then v_profile.email end,
        'member', 'accepted', now());
    end if;
  exception when unique_violation then
    return jsonb_build_object('status', 'already_member', 'tripId', v_trip.id);
  end;
  return jsonb_build_object('status', 'joined', 'tripId', v_trip.id);
end $$;

-- Retired: the 30-minute link and the 6-character trip invite code (Tourney / League / round codes stay).
drop function if exists public.golf_trip_join_code(uuid, uuid, text);
drop function if exists public.reset_golf_trip_join_code(uuid, uuid, text);
drop function if exists public.golf_trip_invite_code(uuid, uuid);
drop function if exists public.reset_golf_trip_invite_code(uuid, uuid);
drop function if exists public.find_golf_trip_by_code(uuid, text);
drop function if exists public.join_golf_trip_by_invite_code(uuid, text);

do $$
declare f text;
begin
  foreach f in array array['event_invite_retry_at(uuid, uuid)', 'friend_invite_list(uuid, text, uuid)', 'invite_friend(uuid, text, uuid, uuid, text)',
    'dm_message_json(uuid, dm_messages)', 'golf_trip_by_link(text)', 'golf_trip_link(uuid, uuid, text)', 'reset_golf_trip_link(uuid, uuid, text)',
    'get_golf_trip_join_preview(uuid, text)', 'join_golf_trip_by_code(uuid, text)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

commit;

-- Undo: run golf_trip_join_links.sql, join_codes.sql, event_friend_invites.sql and direct_messages.sql again (puts the
-- old functions back), then:
--   drop function if exists public.reset_golf_trip_link(uuid, uuid, text), public.golf_trip_link(uuid, uuid, text),
--     public.golf_trip_by_link(text), public.event_invite_retry_at(uuid, uuid);
--   drop table if exists public.event_invite_sends;
