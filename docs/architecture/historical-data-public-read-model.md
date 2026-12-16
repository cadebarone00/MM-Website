# Historical Maroon Masters data: direct-access review

**Side:** Server
**Date:** 2026-12-16 · **Status:** code and repository-policy review completed; SQL is prepared for manual review only. Nothing was run against hosted Supabase. A local database test was unavailable because Docker is unavailable and the installed PostgreSQL client package lacks the server bootstrap files.
**SQL files:** `supabase/public_read_model_preflight.sql` (pre-migration read-only diagnostics), `supabase/public_read_model_proposal.sql` (transactional proposed migration), `supabase/public_read_model_rollback.sql` (transactional reverse migration), and `supabase/public_read_model_postverify.sql` (read-only post-migration checks).

## Access dependency findings

The 22 tables below have permissive anonymous SELECT policies in the SQL sources and were reported readable through the public key in the Dec. 15 audit. The current hosted policies and grants must be checked using the preflight before any migration; this environment cannot reach the Supabase project.

Server modules reading these tables use the service-role client, which is not affected by RLS. The mobile client has no direct `.from()`/Realtime/Storage reads from these tables. Browser subscription hook files exist for broadcast state, display year, player video queue, and playlist refresh, but a repository-wide import search found no current app/page/component call sites for them. The proposed admin policy still supports any authenticated admin subscriptions if those hooks are reconnected. Website middleware gates application pages and does not protect direct Supabase requests.

| Tables | Existing access path | Proposed direct access |
|---|---|---|
| `archived_scorecard_holes`, `archived_scorecard_rounds`, `archived_shot_videos` | Server-side historical scorecard, handicap, archive, and broadcast features | Platform admins only |
| `broadcast_config`, `broadcast_display_year`, `broadcast_player_video_queue`, `broadcast_state` | Server endpoints plus authenticated broadcast controls/realtime | Platform admins only; authenticated admin realtime SELECT retained |
| `broadcast_playlist_tracks` | Public playlist endpoint and public Realtime refresh hook | Remains publicly readable; it is approved spectator playlist content, not private data |
| `live_active_season`, `live_courses`, `live_roster`, `live_roster_assignment_locks`, `live_round_state`, `live_tournament_settings` | Service-role server APIs for schedule, tournament, and approved code-based spectator pages | Platform admins only for direct DB calls; public spectator APIs continue server-side |
| `player_profile_overrides`, `round_format_setups` | Server-side profile/archive and setup features | Platform admins only |
| `low_individual_odds_snapshots`, `player_birdies_odds_snapshots`, `player_doubles_odds_snapshots`, `team_winner_odds_snapshots`, `team_winner_pair_odds`, `total_birdies_odds_snapshots` | Server-side odds feature | Platform admins only |

The admin-only RLS predicate reuses the existing `public.is_platform_admin(uuid)` SECURITY DEFINER function, whose repository definition checks `profiles.platform_role = 'admin'` with `search_path=public`. The migration does not create or replace that function; it verifies the installed function body, security-definer flag, search path, and authenticated execute privilege and aborts if they do not match. The migration preserves authenticated SELECT grants and realtime publication membership. Supabase Realtime authorization still needs a production smoke test as an admin after the migration.

## Migration behavior and boundaries

- It preserves every historical record. It changes only SELECT policies and the explicit `anon` SELECT grant on 21 tables.
- It leaves `broadcast_playlist_tracks` and its public policy/grant untouched.
- It leaves all write grants, service-role access, functions, realtime publication, and storage unchanged.
- It fails closed if the hosted table list, RLS, expected grants, broad policy names/shape, or other permissive SELECT policies differ from the audited state. Do not edit around a failed guard without reviewing the preflight output.
- The rollback restores the audited prior anonymous SELECT grants and broad policies for the 21 changed tables. It does not affect data or `broadcast_playlist_tracks`.

## Apply and verify (manual only)

1. Run `public_read_model_preflight.sql`; save its grants, policies, realtime flags, admin count, and row counts. Stop if any migration guard condition is not met or an unexpected policy/grant appears.
2. Review and run `public_read_model_proposal.sql` once in Supabase SQL Editor as `postgres`.
3. Run the preflight again. Confirm the 21 tables no longer grant anon SELECT, each has an admin-only SELECT policy, authenticated SELECT remains, `broadcast_playlist_tracks` remains public, and all row counts match.
4. Test a signed-out approved spectator link/API and playlist refresh; test Cade and Cam on authenticated broadcast controls/realtime. Test an ordinary account cannot query a restricted table directly.
5. If access is broken, run `public_read_model_rollback.sql`, then rerun preflight and confirm original row counts and anonymous policies are restored.

No hosted SQL has been executed. The SQL has not been tested against a local Postgres instance in this environment.
