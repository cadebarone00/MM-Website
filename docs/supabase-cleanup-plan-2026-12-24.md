# Supabase clean-up plan, 2026-12-24

This plan comes from the read-only list you pulled today (`out/db-inventory.csv`) plus a search of the code. Claude has not run anything in the database. Every SQL change is a separate draft file in `out/`, named `cleanup-draft-*.sql`, and none of them has been run.

How it was checked: each table and function name was searched in the website code (`app/`, `lib/`, `components/`), the phone app (`mobile/src`) and `scripts/`, leaving out test files. Then it was searched inside the SQL files, to see which database functions and triggers use it. A name counts as "old code only" when every place that uses it is part of the retired Maroon portal, broadcast, live scoring or Wagers code (`app/api/portal`, `app/api/broadcast`, `app/api/live`, `app/api/wagers`, `lib/wagers`, `lib/live`, `lib/broadcast` and their pages).

One thing to know about the numbers: the read and write counts add up since the database last restarted. Draft 0 section A tells you that date. A count of 0 can just mean nobody has used that feature yet.

## Summary

- **Tables: 241.** About 206 are in use. 18 are retired and safe to remove (Wagers / MM Coins and the old Maroon hole-by-hole live scoring). Together they hold about 1,100 rows and 2 MB. 17 more are from the old Maroon season website and broadcast and need your answer. Today's website still reads most of them on every page.
- **Functions: 521.** 336 are called by name from the code. 76 more are only used by other database functions, triggers or timers. The other 109 are only named in their own SQL file: mostly trigger functions and access-rule helpers, which code never calls by name. 20 belong only to the retired features, and draft 3 removes them.
- **Unused shortcuts (indexes): 63**, about 1 MB in all. Removing them saves almost nothing, and 9 of them were added on purpose for 50,000 users. **Recommendation: don't remove any separately.** The ones on retired tables go when those tables go.
- **Hot spots.** The phone app never talks to the database directly. Every call goes through `/api` with the server key, which skips the access rules. So access rules on big tables are **not** the main cause of the 67 million reads. The three hot trip tables are read in step with each other (about 67 million each). That matches the start of almost every `/api/golf-trips/<id>/...` call: load the trip (trips plus members) and then load its setup. 67 million is far more than about 30 testers asking once a minute could cause, so something is multiplying those calls. **One read-only paste (draft 0 section B) names the exact query.** We should run it before changing anything. Two other causes are certain from the code, see "Speed fixes".
- **Growth.** The Predict price history (332,000 rows, 79 MB) and the course map shape history (23,000 copies, 38 MB) are the only tables growing fast. Push reminder records already clean themselves up after 30 days.
- **Dead rows / never vacuumed:** nothing important. The biggest is the Predict price history, with 12,948 dead rows out of 332,000 (4%). The database's automatic tidy-up handles that. The "never vacuumed" notes are all on tiny tables.

## Safe to remove (retired, nothing depends on it)

Draft file: `out/cleanup-draft-3-drop-wagers-old-live-scoring.sql`. No in-use function, trigger or foreign key needs these tables. Account deletion names two of them, but it skips a table that doesn't exist (`account_deletion_exec_count` checks first), so it keeps working. The phone app and today's website pages never call them.

**One condition:** some old code still names these tables. That's `app/api/wagers/**`, `lib/wagers/**`, `lib/hooks/useMMCoinsAccount.ts` (nothing imports it), `app/api/portal/scoring/**`, `app/api/portal/admin/{matches,sessions,test-season}/**`, `app/api/live/matches/**`, `app/api/broadcast/{leaderboard,match-play}`, `lib/live/publish*`, `lib/portal/liveMatchCards.ts` and `components/portal/ScoringPanel.tsx`. Delete that code in the same release, or those old addresses will show an error instead of nothing.

| Name | Rows | Size | Belonged to | Why it's safe |
|---|---|---|---|---|
| mm_coin_bets | 0 | 64 KB | MM Coins bets | Empty. Used only by the Wagers code and the settle functions removed with it |
| wagers_accounts | 0 | 32 KB | MM Coins balances | Empty. Account deletion skips it when it's gone |
| wager_types | 0 | 32 KB | Wagers bet list | Empty. Used only by the admin Wagers page |
| wagers_market_settlements | 0 | 32 KB | MM Coins payouts | Empty. Used only by the retired settle and close-out functions |
| team_winner_pair_odds | 1,020 | 992 KB | Old Wagers odds model | Read only by `lib/wagers` |
| team_winner_odds_snapshots | 17 | 112 KB | Old Wagers odds model | Read only by `lib/wagers` |
| team_winner_pricing_lease | 1 | 40 KB | Old Wagers odds model | Used only by `claim_team_winner_pricing` (also removed) |
| player_birdies_odds_snapshots | 9 | 168 KB | Old Wagers odds model | Read only by `lib/wagers` |
| player_doubles_odds_snapshots | 8 | 160 KB | Old Wagers odds model | Read only by `lib/wagers` |
| low_individual_odds_snapshots | 24 | 144 KB | Old Wagers odds model | Read only by `lib/wagers` |
| total_birdies_odds_snapshots | 21 | 96 KB | Old Wagers odds model | Read only by `lib/wagers` |
| live_match_odds_snapshots | 0 | 32 KB | Old Maroon live match odds | Empty. Old portal only |
| live_hole_scores | 0 | 40 KB | Old Maroon live scoring | Empty. Its two triggers go with it |
| live_match_box_submissions | 0 | 16 KB | Old Maroon live scoring | Empty. Old portal only |
| live_match_official_state | 0 | 32 KB | Old Maroon live scoring | Empty. Its trip "early match" trigger only ever fired from old Maroon scoring |
| live_score_audit_events | 0 | 32 KB | Old Maroon live scoring | Empty |
| live_publication_jobs | 0 | 16 KB | Old Maroon live scoring | Empty |
| live_submission_receipts | 0 | 16 KB | Old Maroon live scoring | Empty |

Retired functions removed with them (20): `place_mm_coin_bet`, `settle_mm_coin_market`, `ensure_wagers_account`, `claim_team_winner_pricing`, the six `settle_*_if_final`, `submit_live_hole`, `submit_live_hole_reliable`, `submit_live_round`, `start_live_round_atomic`, `close_live_match_atomic`, `publish_match_revision`, `live_official_state_settle_team_winner`, `mirror_live_score_to_career_archive`, `queue_live_publication` and `queue_trip_early_match`.

Not in the database at all, so there's nothing to do: `live_hole_submissions` (never run), fantasy tables and `odds_model_*` tables (none exist).

## Keep (looks unused but needed)

- **No code names them, but database functions use them:** the course library (`golf_hole_tees`, `golf_tee_sets`, `golf_hole_features`, `golf_course_sources`, `course_map_state`, `course_map_layers`, `course_scorecard_overrides`, `course_map_feature_revisions`), trip scoring (`scorecard_submissions`, `scorecard_submission_revisions`, `trip_score_organizer_edits`, `golf_trip_press_decisions`, `golf_trip_organizer_handoffs`), Tourneys and Leagues (`code_tournament_cards`, `code_tournament_holes`, `code_tournament_attests`, `league_holes`, `league_score_operations`, `league_score_versions`), Play (`shared_round_attest_holes`) and Messages (`dm_messages`).
- **Sign-up and accounts:** `account_deletions` (checked before every logged-in database request, and must never be emptied), `account_deletion_events`, `age_passes`, `signup_allowlist`, `tester_activations`, `account_birthdates`, `pending_invitations`, `player_claim_invitations` and `birthdate_corrections`.
- **New features with 0 rows so far:** Venue (`place_saves`, `place_ratings`, `place_trip_adds`, `place_rating_skips`, `place_area_fetches`), Historical Trip Import (`historical_*`), Highlights (`highlight_config_*`), C-suite agents (`csuite_*`), `round_follows`, `round_likes`, `app_releases`, `app_feedback`, `board_ad_schedule`, `profile_golf_bags`, `golf_course_sketches`, `email_series_sends` and `golf_trip_imported_edits`.
- **Profile stats and handicap (the app reads them):** `career_stat_*`, `career_archive_*`, `archived_scorecard_*`, `archived_shot_videos`, `handicap_rounds` and `handicap_round_holes`.
- **Old tournament platform (still used):** `tournament_editions` and `edition_roster` feed the app's profile "stats editions". `edition_teams`, `edition_settings`, `tournaments`, `tournament_members`, `player_slots` and `organizations` feed the Maroon adapter and Tourneys. The platform tables with 0 rows (`edition_rounds`, `edition_courses`, `tournament_activity`, `tournament_access_requests`) are tiny and tied to the same code. Leave them until that code is retired.

## Unsure: needs your answer

1. **Is the old Maroon season website staying?** That's the schedule, leaderboard, The Maroon pages and `/portal` admin. Today's root website layout loads the old "season catalog" on every page. That reads `live_round_state`, `live_tournament_settings`, `live_roster`, `live_roster_assignment_locks`, `live_courses` and `live_match_boxes`, and it runs `sync_season_calendar` (`season_calendar`, `live_active_season`). A timer named `season-calendar-handoff` also runs that sync **every minute**. `round_format_setups` and `website_section_settings` belong to the same website. These are 10 small tables, about 800 KB. If the answer is "it's going", the website code is cleaned up first, and then these tables, the timer and the old portal routes go in a later batch.
2. **Broadcast (Watch Live TV).** `broadcast_state`, `broadcast_config`, `broadcast_display_year`, `broadcast_player_video_queue`, `broadcast_playlist_tracks` and `broadcast_countdown` (6 tables, about 330 KB) are only used by `/broadcast`, the portal broadcast admin and the countdown. Is the old broadcast retired for good? (The Maroon Masters board video uses the `board-videos` storage bucket, not these tables.)
3. **`archive_repair_backups`** (1 row, 736 KB): a saved copy from an earlier archive repair, used only by two scripts. Keep it as a safety copy, or export it to a file and remove it?
4. **Course map history rule** (see Growth rules): OK to keep only the newest 20 versions of each drawn shape, plus everything from the last 90 days?
5. **Predict "All Time" chart detail on old trips** (optional, see Growth rules): OK to thin old phone chart points to one every 10 minutes, for trips that ended over 30 days ago?

## Speed fixes

**Step 1 (read only, do this first): find the exact query.** Run `out/cleanup-draft-0-diagnostics.sql` sections A to E and send the results. Section B lists the queries run most often and the ones that used the most database time. That names what reads `golf_trips`, `golf_trip_members` and `golf_trip_setup` 67 million times, so we fix the real cause instead of guessing. Section D shows which tables have Realtime turned on. Section E lists every timer.

What the code already shows:

1. **Trip tables (67 million reads each, the likely pattern).** Nearly every trip `/api` call first runs `get_golf_trip`, which reads the trip and its members, then `loadSavedTripSetup`, which reads the setup (about 20 server files use it). Push and odds jobs do the same per trip. That's why the three tables move together. Each call is cheap, but something calls it very often. The fix depends on what section B shows. It will be one of these: (a) a screen or job loading the trip many times per request, fixed by loading it once per request; (b) a server job looping over trips and members too often, fixed by spacing it out or loading in bulk; (c) one database function doing it row by row, fixed by rewriting that function. The phone timers in `mobile/src` already follow the 60-second rule. The one faster timer is Predict's 8-second "ask again" (`TripPredict.tsx`, `SNAP_RETRY_MS`), and it only runs while the server has no odds yet.
2. **Predict price history (certain from the code, ties to the Vercel CPU limit).** Each odds refresh calls `lastRealPrices`, which downloads up to 20 pages of 1,000 price rows to Vercel just to pick the newest price of each outcome. `loadMovers` and `hasRealPriceBefore` also search the trip's whole history for "real" prices, and no index (shortcut) covers that. The change, in `out/cleanup-draft-1-speed.sql`: (a) a small shortcut that holds only the real-price rows, `golf_trip_predict_candles_real_idx`; (b) a database function, `predict_last_real_prices`, that returns one row per outcome. A one-line code change in `lib/platform/predictBookServer.ts` then makes `lastRealPrices` call it, so Vercel handles a few hundred rows instead of up to 20,000.
3. **Old Maroon season catalog on every website page (certain).** `app/layout.tsx` calls `getSeasonCatalog()` on every page except the marketing pages. That runs `sync_season_calendar`, which takes a lock and runs two updates, on every page view, plus the old season reads. This explains `season_calendar` (1.75 million reads), `live_tournament_settings` (1.06 million) and `live_active_season` (716,000). Fix (code, no SQL): stop the sync on page views, because the every-minute timer already does it. Or, if your answer to Unsure 1 is "it's going", remove the catalog from the layout.
4. **Admin check on every website page (certain).** `middleware.ts` looks up `profiles.platform_role` for every website page a signed-in person opens while the site is locked (`isPlatformAdmin`). That's most of the 912,000 `profiles` reads. Fix (code): remember the answer for a few minutes in a signed cookie, or only check paths that are actually locked.
5. **Access-rule tidy (low priority, after launch).** 12 trip access rules call `auth.uid()` once per row. Draft 1 part 3 wraps it as `(select auth.uid())`, Supabase's standard advice, so it is worked out once per query. The meaning doesn't change. It only helps the website's live updates and Realtime, not the phone app.

## Growth rules

| Table | Today | How the app reads it | Proposed rule | Draft |
|---|---|---|---|---|
| golf_trip_predict_candles | 332,192 rows, 79 MB, about 700,000 writes | Bet chart: newest 10,000 rows per bet. Biggest Movers and alerts: last 24 h (+6 h). Real-price lookups: only rows with volume above 0 | Remove only phone chart points (volume = 0) that are older than 14 days **and** outside the newest 10,000 of their bet. The app never shows those rows, so nothing visible changes. Nightly timer | `cleanup-draft-2-candle-retention.sql` |
| (same, optional) | | "All Time" chart on finished trips | Trips that ended more than 30 days ago: one phone point per outcome per 10 minutes. Needs your yes | not drafted yet |
| course_map_feature_revisions | 23,437 copies, 38 MB, read 60 times | HQ "history / restore" for one shape | Keep the newest 20 versions of each shape plus everything from the last 90 days. Weekly. Needs your yes | `cleanup-draft-4-course-map-history.sql` |
| push_reminders_sent | 332 rows | "Already sent" checks | **Already handled:** `lib/notifications/remindersServer.ts` deletes rows older than 30 days | none |
| live_activity_tokens, play_live_activity_tokens | 29 and 12 | Lock-screen updates | **Already handled:** old tokens are removed after 3 days | none |
| friend_round_pushes_sent, event_invite_sends, notification_wording_last, trip_momentum_events, dm_messages | under 200 rows each | Already-sent checks and rate limits (30 min) | Tiny today. Revisit at about 100,000 rows. A 90-day rule would be safe for the first two | none yet |

Run draft 0 sections F and G first. They count how many rows each rule would remove, without removing anything.

## Unused indexes

Recommendation: **remove none on their own.** They total about 1 MB, so there's no real space to win, and with only testers so far "never used" mostly means "not busy yet".

- **Keep: the 9 added on purpose for 50,000 users** (`supabase/scaling_indexes.sql`, the `*_scale_idx` names). These are `league_players`, `leagues`, `play_live_activity_tokens`, `play_round_lobbies`, `play_round_lobby_players`, `testimonials`, `tournament_players`, `app_announcement_views` and `trip_push_subscriptions`. They are made for traffic that hasn't arrived yet.
- **Keep: the ones on "who owns this" columns** (`*_profile_idx`, `*_player`, `*_account_idx`, `*_reporter_idx`, `*_importer_idx`, `*_sender`). They make account deletion fast when it clears a person's rows.
- **Keep: the new ones**: `golf_trips_folder_id_idx` (trip folders, today), `round_follows_*`, `round_likes_round`, `app_releases_*`, `csuite_*`, `highlight_config_*`, `location_photos_by_place`, `email_invites_sent_*`, `golf_trip_tee_changes_due`, `golf_trip_predict_against_windows_opened` and `launch_interest_email_list_pending_idx`. Their features are new or haven't been used yet.
- **These go when their table goes** (no separate step): `mm_coin_bets_market_idx`, `wager_types_active_idx`, `live_hole_scores_round_idx`, `live_match_odds_snapshots_current_idx`, `live_score_audit_events_match_created_idx`, `player_birdies_odds_snapshots_edition_idx`, `player_doubles_odds_snapshots_edition_idx` and `team_winner_pricing_lease_edition_idx`. The `broadcast_*_edition_idx`, `live_*_edition_idx`, `season_calendar_edition_idx` and `website_section_settings_edition_idx` ones go with Unsure 1 and 2 if you say yes.
- **Small open question:** `player_rounds_course_ref_idx`, `career_stat_holes_format_idx`, `career_match_participants_player_idx`, `career_stat_partnerships_player_idx`, `career_archive_team_holes_pair_idx`, `edition_roster_team_idx` and `tournaments_organization_idx` might never be needed. Each is 16 to 64 KB. Leave them, and look again after a month of real users.

## Order of work

1. **Read-only check** (any time): run draft 0 and send the CSVs. That pins the hot spot and gives the counts for the growth rules.
2. **Backup:** Supabase, then Database, then Backups. Make a fresh one (or the `pg_dump` you used on 2026-11-02) right before each batch below.
3. **Export what will be removed to CSV first.** For each table in a batch: Supabase, then Table Editor, open the table, then Export, then CSV. Save the files in a dated folder, for example `out/backups/2026-12-cleanup/`. Most of the 18 retired tables are empty, so it's quick. For the Predict history, export only the rows the rule would remove, or rely on the backup, because the full table is 79 MB.
4. **Batch A, speed (after the launch freeze, or sooner if the CPU limit hurts):** draft 1 parts 1 and 2 (the Predict shortcut and the one-row function, each run on its own), plus the small code change that uses them, plus the two code fixes for the season catalog and the admin check. Then whatever draft 0 section B points to for the trip tables.
5. **Batch B, Predict history rule:** draft 2. Run the function by hand until it returns 0, then turn on the nightly timer.
6. **Batch C, retired tables (after the App Store submission, Jan 2027):** delete the old Wagers and live-scoring code listed above, deploy, then run draft 3.
7. **Batch D, only after your answers:** draft 4 (course map history), then Unsure 1 and 2 (old season website and broadcast: code first, then tables and the `season-calendar-handoff` timer), and the access-rule tidy (draft 1 part 3).

Each draft says "Success" and ends with a check query. If anything shows an error, stop and send the error text before running the next one.

## Owner answers (2026-12-24)
- The old Maroon season site and broadcast are RETIRED: stop the every-page season load in the root layout and the every-minute season-calendar-handoff timer. The old tables stay until the post-launch drop batch.
- Course map history: trim to the newest 20 versions per shape plus the last 90 days (draft 4) is approved.

## Hot-spot result (2026-12-24)
About 70 million requests had been counted since the database started: 66,685,098 failed (rolled back) and 14.3 million committed. The three trip tables were each read about 66.7 million times, which matches the failures, so it was one failing action retried in a loop. Its reads match save_golf_trip_setup or a similar trip action. Re-running the check about 5 minutes later showed 0 new failures and about 3,000 normal commits, so the loop has STOPPED (an old bug, likely the Dec 16 Predict overload). No live loop; nothing to chase. The speed fixes below still apply.

## Batch 5 RUN (2026-12-24)
The owner ran out/sql-batch-5.sql: predict_latest_real_prices, season_calendar_retire, predict_candle_retention and course_map_history_retention. The last result was copies_left = 23437: every map version is under 90 days old, so none were trimmed yet and the weekly job will trim later. Remaining: part C (drop the 18 retired tables with their dead code) after the App Store submission.
