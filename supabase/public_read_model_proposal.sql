-- PROPOSED SECURITY MIGRATION. NOT RUN. Run only after reviewing public_read_model_preflight.sql.
-- One transaction: it validates the audited state, changes SELECT authorization only,
-- verifies the effective result, and commits only if every assertion passes.
--
-- 21 tables become directly readable only by authenticated platform admins. Explicit
-- authenticated and service_role SELECT grants are retained. broadcast_playlist_tracks
-- stays unchanged and public for the approved spectator playlist. Existing
-- active_account_only restrictive policies are checked and never altered. No rows,
-- functions, storage objects, realtime publication settings, or other grants change.

begin;

do $$
declare
  restricted text[] := array[
    'archived_scorecard_holes','archived_scorecard_rounds','archived_shot_videos',
    'broadcast_config','broadcast_display_year','broadcast_player_video_queue','broadcast_state',
    'live_active_season','live_courses','live_roster','live_roster_assignment_locks','live_round_state','live_tournament_settings',
    'low_individual_odds_snapshots','player_birdies_odds_snapshots','player_doubles_odds_snapshots',
    'player_profile_overrides','round_format_setups','team_winner_odds_snapshots','team_winner_pair_odds','total_birdies_odds_snapshots'
  ];
  all_tables text[] := restricted || array['broadcast_playlist_tracks'];
  t text;
  old_policy text;
  admin_check regprocedure;
  admin_def text;
  admin_config text[];
begin
  -- Reuse the repository's existing SECDEF platform-role check; never create or replace it here.
  select p.oid::regprocedure, regexp_replace(lower(p.prosrc),'\s+','','g'), p.proconfig
    into admin_check, admin_def, admin_config
  from pg_proc p
  join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname='is_platform_admin'
    and oidvectortypes(p.proargtypes)='uuid';
  if admin_check is null then raise exception 'Required public.is_platform_admin(uuid) is missing'; end if;
  if not (select prosecdef from pg_proc where oid=admin_check::oid)
     or not coalesce(admin_config @> array['search_path=public'],false)
     or admin_def <> 'selectexists(select1fromprofileswhereid=p_profileandplatform_role=''admin'');'
     or not has_function_privilege('authenticated',admin_check,'EXECUTE') then
    raise exception 'public.is_platform_admin(uuid) is not the expected secure platform-role check';
  end if;

  -- Preflight assertions across all 22, including the untouched spectator playlist.
  foreach t in array all_tables loop
    if to_regclass(format('public.%I',t)) is null then raise exception 'Missing public.%',t; end if;
    if not (select relrowsecurity from pg_class where oid=to_regclass(format('public.%I',t))) then
      raise exception 'RLS is not enabled on public.%',t;
    end if;
    if not exists (select 1 from pg_policies where schemaname='public' and tablename=t
      and policyname='active_account_only' and permissive='RESTRICTIVE' and cmd='ALL'
      and 'authenticated'=any(roles)) then
      raise exception 'Expected active_account_only restrictive policy missing on public.%',t;
    end if;
    if not has_table_privilege('authenticated',format('public.%I',t),'SELECT')
       or not has_table_privilege('service_role',format('public.%I',t),'SELECT') then
      raise exception 'Expected effective authenticated/service_role SELECT missing on public.%',t;
    end if;
  end loop;

  foreach t in array restricted loop
    if not has_table_privilege('anon',format('public.%I',t),'SELECT') then
      raise exception 'Unexpected initial anon SELECT state on public.%',t;
    end if;
    -- A PUBLIC table/column grant or a role-inheritance grant cannot be precisely
    -- reversed from the audited state. Abort rather than silently broaden rollback.
    if exists (
      select 1 from pg_class c cross join lateral aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a
      where c.oid=to_regclass(format('public.%I',t)) and a.grantee=0 and a.privilege_type='SELECT'
    ) or exists (
      select 1 from information_schema.column_privileges cp
      where cp.table_schema='public' and cp.table_name=t and cp.grantee='PUBLIC' and cp.privilege_type='SELECT'
    ) then raise exception 'PUBLIC SELECT grant exists on public.%; inspect before migration',t; end if;

    old_policy := case when t='round_format_setups' then 'round_format_setups_read' else t || '_select_all' end;
    if not exists (select 1 from pg_policies where schemaname='public' and tablename=t
      and policyname=old_policy and permissive='PERMISSIVE' and cmd='SELECT'
      and qual='true' and roles=ARRAY['public']::name[]) then
      raise exception 'Expected original permissive SELECT policy % missing/different',old_policy;
    end if;
    if exists (select 1 from pg_policies where schemaname='public' and tablename=t
      and cmd in ('SELECT','ALL') and permissive='PERMISSIVE' and policyname<>old_policy
      and policyname<>t || '_platform_admin_read') then
      raise exception 'Unexpected permissive read policy on public.%',t;
    end if;
  end loop;

  -- Do not touch broadcast_playlist_tracks. Its public policy, grant, and spectator
  -- Realtime behavior remain exactly as audited.
  foreach t in array restricted loop
    old_policy := case when t='round_format_setups' then 'round_format_setups_read' else t || '_select_all' end;
    execute format('drop policy if exists %I on public.%I',old_policy,t);
    execute format('drop policy if exists %I on public.%I',t || '_platform_admin_read',t);
    execute format('revoke select on table public.%I from anon',t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (public.is_platform_admin((select auth.uid())))',
      t || '_platform_admin_read',t
    );
  end loop;

  -- Verify effective privileges before COMMIT. Inherited/PUBLIC/column grants that
  -- still expose a restricted table cause this transaction to roll back.
  foreach t in array restricted loop
    if has_table_privilege('anon',format('public.%I',t),'SELECT')
       or has_any_column_privilege('anon',format('public.%I',t),'SELECT') then
      raise exception 'Anon still has effective SELECT on public.%',t;
    end if;
    if not has_table_privilege('authenticated',format('public.%I',t),'SELECT')
       or not has_table_privilege('service_role',format('public.%I',t),'SELECT') then
      raise exception 'Authenticated/admin or service_role SELECT was lost on public.%',t;
    end if;
    if not exists (select 1 from pg_policies where schemaname='public' and tablename=t
      and policyname=t || '_platform_admin_read' and roles=ARRAY['authenticated']::name[]
      and cmd='SELECT' and permissive='PERMISSIVE'
      and qual like '%is_platform_admin%') then
      raise exception 'Admin-only SELECT policy verification failed on public.%',t;
    end if;
    if not exists (select 1 from pg_policies where schemaname='public' and tablename=t
      and policyname='active_account_only' and permissive='RESTRICTIVE' and cmd='ALL'
      and 'authenticated'=any(roles)) then
      raise exception 'active_account_only was not preserved on public.%',t;
    end if;
  end loop;

  if not has_table_privilege('anon','public.broadcast_playlist_tracks','SELECT')
     or not has_table_privilege('authenticated','public.broadcast_playlist_tracks','SELECT')
     or not has_table_privilege('service_role','public.broadcast_playlist_tracks','SELECT')
     or not exists (select 1 from pg_policies where schemaname='public'
       and tablename='broadcast_playlist_tracks' and policyname='broadcast_playlist_tracks_select_all'
       and qual='true' and permissive='PERMISSIVE') then
    raise exception 'Public spectator playlist access changed unexpectedly';
  end if;
end $$;

commit;
