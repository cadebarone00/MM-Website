-- supabase/direct_messages.sql
-- Messages (project_specs.md "Feature: Messages — one-on-one chat for everyone, with Message Requests, and invites
-- sent as messages", approved 2026-12-01). Anyone can message anyone, one-on-one. A chat lands in the other person's
-- Messages ("inbox") when they're friends (profile_friend_ids), otherwise in their Message Requests ("request"), where
-- they can Accept or Delete; they can't reply until they accept. A chat is always addressed by the OTHER person's
-- profile id: the app never sends a thread id, so nobody can ask for a chat they're not in.
--
-- Tables: dm_threads (one per pair, lower id first) · dm_members (each person's box, last read, cleared) · dm_messages.
-- Functions (server only): dm_send, dm_list, dm_thread, dm_mark_read, dm_accept, dm_delete, dm_counts.
-- Block (profile_blocks, either direction stops messages) and Report (dm_reports, read on /admin by platform admins):
-- dm_block, dm_unblock, dm_blocked_list, dm_report, dm_reports_list, dm_report_resolve.
-- A deleted account's chats are removed for everyone (trigger on profiles.deleted_at).
-- Invites: invite_friend (event_friend_invites.sql, redefined at the end of this file) also posts a card into the
-- inviter's chat with the friend; the card's status is read from the invite itself (dm_invite_card), so it updates
-- for both people when the friend accepts or declines, or the organizer cancels it.
--
-- Access: RLS on, no policies; the server calls the functions with the signed-in profile id (service-role key).
-- Prerequisites: profile_friends.sql, profile_suggestions.sql (profile_friend_ids), golf_trips.sql, golf_trip_invitations.sql,
--   tournament_codes.sql, tournament_invites.sql, leagues.sql, event_friend_invites.sql. Safe to run more than once.

begin;

create table if not exists public.dm_threads (
  id uuid primary key default gen_random_uuid(),
  profile_a uuid not null references public.profiles(id) on delete cascade,
  profile_b uuid not null references public.profiles(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  opened_as_request boolean not null default false,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  check (profile_a < profile_b),
  unique (profile_a, profile_b)
);
create index if not exists dm_threads_profile_b_idx on public.dm_threads (profile_b);
create index if not exists dm_threads_created_by_idx on public.dm_threads (created_by, created_at);

create table if not exists public.dm_members (
  thread_id uuid not null references public.dm_threads(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  state text not null check (state in ('inbox', 'request', 'deleted')),
  last_read_at timestamptz,
  cleared_at timestamptz,
  primary key (thread_id, profile_id)
);
create index if not exists dm_members_profile_idx on public.dm_members (profile_id, state);

create table if not exists public.dm_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.dm_threads(id) on delete cascade,
  sender uuid not null references public.profiles(id) on delete cascade,
  body text check (body is null or length(body) between 1 and 2000),
  invite_kind text check (invite_kind is null or invite_kind in ('trip', 'tourney', 'league')),
  invite_id uuid,
  created_at timestamptz not null default now(),
  check ((body is not null) <> (invite_kind is not null))
);
create index if not exists dm_messages_thread_idx on public.dm_messages (thread_id, created_at desc);
create index if not exists dm_messages_sender_idx on public.dm_messages (sender, created_at);

create table if not exists public.profile_blocks (
  blocker uuid not null references public.profiles(id) on delete cascade,
  blocked uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index if not exists profile_blocks_blocked_idx on public.profile_blocks (blocked);

-- A report keeps a copy of the message, so it survives the message (or the account) being deleted.
create table if not exists public.dm_reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid references public.profiles(id) on delete set null,
  message_id uuid references public.dm_messages(id) on delete set null,
  message_text text not null,
  sender uuid references public.profiles(id) on delete set null,
  reason text check (reason is null or length(reason) <= 500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles(id) on delete set null
);

create unique index if not exists dm_reports_once_key on public.dm_reports (reporter, message_id) where message_id is not null;
create index if not exists dm_reports_reporter_idx on public.dm_reports (reporter, created_at);

alter table public.profile_blocks enable row level security;
alter table public.dm_reports enable row level security;
revoke all on public.profile_blocks, public.dm_reports from public, anon, authenticated;
alter table public.dm_threads enable row level security;
alter table public.dm_members enable row level security;
alter table public.dm_messages enable row level security;
revoke all on public.dm_threads, public.dm_members, public.dm_messages from public, anon, authenticated;

-- An open account (not closed).
create or replace function public.dm_profile_ok(p uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = p and deleted_at is null);
$$;

create or replace function public.dm_friends(p_a uuid, p_b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select p_b in (select profile_friend_ids(p_a));
$$;

create or replace function public.profile_blocked_either(p_a uuid, p_b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profile_blocks where (blocker = p_a and blocked = p_b) or (blocker = p_b and blocked = p_a));
$$;

create or replace function public.dm_thread_id(p_a uuid, p_b uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select id from dm_threads where profile_a = least(p_a, p_b) and profile_b = greatest(p_a, p_b);
$$;

-- Get or create our chat. A new chat: the creator's side is in Messages; the other side is in Messages for a
-- friend, Message Requests for anyone else.
create or replace function public.dm_thread_for(p_a uuid, p_b uuid, p_creator uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_other uuid := case when p_creator = p_a then p_b else p_a end; v_friends boolean := dm_friends(p_creator, v_other);
begin
  insert into dm_threads (profile_a, profile_b, created_by, opened_as_request)
  values (least(p_a, p_b), greatest(p_a, p_b), p_creator, not v_friends)
  on conflict (profile_a, profile_b) do nothing;
  v_id := dm_thread_id(p_a, p_b);
  insert into dm_members (thread_id, profile_id, state) values (v_id, p_creator, 'inbox') on conflict do nothing;
  insert into dm_members (thread_id, profile_id, state) values (v_id, v_other, case when v_friends then 'inbox' else 'request' end) on conflict do nothing;
  return v_id;
end $$;

-- Requests from people who have since become my friends move to Messages.
create or replace function public.dm_promote(p_me uuid)
returns void language sql security definer set search_path = public as $$
  update dm_members m set state = 'inbox'
  from dm_threads t
  where m.thread_id = t.id and m.profile_id = p_me and m.state = 'request'
    and dm_friends(p_me, case when t.profile_a = p_me then t.profile_b else t.profile_a end);
$$;

create or replace function public.dm_send(p_me uuid, p_to uuid, p_body text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_body text := btrim(coalesce(p_body, '')); v_thread uuid; v_mine dm_members%rowtype; v_theirs dm_members%rowtype;
  v_friends boolean; v_id uuid; v_at timestamptz;
begin
  if p_to = p_me then raise exception 'That''s you.' using errcode = '22023'; end if;
  if not dm_profile_ok(p_to) or not dm_profile_ok(p_me) then raise exception 'That golfer isn''t here.' using errcode = '22023'; end if;
  if profile_blocked_either(p_me, p_to) then raise exception 'You can''t message this golfer.' using errcode = '42501'; end if;
  if length(v_body) not between 1 and 2000 then raise exception 'Write a message (up to 2,000 characters).' using errcode = '22023'; end if;
  v_thread := dm_thread_id(p_me, p_to);
  v_friends := dm_friends(p_me, p_to);
  if v_thread is not null then
    perform dm_promote(p_me);
    select * into v_mine from dm_members where thread_id = v_thread and profile_id = p_me;
    if v_mine.state = 'request' then raise exception 'Accept the request to reply.' using errcode = '22023'; end if;
  end if;
  if (select count(*) from dm_messages where sender = p_me and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'Slow down. Try again in a minute.' using errcode = '22023';
  end if;
  if v_thread is null and not v_friends
     and (select count(*) from dm_threads where created_by = p_me and opened_as_request and created_at > now() - interval '24 hours') >= 20 then
    raise exception 'You''ve sent a lot of requests today. Try again tomorrow.' using errcode = '22023';
  end if;

  v_thread := dm_thread_for(p_me, p_to, p_me);
  update dm_members set state = 'inbox' where thread_id = v_thread and profile_id = p_me and state = 'deleted';
  select * into v_theirs from dm_members where thread_id = v_thread and profile_id = p_to for update;
  if v_theirs.state = 'deleted' then
    update dm_members set state = case when v_friends then 'inbox' else 'request' end where thread_id = v_thread and profile_id = p_to;
  elsif v_theirs.state = 'request' and v_friends then
    update dm_members set state = 'inbox' where thread_id = v_thread and profile_id = p_to;
  end if;
  insert into dm_messages (thread_id, sender, body) values (v_thread, p_me, v_body) returning id, created_at into v_id, v_at;
  update dm_threads set last_message_at = v_at where id = v_thread;
  return jsonb_build_object('id', v_id, 'createdAt', v_at);
end $$;

-- An invite card: what it's for and where it stands now. "closed" = cancelled, removed, ended or scoring started.
create or replace function public.dm_invite_card(p_kind text, p_invite uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_card jsonb := jsonb_build_object('kind', p_kind, 'inviteId', p_invite, 'eventId', null, 'name', 'This invite', 'status', 'closed',
  'needsHandicap', false, 'scoring', null);
  v_trip record; v_tourney record; v_league record;
begin
  if p_kind = 'trip' then
    select m.profile_id, m.invitation_status, t.id, t.name into v_trip
      from golf_trip_members m join golf_trips t on t.id = m.golf_trip_id where m.id = p_invite;
    if v_trip.id is null then return v_card; end if;
    return v_card || jsonb_build_object('eventId', v_trip.id, 'name', v_trip.name, 'status', case
      when v_trip.profile_id is not null and v_trip.invitation_status = 'accepted' then 'accepted'
      when v_trip.invitation_status = 'declined' then 'declined'
      when v_trip.invitation_status = 'pending' and v_trip.profile_id is null then 'waiting' else 'closed' end);
  elsif p_kind = 'tourney' then
    select i.accepted_at, i.declined_at, i.handicap, t.id, t.name, t.scoring, t.status into v_tourney
      from code_tournament_invites i join code_tournaments t on t.id = i.tournament_id where i.id = p_invite;
    if v_tourney.id is null then return v_card; end if;
    return v_card || jsonb_build_object('eventId', v_tourney.id, 'name', v_tourney.name, 'scoring', v_tourney.scoring,
      'needsHandicap', v_tourney.scoring = 'Net' and v_tourney.handicap is null, 'status', case
      when v_tourney.accepted_at is not null then 'accepted' when v_tourney.declined_at is not null then 'declined'
      when v_tourney.status <> 'live' or event_scoring_started('tourney', v_tourney.id) then 'closed' else 'waiting' end);
  elsif p_kind = 'league' then
    select i.accepted_at, i.declined_at, l.id, l.name, l.scoring, l.status into v_league
      from league_invites i join leagues l on l.id = i.league_id where i.id = p_invite;
    if v_league.id is null then return v_card; end if;
    return v_card || jsonb_build_object('eventId', v_league.id, 'name', v_league.name, 'scoring', v_league.scoring,
      'needsHandicap', v_league.scoring = 'Net', 'status', case
      when v_league.accepted_at is not null then 'accepted' when v_league.declined_at is not null then 'declined'
      when v_league.status <> 'live' then 'closed' else 'waiting' end);
  end if;
  return v_card;
end $$;

-- One message as the app sees it (invite messages carry their card).
create or replace function public.dm_message_json(p_me uuid, m dm_messages)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', m.id, 'fromMe', m.sender = p_me, 'text', m.body, 'createdAt', m.created_at,
    'invite', case when m.invite_kind is null then null else dm_invite_card(m.invite_kind, m.invite_id) end);
$$;

create or replace function public.dm_list(p_me uuid, p_box text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if p_box not in ('inbox', 'request') then raise exception 'Pick Messages or Requests.' using errcode = '22023'; end if;
  perform dm_promote(p_me);
  return (
    select coalesce(jsonb_agg(row_json order by last_at desc), '[]'::jsonb) from (
      select last.created_at as last_at, jsonb_build_object(
          'other', jsonb_build_object('id', o.id, 'name', o.display_name, 'username', o.username, 'avatarPath', o.avatar_path),
          'box', m.state,
          'lastText', coalesce(last.body, case when last.sender = p_me then 'You sent an invite' else 'Sent you an invite' end),
          'lastAt', last.created_at,
          'lastFromMe', last.sender = p_me,
          'unread', exists (select 1 from dm_messages x where x.thread_id = t.id and x.sender <> p_me
                             and x.created_at > greatest(coalesce(m.last_read_at, '-infinity'), coalesce(m.cleared_at, '-infinity')))) as row_json
      from dm_members m
      join dm_threads t on t.id = m.thread_id
      join profiles o on o.id = case when t.profile_a = p_me then t.profile_b else t.profile_a end
      cross join lateral (select * from dm_messages x where x.thread_id = t.id and x.created_at > coalesce(m.cleared_at, '-infinity')
                          order by x.created_at desc limit 1) last
      where m.profile_id = p_me and m.state = p_box and o.deleted_at is null
        and not exists (select 1 from profile_blocks b where b.blocker = p_me and b.blocked = o.id)
    ) rows
  );
end $$;

create or replace function public.dm_thread(p_me uuid, p_other uuid, p_before timestamptz)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_thread uuid; v_mine dm_members%rowtype; v_theirs dm_members%rowtype; v_other profiles%rowtype;
  v_messages jsonb; v_count integer; v_my_last timestamptz; v_blocked text;
begin
  if p_other = p_me or not dm_profile_ok(p_other) then return null; end if;
  select * into v_other from profiles where id = p_other;
  perform dm_promote(p_me);
  v_thread := dm_thread_id(p_me, p_other);
  if v_thread is not null then
    select * into v_mine from dm_members where thread_id = v_thread and profile_id = p_me;
    select * into v_theirs from dm_members where thread_id = v_thread and profile_id = p_other;
  end if;
  select coalesce(jsonb_agg(dm_message_json(p_me, x) order by x.created_at), '[]'::jsonb), count(*) into v_messages, v_count from (
    select * from dm_messages
    where v_thread is not null and thread_id = v_thread and created_at > coalesce(v_mine.cleared_at, '-infinity')
      and (p_before is null or created_at < p_before)
    order by created_at desc limit 51
  ) x;
  if v_count > 50 then
    -- 51 read to know there are more: drop the oldest one.
    v_messages := v_messages - 0;
  end if;
  select max(created_at) into v_my_last from dm_messages where thread_id = v_thread and sender = p_me;
  v_blocked := case when exists (select 1 from profile_blocks where blocker = p_me and blocked = p_other) then 'byMe'
                    when exists (select 1 from profile_blocks where blocker = p_other and blocked = p_me) then 'byThem' else 'none' end;
  return jsonb_build_object(
    'other', jsonb_build_object('id', v_other.id, 'name', v_other.display_name, 'username', v_other.username, 'avatarPath', v_other.avatar_path),
    'myBox', case when v_mine.state = 'deleted' then 'inbox' else v_mine.state end,
    'canReply', coalesce(v_mine.state, 'inbox') <> 'request' and v_blocked = 'none',
    'seen', v_mine.state = 'inbox' and v_theirs.state = 'inbox' and v_my_last is not null and coalesce(v_theirs.last_read_at >= v_my_last, false),
    'blocked', v_blocked,
    'messages', v_messages,
    'hasMore', v_count > 50);
end $$;

-- I've seen the chat up to p_upto (the newest message the app showed; null = now). Never moves backwards, so a
-- message that arrived after the screen loaded stays unread (and isn't "Seen").
drop function if exists public.dm_mark_read(uuid, uuid);
create or replace function public.dm_mark_read(p_me uuid, p_other uuid, p_upto timestamptz default null)
returns void language sql security definer set search_path = public as $$
  update dm_members set last_read_at = greatest(coalesce(last_read_at, '-infinity'), least(coalesce(p_upto, now()), now()))
  where thread_id = dm_thread_id(p_me, p_other) and profile_id = p_me;
$$;

create or replace function public.dm_accept(p_me uuid, p_other uuid)
returns void language sql security definer set search_path = public as $$
  update dm_members set state = 'inbox' where thread_id = dm_thread_id(p_me, p_other) and profile_id = p_me and state = 'request';
$$;

-- Hides the chat for me only; their next message brings it back with only the newer messages.
create or replace function public.dm_delete(p_me uuid, p_other uuid)
returns void language sql security definer set search_path = public as $$
  update dm_members set state = 'deleted', cleared_at = now() where thread_id = dm_thread_id(p_me, p_other) and profile_id = p_me;
$$;

-- { unread: Messages chats with something new from them, requests: waiting requests }.
create or replace function public.dm_counts(p_me uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform dm_promote(p_me);
  return jsonb_build_object(
    'unread', (select count(*) from dm_members m join dm_threads t on t.id = m.thread_id
               join profiles o on o.id = case when t.profile_a = p_me then t.profile_b else t.profile_a end and o.deleted_at is null
               where m.profile_id = p_me and m.state = 'inbox'
                 and not exists (select 1 from profile_blocks b where b.blocker = p_me and b.blocked = o.id)
                 and exists (select 1 from dm_messages x where x.thread_id = t.id and x.sender <> p_me
                             and x.created_at > greatest(coalesce(m.last_read_at, '-infinity'), coalesce(m.cleared_at, '-infinity')))),
    'requests', (select count(*) from dm_members m join dm_threads t on t.id = m.thread_id
                 join profiles o on o.id = case when t.profile_a = p_me then t.profile_b else t.profile_a end and o.deleted_at is null
                 where m.profile_id = p_me and m.state = 'request'
                   and not exists (select 1 from profile_blocks b where b.blocker = p_me and b.blocked = o.id)
                   and exists (select 1 from dm_messages x where x.thread_id = t.id and x.created_at > coalesce(m.cleared_at, '-infinity'))));
end $$;

create or replace function public.dm_block(p_me uuid, p_other uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_me = p_other then raise exception 'That''s you.' using errcode = '22023'; end if;
  if not dm_profile_ok(p_other) then raise exception 'That golfer isn''t here.' using errcode = '22023'; end if;
  insert into profile_blocks (blocker, blocked) values (p_me, p_other) on conflict do nothing;
end $$;

create or replace function public.dm_unblock(p_me uuid, p_other uuid)
returns void language sql security definer set search_path = public as $$
  delete from profile_blocks where blocker = p_me and blocked = p_other;
$$;

-- Settings → Blocked golfers.
create or replace function public.dm_blocked_list(p_me uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.display_name, 'username', p.username, 'avatarPath', p.avatar_path)
    order by lower(p.display_name)), '[]'::jsonb)
  from profile_blocks b join profiles p on p.id = b.blocked
  where b.blocker = p_me and p.deleted_at is null;
$$;

-- Report a message someone sent me (in one of my chats). Keeps a copy of the text.
create or replace function public.dm_report(p_me uuid, p_message uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare v_msg dm_messages%rowtype; v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  select m.* into v_msg from dm_messages m join dm_threads t on t.id = m.thread_id
    where m.id = p_message and p_me in (t.profile_a, t.profile_b) and m.sender <> p_me;
  if v_msg.id is null then raise exception 'You can''t report this message.' using errcode = '42501'; end if;
  if exists (select 1 from dm_reports where reporter = p_me and message_id = p_message) then return; end if;
  if (select count(*) from dm_reports where reporter = p_me and created_at > now() - interval '24 hours') >= 20 then
    raise exception 'You''ve sent a lot of reports today. Try again tomorrow.' using errcode = '22023';
  end if;
  insert into dm_reports (reporter, message_id, message_text, sender, reason)
  values (p_me, v_msg.id, coalesce(v_msg.body, 'An invite'), v_msg.sender, left(v_reason, 500));
end $$;

create or replace function public.dm_check_admin(p_admin uuid)
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = p_admin and platform_role = 'admin') then
    raise exception 'Only admins can see reports.' using errcode = '42501';
  end if;
end $$;

-- /admin → Message reports: waiting ones first, newest first.
create or replace function public.dm_reports_list(p_admin uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform dm_check_admin(p_admin);
  return (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'text', r.message_text, 'reason', r.reason, 'createdAt', r.created_at,
      'resolvedAt', r.resolved_at, 'senderName', coalesce(s.display_name, 'Deleted account'), 'senderUsername', s.username,
      'reporterName', coalesce(p.display_name, 'Deleted account'))
      order by (r.resolved_at is null) desc, r.created_at desc), '[]'::jsonb)
    from (select * from dm_reports order by (resolved_at is null) desc, created_at desc limit 200) r
    left join profiles s on s.id = r.sender left join profiles p on p.id = r.reporter);
end $$;

create or replace function public.dm_report_resolve(p_admin uuid, p_report uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform dm_check_admin(p_admin);
  update dm_reports set resolved_at = coalesce(resolved_at, now()), resolved_by = coalesce(resolved_by, p_admin) where id = p_report;
end $$;

-- Posts an invite card from the inviter into our chat (both sides see it in Messages: invites only go to friends).
create or replace function public.dm_post_invite(p_inviter uuid, p_friend uuid, p_kind text, p_invite uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_thread uuid; v_at timestamptz;
begin
  if p_invite is null then return; end if;
  v_thread := dm_thread_for(p_inviter, p_friend, p_inviter);
  update dm_members set state = 'inbox' where thread_id = v_thread and profile_id = p_inviter and state = 'deleted';
  update dm_members set state = case when dm_friends(p_inviter, p_friend) then 'inbox' else 'request' end
    where thread_id = v_thread and profile_id = p_friend and state = 'deleted';
  insert into dm_messages (thread_id, sender, invite_kind, invite_id) values (v_thread, p_inviter, p_kind, p_invite) returning created_at into v_at;
  update dm_threads set last_message_at = v_at where id = v_thread;
end $$;

-- invite_friend from event_friend_invites.sql, unchanged except: a block either way refuses it, and the invite is also
-- posted as a card in our chat. Keep the two in step if either changes.
create or replace function public.invite_friend(p_profile uuid, p_kind text, p_id uuid, p_friend uuid, p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_friend profiles%rowtype; v_invite uuid; v_name text; v_email text;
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
  -- Messages: the invite is also a card in our chat (direct_messages.sql).
  perform dm_post_invite(p_profile, p_friend, p_kind, v_invite);
  return jsonb_build_object('inviteId', v_invite);
end $$;

-- A deleted account (account_deletion.sql sets profiles.deleted_at): its chats go for everyone.
create or replace function public.dm_drop_deleted_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.deleted_at is not null and old.deleted_at is null then
    delete from dm_threads where profile_a = new.id or profile_b = new.id;
  end if;
  return new;
end $$;
drop trigger if exists dm_drop_deleted_profile on public.profiles;
create trigger dm_drop_deleted_profile after update of deleted_at on public.profiles
  for each row execute function public.dm_drop_deleted_profile();

-- Friend invites sent before Messages existed (event_friend_invites.sql ran first) get their card now, so they
-- show in the chat. Only open invites with no card yet: running this file again adds nothing.
do $$
declare r record;
begin
  for r in select m.id, m.invited_by, m.invited_profile from golf_trip_members m
           where m.invited_profile is not null and m.invited_by is not null and m.profile_id is null and m.invitation_status = 'pending'
             and not exists (select 1 from dm_messages x where x.invite_kind = 'trip' and x.invite_id = m.id) loop
    perform dm_post_invite(r.invited_by, r.invited_profile, 'trip', r.id);
  end loop;
  for r in select i.id, i.invited_by, i.profile_id from code_tournament_invites i join code_tournaments t on t.id = i.tournament_id
           where i.profile_id is not null and i.invited_by is not null and i.accepted_at is null and i.declined_at is null and t.status = 'live'
             and not exists (select 1 from dm_messages x where x.invite_kind = 'tourney' and x.invite_id = i.id) loop
    perform dm_post_invite(r.invited_by, r.profile_id, 'tourney', r.id);
  end loop;
  for r in select i.id, i.invited_by, i.profile_id from league_invites i join leagues l on l.id = i.league_id
           where i.invited_by is not null and i.accepted_at is null and i.declined_at is null and l.status = 'live'
             and not exists (select 1 from dm_messages x where x.invite_kind = 'league' and x.invite_id = i.id) loop
    perform dm_post_invite(r.invited_by, r.profile_id, 'league', r.id);
  end loop;
end $$;

do $$
declare f text;
begin
  foreach f in array array['dm_profile_ok(uuid)', 'dm_friends(uuid, uuid)', 'dm_thread_id(uuid, uuid)', 'dm_thread_for(uuid, uuid, uuid)',
    'dm_promote(uuid)', 'dm_send(uuid, uuid, text)', 'dm_message_json(uuid, dm_messages)', 'dm_list(uuid, text)',
    'dm_thread(uuid, uuid, timestamptz)', 'dm_mark_read(uuid, uuid, timestamptz)', 'dm_accept(uuid, uuid)', 'dm_delete(uuid, uuid)', 'dm_counts(uuid)',
    'dm_drop_deleted_profile()', 'profile_blocked_either(uuid, uuid)', 'dm_block(uuid, uuid)', 'dm_unblock(uuid, uuid)',
    'dm_blocked_list(uuid)', 'dm_invite_card(text, uuid)', 'dm_post_invite(uuid, uuid, text, uuid)', 'invite_friend(uuid, text, uuid, uuid, text)', 'dm_report(uuid, uuid, text)', 'dm_check_admin(uuid)', 'dm_reports_list(uuid)', 'dm_report_resolve(uuid, uuid)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

commit;

-- Undo (removes every message):
--   drop trigger if exists dm_drop_deleted_profile on public.profiles;
--   drop function if exists public.dm_drop_deleted_profile(), public.dm_counts(uuid), public.dm_delete(uuid, uuid), public.dm_accept(uuid, uuid),
--     public.dm_mark_read(uuid, uuid, timestamptz), public.dm_thread(uuid, uuid, timestamptz), public.dm_list(uuid, text),
--     public.dm_message_json(uuid, public.dm_messages), public.dm_send(uuid, uuid, text), public.dm_promote(uuid),
--     public.dm_thread_for(uuid, uuid, uuid), public.dm_thread_id(uuid, uuid), public.dm_friends(uuid, uuid), public.dm_profile_ok(uuid);
--   then run supabase/event_friend_invites.sql again (puts invite_friend back without the chat card), and:
--   drop function if exists public.dm_post_invite(uuid, uuid, text, uuid), public.dm_invite_card(text, uuid);
--   drop function if exists public.dm_report_resolve(uuid, uuid), public.dm_reports_list(uuid), public.dm_check_admin(uuid),
--     public.dm_report(uuid, uuid, text), public.dm_blocked_list(uuid), public.dm_unblock(uuid, uuid), public.dm_block(uuid, uuid),
--     public.profile_blocked_either(uuid, uuid);
--   drop table if exists public.dm_reports, public.profile_blocks, public.dm_messages, public.dm_members, public.dm_threads;
