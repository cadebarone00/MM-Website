-- ============================================================================================================
-- PROPOSAL FOR OWNER REVIEW. NOT RUN. Do not run against a hosted Supabase project until the owner approves.
-- (Phase 1, E2, 2026-12-15; project_specs.md "Balata public website foundation"; docs/architecture/historical-data-public-read-model.md)
--
-- What it does: stops the 22 old Maroon Masters tables from being readable by anyone holding the public (anon) key.
--   * drops the "for select using (true)" policies on them, and
--   * removes the anon / authenticated table privileges.
-- What it does NOT do: it never deletes, updates or rewrites a row. Every row stays exactly as it is. The server
--   (service-role key, which skips these rules) keeps full access, and every place our own code reads these tables
--   already uses the service role (checked in the repo; see the doc). RLS stays ON.
--
-- Run order:  1) supabase/public_read_model_verify.sql  (read-only: shows today's state)
--             2) this file, in the Supabase SQL editor, ONE transaction (it rolls back on any error)
--             3) supabase/public_read_model_verify.sql again (the "should be 0 rows" checks)
--             4) open the live site as a signed-out visitor and as a tester; run the checks in the doc.
-- Roll back: the ROLLBACK section at the bottom re-creates exactly what this removes.
-- Safe to run more than once.
-- ============================================================================================================

begin;

do $$
declare
  t text;
  -- the 22 tables the audit found readable with the anon key and no login
  tables text[] := array[
    'archived_scorecard_holes', 'archived_scorecard_rounds', 'archived_shot_videos',
    'broadcast_config', 'broadcast_display_year', 'broadcast_player_video_queue', 'broadcast_playlist_tracks', 'broadcast_state',
    'live_active_season', 'live_courses', 'live_roster', 'live_roster_assignment_locks', 'live_round_state', 'live_tournament_settings',
    'low_individual_odds_snapshots', 'player_birdies_odds_snapshots', 'player_doubles_odds_snapshots',
    'player_profile_overrides', 'round_format_setups',
    'team_winner_odds_snapshots', 'team_winner_pair_odds', 'total_birdies_odds_snapshots'
  ];
begin
  foreach t in array tables loop
    if to_regclass(format('public.%I', t)) is null then
      raise notice 'skipping % (table not found)', t;
      continue;
    end if;
    -- the read-everything policies (named <table>_select_all, and round_format_setups_read)
    execute format('drop policy if exists %I on public.%I', t || '_select_all', t);
    if t = 'round_format_setups' then
      execute 'drop policy if exists round_format_setups_read on public.round_format_setups';
    end if;
    -- no direct table access for the public key or for signed-in browser sessions; the server (service_role) is unaffected
    execute format('revoke all on table public.%I from anon, authenticated', t);
    -- keep row level security switched on so a future grant can't expose rows by accident
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

commit;

-- ============================================================================================================
-- ROLLBACK (only if something that reads these tables with the public key turns out to exist). Run as a
-- separate script. It restores the old, open behavior exactly.
-- ============================================================================================================
-- begin;
-- do $$
-- declare t text;
--   tables text[] := array[ /* same 22 names as above */ ];
-- begin
--   foreach t in array tables loop
--     if to_regclass(format('public.%I', t)) is null then continue; end if;
--     execute format('grant select on table public.%I to anon, authenticated', t);
--     execute format('drop policy if exists %I on public.%I', t || '_select_all', t);
--     execute format('create policy %I on public.%I for select using (true)', t || '_select_all', t);
--   end loop;
-- end $$;
-- commit;
