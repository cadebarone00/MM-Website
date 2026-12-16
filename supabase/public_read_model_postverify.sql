-- READ ONLY post-migration verification. Run after public_read_model_proposal.sql.
-- No table contents are selected; final query returns counts only for comparison with preflight.

with restricted(table_name) as (values
  ('archived_scorecard_holes'), ('archived_scorecard_rounds'), ('archived_shot_videos'),
  ('broadcast_config'), ('broadcast_display_year'), ('broadcast_player_video_queue'), ('broadcast_state'),
  ('live_active_season'), ('live_courses'), ('live_roster'), ('live_roster_assignment_locks'), ('live_round_state'), ('live_tournament_settings'),
  ('low_individual_odds_snapshots'), ('player_birdies_odds_snapshots'), ('player_doubles_odds_snapshots'),
  ('player_profile_overrides'), ('round_format_setups'), ('team_winner_odds_snapshots'), ('team_winner_pair_odds'), ('total_birdies_odds_snapshots')
)
select table_name,
       has_table_privilege('anon',format('public.%I',table_name),'SELECT') as anon_effective_table_select,
       has_any_column_privilege('anon',format('public.%I',table_name),'SELECT') as anon_effective_column_select,
       has_table_privilege('authenticated',format('public.%I',table_name),'SELECT') as authenticated_effective_select,
       has_table_privilege('service_role',format('public.%I',table_name),'SELECT') as service_role_effective_select,
       exists (select 1 from pg_policies p where p.schemaname='public' and p.tablename=restricted.table_name
         and p.policyname=restricted.table_name || '_platform_admin_read'
         and p.roles=ARRAY['authenticated']::name[] and p.cmd='SELECT' and p.permissive='PERMISSIVE'
         and p.qual like '%is_platform_admin%') as admin_policy_present,
       exists (select 1 from pg_policies p where p.schemaname='public' and p.tablename=restricted.table_name
         and p.policyname='active_account_only' and p.permissive='RESTRICTIVE' and p.cmd='ALL'
         and 'authenticated'=any(p.roles)) as active_account_policy_preserved
from restricted order by table_name;

-- Public spectator playlist must remain directly readable with its existing permissive policy.
select has_table_privilege('anon','public.broadcast_playlist_tracks','SELECT') as anon_effective_select,
       has_table_privilege('authenticated','public.broadcast_playlist_tracks','SELECT') as authenticated_effective_select,
       has_table_privilege('service_role','public.broadcast_playlist_tracks','SELECT') as service_role_effective_select,
       exists (select 1 from pg_policies where schemaname='public' and tablename='broadcast_playlist_tracks'
         and policyname='broadcast_playlist_tracks_select_all' and roles=ARRAY['public']::name[]
         and cmd='SELECT' and permissive='PERMISSIVE' and qual='true') as original_public_policy_present;

-- Ensure no remaining anonymous SELECT policies on the 21 restricted tables.
select tablename, policyname, roles, cmd, qual
from pg_policies
where schemaname='public'
  and tablename in (
    'archived_scorecard_holes','archived_scorecard_rounds','archived_shot_videos',
    'broadcast_config','broadcast_display_year','broadcast_player_video_queue','broadcast_state',
    'live_active_season','live_courses','live_roster','live_roster_assignment_locks','live_round_state','live_tournament_settings',
    'low_individual_odds_snapshots','player_birdies_odds_snapshots','player_doubles_odds_snapshots',
    'player_profile_overrides','round_format_setups','team_winner_odds_snapshots','team_winner_pair_odds','total_birdies_odds_snapshots'
  ) and permissive='PERMISSIVE' and cmd in ('SELECT','ALL')
order by tablename,policyname;

-- Compare counts to the preflight output; all 22 counts must be unchanged.
select 'archived_scorecard_holes' as table_name,count(*) as row_count from public.archived_scorecard_holes union all
select 'archived_scorecard_rounds',count(*) from public.archived_scorecard_rounds union all
select 'archived_shot_videos',count(*) from public.archived_shot_videos union all
select 'broadcast_config',count(*) from public.broadcast_config union all
select 'broadcast_display_year',count(*) from public.broadcast_display_year union all
select 'broadcast_player_video_queue',count(*) from public.broadcast_player_video_queue union all
select 'broadcast_playlist_tracks',count(*) from public.broadcast_playlist_tracks union all
select 'broadcast_state',count(*) from public.broadcast_state union all
select 'live_active_season',count(*) from public.live_active_season union all
select 'live_courses',count(*) from public.live_courses union all
select 'live_roster',count(*) from public.live_roster union all
select 'live_roster_assignment_locks',count(*) from public.live_roster_assignment_locks union all
select 'live_round_state',count(*) from public.live_round_state union all
select 'live_tournament_settings',count(*) from public.live_tournament_settings union all
select 'low_individual_odds_snapshots',count(*) from public.low_individual_odds_snapshots union all
select 'player_birdies_odds_snapshots',count(*) from public.player_birdies_odds_snapshots union all
select 'player_doubles_odds_snapshots',count(*) from public.player_doubles_odds_snapshots union all
select 'player_profile_overrides',count(*) from public.player_profile_overrides union all
select 'round_format_setups',count(*) from public.round_format_setups union all
select 'team_winner_odds_snapshots',count(*) from public.team_winner_odds_snapshots union all
select 'team_winner_pair_odds',count(*) from public.team_winner_pair_odds union all
select 'total_birdies_odds_snapshots',count(*) from public.total_birdies_odds_snapshots
order by table_name;
