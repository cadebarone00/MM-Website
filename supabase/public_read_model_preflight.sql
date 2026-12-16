-- READ ONLY. Run in Supabase SQL Editor as postgres before the proposed migration.
-- Inspects grants, policies, RLS, realtime publication membership, role counts, and row counts only.
-- It never selects table contents or changes data/schema.

with targets(table_name) as (values
  ('archived_scorecard_holes'), ('archived_scorecard_rounds'), ('archived_shot_videos'),
  ('broadcast_config'), ('broadcast_display_year'), ('broadcast_player_video_queue'), ('broadcast_playlist_tracks'), ('broadcast_state'),
  ('live_active_season'), ('live_courses'), ('live_roster'), ('live_roster_assignment_locks'), ('live_round_state'), ('live_tournament_settings'),
  ('low_individual_odds_snapshots'), ('player_birdies_odds_snapshots'), ('player_doubles_odds_snapshots'),
  ('player_profile_overrides'), ('round_format_setups'), ('team_winner_odds_snapshots'), ('team_winner_pair_odds'), ('total_birdies_odds_snapshots')
)
select t.table_name, c.relrowsecurity as rls_enabled, c.relforcerowsecurity as force_rls,
       has_table_privilege('anon',format('public.%I',t.table_name),'SELECT') as anon_effective_table_select,
       has_any_column_privilege('anon',format('public.%I',t.table_name),'SELECT') as anon_effective_column_select,
       has_table_privilege('authenticated',format('public.%I',t.table_name),'SELECT') as authenticated_effective_table_select,
       has_table_privilege('service_role',format('public.%I',t.table_name),'SELECT') as service_role_effective_table_select,
       exists (select 1 from pg_class x cross join lateral aclexplode(coalesce(x.relacl,acldefault('r',x.relowner))) a
               where x.oid=c.oid and a.grantee=0 and a.privilege_type='SELECT') as explicit_public_select_grant,
       coalesce((select jsonb_agg(jsonb_build_object('grantee',g.grantee,'privilege',g.privilege_type) order by g.grantee,g.privilege_type)
                 from information_schema.role_table_grants g
                 where g.table_schema='public' and g.table_name=t.table_name
                   and g.grantee in ('PUBLIC','anon','authenticated','service_role')), '[]'::jsonb) as relevant_grants
from targets t
left join pg_class c on c.relname=t.table_name and c.relnamespace='public'::regnamespace
order by t.table_name;

-- Existing admin authorization function; confirms its definition/config without changing it.
select p.oid::regprocedure as function_signature, p.prosecdef as security_definer,
       p.proconfig as function_config,
       has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_can_execute,
       regexp_replace(lower(p.prosrc),'\s+','','g') as normalized_function_body
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.proname='is_platform_admin'
  and oidvectortypes(p.proargtypes)='uuid';

select tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname='public' and tablename in (
  'archived_scorecard_holes','archived_scorecard_rounds','archived_shot_videos',
  'broadcast_config','broadcast_display_year','broadcast_player_video_queue','broadcast_playlist_tracks','broadcast_state',
  'live_active_season','live_courses','live_roster','live_roster_assignment_locks','live_round_state','live_tournament_settings',
  'low_individual_odds_snapshots','player_birdies_odds_snapshots','player_doubles_odds_snapshots',
  'player_profile_overrides','round_format_setups','team_winner_odds_snapshots','team_winner_pair_odds','total_birdies_odds_snapshots'
)
order by tablename, policyname;

select tablename, (tablename in ('broadcast_state','broadcast_display_year','broadcast_playlist_tracks','broadcast_player_video_queue')) as expected_realtime_dependency,
       exists(select 1 from pg_publication_tables p where p.pubname='supabase_realtime' and p.schemaname='public' and p.tablename=pt.tablename) as in_supabase_realtime
from (values ('broadcast_state'),('broadcast_display_year'),('broadcast_playlist_tracks'),('broadcast_player_video_queue')) pt(tablename)
order by tablename;

select count(*) filter (where platform_role='admin') as platform_admin_count
from public.profiles;

-- Counts only; no row values are returned. Compare with these same counts after migration.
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
