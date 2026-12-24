-- supabase/send_round_in_app.sql
-- Send a round in the app, the paper plane on the round sheet (docs/superpowers/specs/2026-12-24-send-round-in-app-design.md,
-- owner 2026-12-24). A round goes into Messages as a round card (a snapshot: golfer, course, score, LIVE / FINAL), and
-- round_sends counts how many DIFFERENT people a golfer's round has been sent to.
--
-- The app's server checks that the sender AND each person it goes to may see the round before calling dm_post_round
-- (lib/platform/roundSocialCore.ts send); the card holds a score, so it never reaches someone who can't watch.
--
-- Access: service role only. Prerequisites: direct_messages.sql, invites_cleanup.sql, round_follows_likes.sql.
-- Safe to run more than once. NOT run yet. Owner runs it in Supabase → SQL Editor.

begin;

alter table public.dm_messages
  add column if not exists round_player uuid references public.profiles(id) on delete cascade,
  add column if not exists round_key text check (round_key is null or char_length(round_key) between 3 and 200),
  add column if not exists round_card jsonb;

-- A message is exactly one of: text, an invite card, a round card. The old "text or invite" check from
-- direct_messages.sql has no name of its own, so Postgres called it dm_messages_check.
alter table public.dm_messages drop constraint if exists dm_messages_check;
-- In case it got another name: drop any check on dm_messages that ties body to invite_kind (never the new one).
do $$
declare c record;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.dm_messages'::regclass and contype = 'c' and conname <> 'dm_messages_one_kind'
             and pg_get_constraintdef(oid) like '%body%' and pg_get_constraintdef(oid) like '%invite_kind%'
             and pg_get_constraintdef(oid) not like '%invite_kind IN%' and pg_get_constraintdef(oid) not like '%= ANY%' loop
    execute format('alter table public.dm_messages drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.dm_messages drop constraint if exists dm_messages_one_kind;
alter table public.dm_messages add constraint dm_messages_one_kind check (num_nonnulls(body, invite_kind, round_key) = 1);

-- Who a golfer's round has been sent to. Sending it to the same person again adds a message but not a count.
create table if not exists public.round_sends (
  id uuid primary key default gen_random_uuid(),
  round_key text not null check (char_length(round_key) between 3 and 200),
  player uuid not null references public.profiles(id) on delete cascade,
  sender uuid not null references public.profiles(id) on delete cascade,
  recipient uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create unique index if not exists round_sends_one on public.round_sends (round_key, player, recipient);
alter table public.round_sends enable row level security;
revoke all on public.round_sends from anon, authenticated;

-- Post a round card in my chat with p_to: the same guards as dm_send (blocks, requests, rate limits), then the card.
create or replace function public.dm_post_round(p_me uuid, p_to uuid, p_player uuid, p_key text, p_card jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v_thread uuid; v_mine dm_members%rowtype; v_theirs dm_members%rowtype; v_friends boolean; v_at timestamptz;
begin
  if p_to = p_me then raise exception 'That''s you.' using errcode = '22023'; end if;
  if not dm_profile_ok(p_to) or not dm_profile_ok(p_me) then raise exception 'That golfer isn''t here.' using errcode = '22023'; end if;
  if profile_blocked_either(p_me, p_to) then raise exception 'You can''t message this golfer.' using errcode = '42501'; end if;
  if p_key is null or char_length(p_key) not between 3 and 200 or p_card is null then raise exception 'Bad round.' using errcode = '22023'; end if;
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
  insert into dm_messages (thread_id, sender, round_player, round_key, round_card)
    values (v_thread, p_me, p_player, p_key, p_card) returning created_at into v_at;
  update dm_threads set last_message_at = v_at where id = v_thread;
  insert into round_sends (round_key, player, sender, recipient) values (p_key, p_player, p_me, p_to)
    on conflict (round_key, player, recipient) do nothing;
end $$;

-- One message as the app sees it: the invites_cleanup.sql version, plus the round card.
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
  return jsonb_build_object('id', m.id, 'fromMe', m.sender = p_me, 'text', m.body, 'createdAt', m.created_at, 'invite', v_card,
    'round', m.round_card);
end $$;

-- My chats: the direct_messages.sql version; the last line says "Sent you a round" for a round card.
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
          'lastText', coalesce(last.body, case
            when last.round_key is not null then case when last.sender = p_me then 'You sent a round' else 'Sent you a round' end
            when last.sender = p_me then 'You sent an invite' else 'Sent you an invite' end),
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

do $$
declare f text;
begin
  foreach f in array array['dm_post_round(uuid, uuid, uuid, text, jsonb)', 'dm_message_json(uuid, dm_messages)', 'dm_list(uuid, text)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

commit;

-- Undo (development only; removes every round card and send):
--   delete from public.dm_messages where round_key is not null;
--   drop function if exists public.dm_post_round(uuid, uuid, uuid, text, jsonb);
--   drop table if exists public.round_sends;
--   alter table public.dm_messages drop constraint if exists dm_messages_one_kind;
--   alter table public.dm_messages add constraint dm_messages_check check ((body is not null) <> (invite_kind is not null));
--   alter table public.dm_messages drop column if exists round_card, drop column if exists round_key, drop column if exists round_player;
--   then run invites_cleanup.sql (dm_message_json) and direct_messages.sql's dm_list again.
