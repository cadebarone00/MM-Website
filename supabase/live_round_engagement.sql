-- Live round reactions + comments (docs/superpowers/specs/2026-12-07-live-round-reactions-comments-design.md, approved
-- 2026-12-07). People who may watch a live round react with 6 emojis (on the scorecard and each stat row) and comment;
-- the golfer gets a bundled summary push. Everything stays attached to the round.
--
--   profiles.live_engagement            the golfer's setting: everyone / friends / off (null = the default for their
--                                       profile: Public = everyone, Private = friends; Private can never be everyone)
--   live_round_reactions                one emoji per person per spot (round + player + target)
--   live_round_comments                 comments (1-280 characters); deleted ones keep a deleted_at
--   live_round_comment_reports          reports, like Messages
--   live_round_engagement_pushes        which bundled summaries already went out (at most 3 during + 1 final)
--   set_my_preference                   redefined to accept the new "liveEngagement" notification switch
--
-- Access: service role only. The server checks who may read / write (lib/platform/liveRoundEngagement.ts canEngage:
-- the live round watch rules + blocks + the golfer's setting) before every read or write.
-- Prerequisites: profiles, profile_preferences (profile_preferences.sql), friend_live_rounds.sql.
-- Safe to run more than once. RUN in prod by Cade 2026-12-07.

begin;

alter table public.profiles add column if not exists live_engagement text
  check (live_engagement is null or live_engagement in ('everyone', 'friends', 'off'));

-- round_key = "<kind>:<source>" from the live round (play:<id>, trip:<trip>:<round>, tourney:<id>:<round>, league:<id>).
create table if not exists public.live_round_reactions (
  round_key text not null check (length(round_key) between 3 and 200),
  player uuid not null references public.profiles(id) on delete cascade,
  target text not null check (target ~ '^(card|stat:[A-Za-z0-9]{1,30})$'),
  reactor uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (emoji in ('🔥', '👏', '🤩', '😭', '😰', '😬')),
  created_at timestamptz not null default now(),
  primary key (round_key, player, target, reactor)
);
create index if not exists live_round_reactions_player on public.live_round_reactions (player, created_at);

create table if not exists public.live_round_comments (
  id uuid primary key default gen_random_uuid(),
  round_key text not null check (length(round_key) between 3 and 200),
  player uuid not null references public.profiles(id) on delete cascade,
  author uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 280),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists live_round_comments_round on public.live_round_comments (round_key, player, created_at);
create index if not exists live_round_comments_player on public.live_round_comments (player, created_at);

create table if not exists public.live_round_comment_reports (
  comment_id uuid not null references public.live_round_comments(id) on delete cascade,
  reporter uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, reporter)
);

create table if not exists public.live_round_engagement_pushes (
  round_key text not null check (length(round_key) between 3 and 200),
  player uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('during', 'final')),
  sent_at timestamptz not null default now(),
  primary key (round_key, player, sent_at)
);
-- Only one final wrap-up per round.
create unique index if not exists live_round_engagement_pushes_final on public.live_round_engagement_pushes (round_key, player) where kind = 'final';

alter table public.live_round_reactions enable row level security;
alter table public.live_round_comments enable row level security;
alter table public.live_round_comment_reports enable row level security;
alter table public.live_round_engagement_pushes enable row level security;
-- No policies on purpose: browsers and the app can't read or write these directly.
revoke all on table public.live_round_reactions, public.live_round_comments, public.live_round_comment_reports, public.live_round_engagement_pushes from public, anon, authenticated;
grant select, insert, update, delete on table public.live_round_reactions, public.live_round_comments, public.live_round_comment_reports, public.live_round_engagement_pushes to service_role;

-- The "Reactions & comments" notification switch (Settings → Notifications), next to the existing ones.
create or replace function public.set_my_preference(p_profile uuid, p_change jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_row public.profile_preferences;
begin
  if not exists (select 1 from profiles where id = p_profile and deleted_at is null) then
    raise exception 'No account found.' using errcode = '42501';
  end if;
  insert into profile_preferences (profile_id) values (p_profile) on conflict (profile_id) do nothing;
  select * into v_row from profile_preferences where profile_id = p_profile for update;

  if p_change ? 'notification' then
    if coalesce(p_change->>'notification', '') not in ('friendRequests', 'tripInvites', 'scoresPosted', 'bigMoments', 'travel', 'draftStarting', 'yourPick', 'chat', 'friendRounds', 'liveEngagement')
       or coalesce(p_change->>'channel', '') not in ('push', 'email') or jsonb_typeof(p_change->'on') is distinct from 'boolean' then
      raise exception 'That notification setting isn''t one we know.' using errcode = '22023';
    end if;
    v_row.notifications := jsonb_set(
      case when v_row.notifications ? (p_change->>'notification') then v_row.notifications
           else v_row.notifications || jsonb_build_object(p_change->>'notification', '{}'::jsonb) end,
      array[p_change->>'notification', p_change->>'channel'], p_change->'on');
  elsif p_change ? 'distance' then
    if coalesce(p_change->>'distance', '') not in ('yards', 'meters') then raise exception 'Choose Yards or Meters.' using errcode = '22023'; end if;
    v_row.distance_unit := p_change->>'distance';
  elsif p_change ? 'usualTees' then
    if coalesce(p_change->>'usualTees', '') not in ('', 'Black', 'Blue', 'White', 'Gold', 'Red', 'Green') then raise exception 'Choose one of the tee colours.' using errcode = '22023'; end if;
    v_row.usual_tees := nullif(p_change->>'usualTees', '');
  elsif p_change ? 'scoreEntry' then
    if coalesce(p_change->>'scoreEntry', '') not in ('simple', 'full') then raise exception 'Choose Simple or Full.' using errcode = '22023'; end if;
    v_row.score_entry := p_change->>'scoreEntry';
  elsif p_change ? 'golf' then
    -- The server checks and fills in every field (lib/profile/preferences.ts golfPresetsFrom); here just a small object.
    if jsonb_typeof(p_change->'golf') is distinct from 'object' or length((p_change->'golf')::text) > 2000 then
      raise exception 'Those golf settings are not valid.' using errcode = '22023';
    end if;
    v_row.golf_presets := p_change->'golf';
  elsif p_change ? 'colorScheme' then
    if coalesce(p_change->>'colorScheme', '') not in ('balata', 'maroon', 'green', 'navy', 'desert', 'rivalry', 'midnight', 'stone') then raise exception 'Choose one of the colour schemes.' using errcode = '22023'; end if;
    v_row.color_scheme := p_change->>'colorScheme';
  else
    raise exception 'Nothing to save.' using errcode = '22023';
  end if;

  update profile_preferences set notifications = v_row.notifications, distance_unit = v_row.distance_unit, usual_tees = v_row.usual_tees,
    score_entry = v_row.score_entry, color_scheme = v_row.color_scheme, golf_presets = v_row.golf_presets, updated_at = now() where profile_id = p_profile;
  return jsonb_build_object('notifications', v_row.notifications, 'distance', v_row.distance_unit, 'usualTees', coalesce(v_row.usual_tees, ''), 'scoreEntry', v_row.score_entry, 'colorScheme', v_row.color_scheme, 'golf', v_row.golf_presets);
end;
$$;

revoke all on function public.set_my_preference(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.set_my_preference(uuid, jsonb) to service_role;

commit;

-- Undo (development only):
--   drop table public.live_round_engagement_pushes; drop table public.live_round_comment_reports;
--   drop table public.live_round_comments; drop table public.live_round_reactions;
--   alter table public.profiles drop column live_engagement;
--   then run supabase/friend_live_rounds.sql again (puts set_my_preference back without liveEngagement).
