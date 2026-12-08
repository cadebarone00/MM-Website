-- supabase/qr_invites.sql
-- QR Invites (docs/superpowers/specs/2026-12-08-qr-invites-design.md, approved 2026-12-08). In-person invites from the
-- Friends page: Join shows a QR code for a round / trip / tourney / league I can invite to; Add Friends shows my own
-- QR code, and scanning it makes us friends straight away (showing the code is the yes).
--
-- Who can invite (owner decision): the organizer always; a trip's co-organizer always; everyone else only when
-- "Players can invite friends" is on; nobody once scoring has started or the event has ended. Play rounds: anyone in
-- the round. The same rule covers friend invites (event_can_invite is re-created here with the co-organizer added).
--
-- Functions (kind is 'round' | 'trip' | 'tourney' | 'league'):
--   event_is_co_organizer(profile, kind, id)     trips only for now; Tourneys / Leagues have no co-organizer yet
--   event_can_invite(profile, kind, id)          + the trip co-organizer (friend invites and QR codes agree)
--   my_invitable_events(profile)                 every unfinished event I'm in: canInvite + the reason when I can't
--   event_invite_link(profile, kind, id, key)    what goes in that event's QR link (refused when I can't invite)
--   add_friend_by_qr(scanner, owner)             'friends' | 'self' | 'blocked' | 'missing'
--
-- Access: the server only (service-role key); profile ids always come from the signed-in session.
-- Prerequisites: golf_trips.sql, golf_trip_invitations.sql, golf_trip_codes.sql, golf_trip_co_organizers.sql,
--   shared_rounds.sql, join_codes.sql, tournament_codes.sql, leagues.sql, leave_tourney.sql, leave_league.sql,
--   event_friend_invites.sql, direct_messages.sql (profile_blocked_either), invites_cleanup.sql. Safe to run more than once.
-- Undo: drop the four new functions; re-run event_friend_invites.sql (restores event_can_invite without the co-organizer).

begin;

create or replace function public.event_is_co_organizer(p_profile uuid, p_kind text, p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select case p_kind
    when 'trip' then exists (
      select 1 from golf_trip_co_organizers c join golf_trip_members m on m.id = c.member_id
      where c.golf_trip_id = p_id and m.profile_id = p_profile and m.invitation_status = 'accepted')
    else false end;
$$;

create or replace function public.event_can_invite(p_profile uuid, p_kind text, p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select not event_has_ended(p_kind, p_id) and not event_scoring_started(p_kind, p_id) and (
    event_is_organizer(p_profile, p_kind, p_id)
    or event_is_co_organizer(p_profile, p_kind, p_id)
    or (event_players_can_invite(p_kind, p_id) and event_is_member(p_profile, p_kind, p_id)));
$$;

-- Why I can't show this event's QR (null = I can). Rounds: anyone still in a live round can.
create or replace function public.qr_invite_reason(p_profile uuid, p_kind text, p_id uuid)
returns text language sql stable security definer set search_path = public as $$
  select case
    when p_kind = 'round' then
      case when exists (select 1 from shared_rounds r join shared_round_players p on p.round_id = r.id
                        where r.id = p_id and r.status = 'live' and p.profile_id = p_profile and p.status = 'joined')
           then null else 'This round has ended' end
    when event_has_ended(p_kind, p_id) then 'This event has ended'
    when event_scoring_started(p_kind, p_id) then 'Scoring has started'
    when event_can_invite(p_profile, p_kind, p_id) then null
    else 'Only the organizer can invite' end;
$$;

create or replace function public.my_invitable_events(p_profile uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  with mine as (
    select 'round'::text as kind, r.id, coalesce(nullif(btrim(r.setup -> 'course' ->> 'name'), ''), 'Play round') as name, r.started_at as at
    from shared_rounds r join shared_round_players p on p.round_id = r.id
    where p.profile_id = p_profile and p.status = 'joined' and r.status = 'live'
    union all
    select 'trip', t.id, t.name, t.created_at from golf_trips t
    where t.status <> 'completed' and exists (select 1 from golf_trip_members m where m.golf_trip_id = t.id and m.profile_id = p_profile and m.invitation_status = 'accepted')
    union all
    select 'tourney', c.id, c.name, c.created_at from code_tournaments c
    where c.status = 'live' and code_tournament_is_member(p_profile, c.id)
    union all
    select 'league', l.id, l.name, l.created_at from leagues l
    where l.status = 'live' and league_is_member(p_profile, l.id)
  )
  select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'id', id, 'name', name,
    'canInvite', qr_invite_reason(p_profile, kind, id) is null, 'reason', qr_invite_reason(p_profile, kind, id)) order by at desc), '[]'::jsonb)
  from mine;
$$;

-- The value for the event's QR link (lib/platform/qrLinks.ts builds the URL): trip = TRIPID-key (the Trip link; the
-- key is made from p_new_key the first time, the same as golf_trip_link), round / tourney / league = its code.
create or replace function public.event_invite_link(p_profile uuid, p_kind text, p_id uuid, p_new_key text)
returns text language plpgsql security definer set search_path = public as $$
declare v_trip golf_trips; v_code text;
begin
  if p_kind not in ('round', 'trip', 'tourney', 'league') then raise exception 'Unknown kind.' using errcode = '22023'; end if;
  if qr_invite_reason(p_profile, p_kind, p_id) is not null then
    raise exception '%', coalesce(qr_invite_reason(p_profile, p_kind, p_id), 'You can''t invite to this.') using errcode = '42501';
  end if;
  if p_kind = 'trip' then
    select * into v_trip from golf_trips where id = p_id for update;
    if v_trip.join_code is null or v_trip.join_code_expires_at is not null then
      if coalesce(length(p_new_key), 0) < 8 then raise exception 'A new link key is needed.' using errcode = '22023'; end if;
      update golf_trips set join_code = p_new_key, join_code_expires_at = null where id = p_id returning * into v_trip;
    end if;
    return v_trip.trip_code || '-' || v_trip.join_code;
  elsif p_kind = 'round' then select invite_code into v_code from shared_rounds where id = p_id;
  elsif p_kind = 'tourney' then select code into v_code from code_tournaments where id = p_id;
  else select code into v_code from leagues where id = p_id;
  end if;
  if v_code is null then raise exception 'This doesn''t have a join code yet.' using errcode = '22023'; end if;
  return v_code;
end $$;

-- Scanning someone's friend QR: friends right away (no request), unless either has blocked the other.
create or replace function public.add_friend_by_qr(p_scanner uuid, p_owner uuid)
returns text language plpgsql security definer set search_path = public as $$
begin
  if p_scanner = p_owner then return 'self'; end if;
  if not exists (select 1 from profiles where id = p_owner and deleted_at is null) then return 'missing'; end if;
  if profile_blocked_either(p_scanner, p_owner) then return 'blocked'; end if;
  if exists (select 1 from profile_friend_requests where status = 'accepted'
             and ((from_profile = p_scanner and to_profile = p_owner) or (from_profile = p_owner and to_profile = p_scanner))) then
    return 'friends';
  end if;
  -- A request already sent either way becomes accepted; otherwise a new accepted row.
  update profile_friend_requests set status = 'accepted', responded_at = now()
  where (from_profile = p_owner and to_profile = p_scanner) or (from_profile = p_scanner and to_profile = p_owner);
  if not found then
    insert into profile_friend_requests (from_profile, to_profile, status, responded_at) values (p_scanner, p_owner, 'accepted', now());
  end if;
  return 'friends';
end $$;

revoke all on function public.event_is_co_organizer(uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.qr_invite_reason(uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.my_invitable_events(uuid) from public, anon, authenticated;
revoke all on function public.event_invite_link(uuid, text, uuid, text) from public, anon, authenticated;
revoke all on function public.add_friend_by_qr(uuid, uuid) from public, anon, authenticated;
grant execute on function public.event_is_co_organizer(uuid, text, uuid) to service_role;
grant execute on function public.qr_invite_reason(uuid, text, uuid) to service_role;
grant execute on function public.my_invitable_events(uuid) to service_role;
grant execute on function public.event_invite_link(uuid, text, uuid, text) to service_role;
grant execute on function public.add_friend_by_qr(uuid, uuid) to service_role;

commit;
