-- Run after invites_cleanup.sql. Trip invites can target eligible users; other events remain friends-only.
begin;
create or replace function public.invite_friend(p_profile uuid, p_kind text, p_id uuid, p_friend uuid, p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_friend profiles%rowtype; v_invite uuid; v_name text; v_email text; v_retry timestamptz; v_active boolean;
begin
  perform event_check_kind(p_kind);
  if p_friend = p_profile then raise exception 'That''s you.' using errcode = '22023'; end if;
  if profile_blocked_either(p_profile, p_friend) then raise exception 'You can''t invite this golfer.' using errcode = '42501'; end if;
  if event_has_ended(p_kind, p_id) then raise exception 'This one has ended.' using errcode = '22023'; end if;
  if event_scoring_started(p_kind, p_id) then raise exception 'Scoring has started, so no new players can join.' using errcode = '22023'; end if;
  if not event_can_invite(p_profile, p_kind, p_id) then
    raise exception 'You can''t invite people to this one.' using errcode = '42501';
  end if;
  if p_kind <> 'trip' and p_friend not in (select profile_friend_ids(p_profile)) then
    raise exception 'You can only invite friends.' using errcode = '22023';
  end if;
  select * into v_friend from profiles where id = p_friend and deleted_at is null;
  if v_friend.id is null then raise exception 'This player is unavailable.' using errcode = '22023'; end if;
  if to_regprocedure('public.profile_is_active(uuid)') is not null then
    execute 'select public.profile_is_active($1)' into v_active using p_friend;
    if not coalesce(v_active, false) then raise exception 'This player is unavailable.' using errcode = '22023'; end if;
  end if;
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
revoke all on function public.invite_friend(uuid,text,uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.invite_friend(uuid,text,uuid,uuid,text) to service_role;
commit;
