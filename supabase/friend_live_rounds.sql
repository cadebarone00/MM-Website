-- supabase/friend_live_rounds.sql
-- Friends' live rounds (docs/superpowers/specs/2026-12-06-friends-live-rounds-design.md, approved 2026-12-06).
-- What it does:
--   1. friend_round_pushes_sent: remembers which "friend started a round", "eagle/ace on hole N" and "finished" pushes
--      were already sent for a player's round, so each goes out once (re-saving a score never re-sends it).
--      claim_friend_round_push(...) returns true only the first time for the same round + player + event.
--   2. Notification preferences are handled separately in supabase/notification_levels.sql.
-- Nothing else changes; live rounds themselves are read from the existing round tables (no copy of any score).
-- Access: RLS on, no policies; the server calls the function with the service-role key.
--   3. friends_live_candidates(...): who of my friends might be playing (the Playing tab), found in the database.
-- Prerequisites: profile_preferences.sql, golf_presets.sql, profile_suggestions.sql, direct_messages.sql, shared_rounds.sql,
--   golf_trip_start_round.sql, tournament_codes.sql, leagues.sql. Safe to run more than once.

create table if not exists public.friend_round_pushes_sent (
  source text not null check (source in ('play', 'trip', 'tourney', 'league')),
  source_id text not null check (length(source_id) between 1 and 200),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  event text not null check (event in ('start', 'finish') or event ~ '^moment:([1-9]|1[0-8])$'),
  sent_at timestamptz not null default now(),
  primary key (source, source_id, profile_id, event)
);
alter table public.friend_round_pushes_sent enable row level security;
revoke all on public.friend_round_pushes_sent from anon, authenticated;

create or replace function public.claim_friend_round_push(p_source text, p_source_id text, p_profile uuid, p_event text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_count integer;
begin
  insert into friend_round_pushes_sent (source, source_id, profile_id, event) values (p_source, p_source_id, p_profile, p_event)
  on conflict do nothing;
  get diagnostics v_count = row_count;
  return v_count = 1;
end;
$$;
revoke all on function public.claim_friend_round_push(text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.claim_friend_round_push(text, text, uuid, text) to service_role;

-- Notification preferences are installed separately by notification_levels.sql.

-- friends_live_candidates(viewer, since, from, to): the viewer's friends (profile_friend_ids, minus blocks either way)
-- who might be in a round right now, found inside the database so the Playing tab never sends long id lists:
-- a joined Play round or a started Trip group since `since`, or a live Tourney round / live League dated from..to.
-- The server then loads only these people's rounds (lib/platform/liveRoundsServer.ts friendsLive).
create or replace function public.friends_live_candidates(p_viewer uuid, p_since timestamptz, p_from date, p_to date)
returns setof uuid
language sql stable security definer set search_path = public as $$
  with friends as (
    select f.id from profile_friend_ids(p_viewer) as f(id)
    where not exists (select 1 from profile_blocks b where (b.blocker = p_viewer and b.blocked = f.id) or (b.blocker = f.id and b.blocked = p_viewer))
  )
  select p.profile_id from shared_round_players p join shared_rounds r on r.id = p.round_id
    where p.profile_id in (select id from friends) and p.status = 'joined' and r.started_at >= p_since
  union
  select gp.profile_id from scoring_group_players gp join scoring_groups g on g.id = gp.group_id
    where gp.profile_id in (select id from friends) and g.started_at >= p_since
  union
  select tp.profile_id from code_tournament_players tp join code_tournaments t on t.id = tp.tournament_id
    where tp.profile_id in (select id from friends) and t.status = 'live'
      and exists (select 1 from code_tournament_rounds cr where cr.tournament_id = t.id and cr.round_date between p_from and p_to)
  union
  select lp.profile_id from league_players lp join leagues l on l.id = lp.league_id
    where lp.profile_id in (select id from friends) and l.status = 'live' and l.round_date between p_from and p_to;
$$;
revoke all on function public.friends_live_candidates(uuid, timestamptz, date, date) from public, anon, authenticated;
grant execute on function public.friends_live_candidates(uuid, timestamptz, date, date) to service_role;

-- Undo: drop function public.friends_live_candidates(uuid, timestamptz, date, date);
--       drop function public.claim_friend_round_push(text, text, uuid, text); drop table public.friend_round_pushes_sent;
