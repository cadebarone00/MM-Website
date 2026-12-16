-- EXACT FUNCTIONAL ROLLBACK for public_read_model_proposal.sql.
-- Run only if that migration committed and must be reversed.
-- Restores the audited prior state for the 21 changed tables: explicit anon SELECT
-- grants plus the original permissive SELECT policy (to PUBLIC). Authenticated and
-- service_role grants, PUBLIC grants (the forward migration aborts if any exist),
-- and active_account_only policies are not changed. No row data is changed.
-- broadcast_playlist_tracks was deliberately untouched and is not altered here.

begin;

do $$
declare
  targets text[] := array[
    'archived_scorecard_holes','archived_scorecard_rounds','archived_shot_videos',
    'broadcast_config','broadcast_display_year','broadcast_player_video_queue','broadcast_state',
    'live_active_season','live_courses','live_roster','live_roster_assignment_locks','live_round_state','live_tournament_settings',
    'low_individual_odds_snapshots','player_birdies_odds_snapshots','player_doubles_odds_snapshots',
    'player_profile_overrides','round_format_setups','team_winner_odds_snapshots','team_winner_pair_odds','total_birdies_odds_snapshots'
  ];
  t text;
  original_policy text;
begin
  foreach t in array targets loop
    if to_regclass(format('public.%I',t)) is null then
      raise exception 'Rollback stopped: missing public.%',t;
    end if;

    execute format('drop policy if exists %I on public.%I',t || '_platform_admin_read',t);
    original_policy := case when t='round_format_setups' then 'round_format_setups_read' else t || '_select_all' end;
    execute format('drop policy if exists %I on public.%I',original_policy,t);
    execute format('create policy %I on public.%I for select using (true)',original_policy,t);
    execute format('grant select on table public.%I to anon',t);

    if not has_table_privilege('anon',format('public.%I',t),'SELECT')
       or not has_table_privilege('authenticated',format('public.%I',t),'SELECT')
       or not has_table_privilege('service_role',format('public.%I',t),'SELECT')
       or not exists (select 1 from pg_policies where schemaname='public' and tablename=t
         and policyname=original_policy and roles=ARRAY['public']::name[]
         and cmd='SELECT' and permissive='PERMISSIVE' and qual='true')
       or not exists (select 1 from pg_policies where schemaname='public' and tablename=t
         and policyname='active_account_only' and permissive='RESTRICTIVE' and cmd='ALL'
         and 'authenticated'=any(roles)) then
      raise exception 'Rollback verification failed on public.%',t;
    end if;
  end loop;
end $$;

commit;
