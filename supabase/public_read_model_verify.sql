-- READ-ONLY checks for the public read model (E2). Changes nothing. Safe to run any time in the Supabase SQL editor.
-- Run once BEFORE public_read_model_proposal.sql and once AFTER.

-- 1. Which tables can the public key (anon) or any signed-in browser session (authenticated) read directly?
--    AFTER the proposal, the 22 tables listed in it must NOT appear here.
select table_name, grantee, string_agg(privilege_type, ', ' order by privilege_type) as privileges
from information_schema.role_table_grants
where table_schema = 'public' and grantee in ('anon', 'authenticated')
group by table_name, grantee
order by table_name, grantee;

-- 2. Which row-level-security policies let everyone read? (using (true) = every row, to every role named)
--    AFTER the proposal, none of the 22 tables should appear.
select tablename, policyname, roles, cmd, qual
from pg_policies
where schemaname = 'public' and (qual is null or qual = 'true')
order by tablename, policyname;

-- 3. Tables in the public schema with row level security OFF (should be none).
select c.relname as table_without_rls
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
order by 1;

-- 4. Row counts of the 22 tables: run before and after; the numbers must be IDENTICAL (nothing is deleted or changed).
select 'archived_scorecard_holes' as t, count(*) from public.archived_scorecard_holes
union all select 'archived_scorecard_rounds', count(*) from public.archived_scorecard_rounds
union all select 'archived_shot_videos', count(*) from public.archived_shot_videos
union all select 'broadcast_config', count(*) from public.broadcast_config
union all select 'broadcast_display_year', count(*) from public.broadcast_display_year
union all select 'broadcast_player_video_queue', count(*) from public.broadcast_player_video_queue
union all select 'broadcast_playlist_tracks', count(*) from public.broadcast_playlist_tracks
union all select 'broadcast_state', count(*) from public.broadcast_state
union all select 'live_active_season', count(*) from public.live_active_season
union all select 'live_courses', count(*) from public.live_courses
union all select 'live_roster', count(*) from public.live_roster
union all select 'live_roster_assignment_locks', count(*) from public.live_roster_assignment_locks
union all select 'live_round_state', count(*) from public.live_round_state
union all select 'live_tournament_settings', count(*) from public.live_tournament_settings
union all select 'low_individual_odds_snapshots', count(*) from public.low_individual_odds_snapshots
union all select 'player_birdies_odds_snapshots', count(*) from public.player_birdies_odds_snapshots
union all select 'player_doubles_odds_snapshots', count(*) from public.player_doubles_odds_snapshots
union all select 'player_profile_overrides', count(*) from public.player_profile_overrides
union all select 'round_format_setups', count(*) from public.round_format_setups
union all select 'team_winner_odds_snapshots', count(*) from public.team_winner_odds_snapshots
union all select 'team_winner_pair_odds', count(*) from public.team_winner_pair_odds
union all select 'total_birdies_odds_snapshots', count(*) from public.total_birdies_odds_snapshots
order by 1;
