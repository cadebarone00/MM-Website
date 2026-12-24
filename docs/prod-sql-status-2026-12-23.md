# Production SQL status, 2026-12-23

This is the answer to the launch checklist step "Run the waiting SQL files in prod (list them before the build)". It is built from your read-only check (`out/sql-install-results.csv`, made by `scripts/sql-install-check.mjs`) plus the notes in the specs, the memory files and each SQL file's own header. Nothing has been run by Claude.

How the first check works, in one paragraph: for every `supabase/*.sql` file it lists the tables, columns and functions that only that file creates, then looks each one up in the database. "installed" means all of them are there, "partial" means some are, "missing" means none are. "unknown" means the file has nothing of its own to look for, because it only rewrites a function another file also makes, or only changes data, permissions, indexes, triggers or timers. The second check below is for those.

**Before you start:** make a backup first (Supabase dashboard, then Database, then Backups; or the pg_dump you used on 2026-11-02). Run each file on its own: open it, copy the whole file, paste it into Supabase, then SQL Editor, then New query, and press Run. Every file in the list says "Success" when it worked. If one shows an error, stop and send me the error text; don't run the next one.

## Run these, in this order

### Step 1. Second check first (read only)

Run `out/sql-install-check-2.sql` (see the section near the end) and send me the result. A few items in Step 6 depend on it. Steps 2 to 5 do not, so you can carry on with those.

### Step 2. Small, safe, independent files (any time, no backup needed)

Each one only adds something new. Each is safe to run twice.

1. `supabase/app_feedback.sql`: the private feedback inbox. The app's Feedback form (Play menu, then Feedback) saves into it, so right now sending feedback fails.
2. `supabase/venue_places.sql` (run it **again**): your copy is the older version. Three phase 4 pieces are missing (`place_rating_skips`, `my_place_rating_status`, `submit_place_ratings`), and the Venue "How was yesterday?" rating step uses them. The file only uses "if not exists" and "create or replace", and no later file changes these functions, so running it again is safe.
3. `supabase/venue_place_savers.sql`: shows the little faces of who hearted a place on the Venue tab. Run it after number 2.
4. `supabase/board_ad_schedule.sql`: the saved daily lineup of Play board ads. Both the app board and /admin/board-ads read it.
5. `supabase/profile_golf_bags.sql`: the "What's in the bag" box on profiles. The app saves and reads it.
6. `supabase/golf_trip_invite_link_member_visibility.sql`: trip members can see the trip's join link when "Players can invite" is on. The app calls `trip_players_can_invite`, which only this file makes.
7. `supabase/golf_course_sketches.sql`: stores the drawn course outline for the Round Wrapped card.
8. `supabase/email_welcome_series.sql`: adds the unsubscribe code and the record of sent welcome emails. On its own it sends nothing. The timer that sends the emails (`hq_schedule_cron.sql`) is a separate question below.

### Step 3. Golf Trip "Player Scoring" files (backup first, run in this exact order)

The app's Trip Settings, then Player Scoring screen (organizer only), already calls four database functions that are not in production: set up attesters, attestation on or off, assign attesters, and regroup. Right now those buttons fail. These files were built as a chain, so the order matters.

9. `supabase/golf_trip_group_initialization.sql`: adds `ensure_trip_scoring_groups` (the "set up attesters" step).
10. `supabase/golf_trip_attestation_setting.sql`: adds the per-round attestation on/off column. Every existing round becomes "on", which is how they work today.
11. `supabase/golf_trip_attestation_reader.sql`: the round reader also sends the on/off setting. The first check called it "unknown". It must run after number 10, and running it again is harmless.
12. `supabase/golf_trip_attester_assignments.sql`
13. `supabase/golf_trip_regroup.sql`
14. `supabase/golf_trip_optional_attestation_submission.sql`: replaces the card-submit function with one that respects the on/off setting. It already includes the "par 3 needs no fairway" rule and the "no more putts than strokes" rule, so `golf_trip_par3_fairway.sql` and `golf_trip_score_consistency.sql` don't need to be run on their own. **Care:** it also adds a guard on hole scores. When a round has attestation turned OFF, only the golfer can enter their own scores. Please check once that an organizer can still fix a score on such a round.
15. `supabase/golf_trip_co_organizer_powers.sql` (run it **again**): numbers 10, 12 and 13 check "organizer only". Running this again lets co-organizers use them too. It skips anything it already changed.

### Step 4. Tourney files (backup first, run in this order)

The app submits Tourney cards and attests through two "checked" functions, and its Tourney settings have an attestation switch. If the second check shows `tournament_atomic_submission.sql` as "not live", Tourney card submit is failing in production today.

16. `supabase/tournament_score_locks.sql`: locks that stop two score saves from colliding. Safe to run again.
17. `supabase/tournament_field_lock.sql`: **this changes data and behaviour.** Every Tourney round that already has a score is marked "started" right now. After that, the player list, handicaps, tee groups and the cut of a started Tourney can no longer change. Deleting an account or a whole Tourney still works. Run it when no Tourney is in the middle of adding players.
18. `supabase/tournament_attestation_setting.sql`: the per-round attestation switch, plus the final versions of the two "checked" submit and attest functions. Run it after number 17.

### Step 5. Leagues (backup first)

19. `supabase/league_score_operations.sql`: the app's League scoring sends each score as a small numbered "operation" so offline edits don't overwrite each other, and it calls two functions only this file makes. **Care:** it adds a rule that a League group's scores can't change after the group's card is submitted, and it fills in a version number for every League score that already exists (a quick one-time fill).

### Step 6. Only if the second check says "not live"

Each of these is safe to run again. Skip any the second check calls "live".

20. `supabase/notification_levels.sql`: the All / Important / Big moments / None notification setting.
21. `supabase/color_scheme_balata_default.sql`: Balata becomes the default colour. **It must run after number 20** whenever number 20 runs, because number 20 rewrites the same save function and would drop "balata" again. If 20 is "live" and 21 is "not live", just run 21.
22. `supabase/golf_trip_round_delays_before_start.sql`: a rain delay can start before the round is turned on.
23. `supabase/golf_trip_invite_users.sql`: trip invites can go to people who aren't friends yet.
24. `supabase/match_selection_captain_start.sql`: captains can start a match draft.
25. `supabase/team_draft_reset.sql`: the Draft Room Reset button.
26. `supabase/player_rounds_totals_count.sql`: front plus back total imports count for handicap.
27. `supabase/golf_trip_scoring_realtime.sql`: trip scorecards update live without a refresh.
28. `supabase/course_library_new_courses.sql` and `supabase/course_eagle_pointe.sql`: course library additions. They skip courses already there.
29. `supabase/scaling_indexes.sql`: speed-up indexes for 50,000 users. It only adds an index where one is missing. Each table pauses writes for a moment while its index is built, so run it at a quiet time.

### Step 7. Last, after the questions below are answered

30. `supabase/trip_folders.sql`: trip folders, editions, and Delete now retires a trip instead of erasing it. The code that is already pushed (commit 29e8b08f) expects it. **Care:** another session is still editing this file (it has uncommitted changes from today). It also puts a "frozen when retired" guard on every table that holds trip data, which is a big change touching many tables at once. Run it with a fresh backup, at a quiet time, and only after that session says the file is final.
31. `supabase/golf_trip_co_organizer_powers.sql` (once more, after number 30): `trip_folders.sql` rewrites "change trip details" as organizer only, which would take that power away from co-organizers. Running this again puts it back.

## Skip these (and why)

Retired or never meant to run:
- `live_hole_submissions.sql`: retired on purpose (old Maroon live scoring).
- `account_activation_enforcement.sql`: marked "PROPOSED, NOT APPLIED". The go-live checklist says never run it.
- `golf_trip_score_overrides.sql`: a switched-off groundwork for organizer overrides. No app code uses it, and it refuses to install until an inventory of old corrections is done.
- `platform_editions_rollback.sql`, `platform_foundation_rollback.sql`, `public_read_model_rollback.sql`: undo files, only for emergencies.
- `public_read_model_proposal.sql`, `public_read_model_preflight.sql`, `public_read_model_postverify.sql`: a proposal and its before/after checks, not a migration.
- `refund_unsettleable_mm_coin_bets.sql`: a one-time MM Coins cleanup. Wagers and MM Coins are retired.

"Partial" that is actually fine (don't re-run these):
- `schema.sql`: the original starting file. The few objects it lacks are retired old Maroon pieces (for example `broadcast_events`). The second check names them. Re-running the whole file would bring retired things back.
- `golf_trip_join_links.sql` and `join_codes.sql`: their missing functions were removed on purpose by `invites_cleanup.sql` (the new join codes). Re-running them would bring the old ones back.
- `platform_editions.sql`: a false alarm. The checker misread a line that builds column names on the fly. It was run on 2026-11-02.

Replaced by a later file, or already covered:
- `golf_trip_par3_fairway.sql`, `golf_trip_score_consistency.sql`: both rules are inside number 14.
- `golf_trip_scoring_fix_groups.sql`: its fix is already in `golf_trip_scoring.sql` and `golf_trip_start_round.sql`.
- `tournament_atomic_attestation.sql`, `tournament_atomic_submission.sql`: number 18 replaces both functions.
- `balata_live_directory.sql`: replaced by `balata_live_leagues.sql` (installed).
- `shared_round_one_live.sql`: replaced by `shared_round_own_scores.sql` (installed).
- `predict_notifications.sql`: `notification_levels.sql` contains it.

Already run, according to your notes (the second check double-checks these):
- `signup_gate_birthday_after.sql` (2026-11-02), `golf_course_api_provider.sql` (2026-11-22), `golf_trip_start_round.sql` (2026-11-29), `player_round_score_type.sql` (2026-12-07), and `golf_trip_setup_round_edits.sql` plus `golf_trip_co_organizer_schedule.sql` (you confirmed on 2026-12-19).
- Old Maroon Admin files from September and October: `season_calendar.sql`, `session_count_lock.sql`, `hole_shot_directions_penalty.sql`, `profile_photos.sql`, `profile_read_model.sql`. The second check reports each one. If one shows "not live", tell me before running it.

## Need your answer

1. **Trip folders:** has the other session finished `trip_folders.sql`? It has uncommitted edits from today. Wait for that session's go-ahead before Step 7.
2. **Push reminder timer:** your notes say a cron job named `push-reminders` has been running since 2026-11-29. `push_reminders_cron.sql` makes a second one named `balata-push-reminders` that hits the same page. The second check lists every cron job. If `push-reminders` is there, **don't** run `push_reminders_cron.sql`, because reminders would go out twice.
3. **Welcome emails:** are the welcome email words and the mailing address approved? Only then run `hq_schedule_cron.sql`. First swap in your CRON_SECRET from Vercel inside the SQL editor, never in the file. That starts the 5-minute timer that sends them.
4. **Apple and Google sign-in:** `signup_gate_apple_google.sql` belongs to the owner setup for Apple/Google sign-in. Run it right before the TestFlight build that has Apple/Google sign-in, not before.
5. **HQ Objectives and Tasks:** `balata_hq_phase2.sql` (the HQ departments, objectives, milestones and tasks board) is marked "local development, production review outstanding". It also can't be run twice, because it uses plain "create table". Do you want that HQ board live in production now? If yes, run it once.
6. **Stricter League and Tourney saving:** `scoring_profile_atomic.sql` (only if the second check says "not live") makes a League or Tourney card submit fail completely if copying the round to the player's profile fails. Today the card still saves, and only the profile copy is skipped with a warning. Its spec says "not deployed". My suggestion is to keep today's behaviour for launch. OK to skip?
7. **Maroon theme colours:** `maroon_theme_colors.sql` is marked "PREPARED, NOT RUN" until the backup and restore process is approved. It only recolours the old Maroon Tournament. Do you still want it, now that the Maroon Masters is a private Golf Trip? My suggestion is to skip it.
8. **Profile uniqueness rules:** if the second check shows `profile_identity.sql` as "not live", tell me before running it. It adds "one profile per slot" rules that would fail if duplicates exist, so we'd look for duplicates first.

## Second check (paste out/sql-install-check-2.sql)

File: `out/sql-install-check-2.sql`. It is read only: it only looks up the catalog (function text, triggers, indexes, constraints, cron jobs) and a few rows, and it changes nothing. If pg_cron isn't installed it won't error.

How to run it: Supabase, then SQL Editor, then New query. Paste the whole file and press Run. Download the result as CSV, save it as `out/sql-install-results-2.csv`, and tell me.

What it reports, one row per file:
- **live** means that file's version is what the database has now. Where several files rewrite the same function, it checks for a line only that file's version has, so we learn which rewrite is the live one (for example the card-submit function: par 3 rule, putts rule, or attestation setting).
- **not live** means that file never ran, or a later file replaced it.
- **missing obj** rows list, for the partial files (`schema.sql`, `venue_places.sql`, `join_codes.sql`, `golf_trip_join_links.sql`), exactly which objects are not there.
- The `push_reminders_cron.sql` row lists every cron job (name, what it calls, paused or not).
- If the `golf_trip_attestation_reader.sql` row says WARNING, run Step 3 numbers 9 to 11 straight away, because trip scoring would be failing to load.

## Already installed: 156 files

The first check found all of these files' own tables, columns and functions in production, so there is nothing to do for them. Examples are `golf_trips.sql`, `player_rounds.sql`, `invites_cleanup.sql`, `live_follows.sql`, `csuite_core.sql`, `account_bans.sql`, `app_releases.sql` and `gps_sim_rounds.sql`. The full list is the "installed" rows in `out/sql-install-results.csv`.

## FINAL list after the second check (2026-12-23)

The second check confirmed most "can't tell" files are live. What's NOT live and needed:

**Batch 1: safe, only adds new things (no backup needed)**
1. app_feedback.sql
2. venue_places.sql (re-run; adds the 3 missing rating pieces)
3. venue_place_savers.sql
4. board_ad_schedule.sql
5. profile_golf_bags.sql
6. golf_trip_invite_link_member_visibility.sql
7. golf_course_sketches.sql
8. email_welcome_series.sql (sends nothing by itself)
9. One line: `select cron.unschedule('push-reminders');` (an old duplicate timer; `balata-push-reminders` from push_reminders_cron.sql is the real one; reminders are de-duplicated, so nothing was ever sent twice)

**Batch 2: trip scoring + attesting (back up first)** — the app's attester buttons need these
10. golf_trip_group_initialization.sql
11. golf_trip_attestation_setting.sql
12. golf_trip_attestation_reader.sql
13. golf_trip_attester_assignments.sql
14. golf_trip_regroup.sql
15. golf_trip_optional_attestation_submission.sql (also covers the putts rule from golf_trip_score_consistency)
16. golf_trip_co_organizer_powers.sql (re-run so co-organizers get the new functions)

**Batch 3: Tourneys** — submitting and attesting Tourney cards needs 17 and 18 today
17. tournament_atomic_submission.sql
18. tournament_atomic_attestation.sql
19. tournament_score_locks.sql
20. tournament_field_lock.sql (marks Tourney rounds that already have scores as started, which freezes their field)
21. tournament_attestation_setting.sql

**Batch 4: Leagues**
22. league_score_operations.sql

**Later**
- trip_folders.sql: the other session's newest work (still changing), then re-run golf_trip_co_organizer_powers.sql.
- signup_gate_apple_google.sql: right before the Apple/Google sign-in TestFlight build.

**Skip:** maroon_theme_colors (old founding-tournament colour), golf_trip_score_consistency (covered by #15), every *_rollback / public_read_model_* file, live_hole_submissions, account_activation_enforcement, golf_trip_score_overrides, refund_unsettleable_mm_coin_bets. Partials join_codes / golf_trip_join_links / schema.sql are fine as they are (their missing pieces were removed on purpose).

**Owner answers (2026-12-23):** skip scoring_profile_atomic.sql (a profile-copy hiccup must never block a card submit); balata_hq_phase2.sql waits until after the App Store submission. Batch 1 handed to the owner as one paste (out/sql-batch-1.sql).

## DONE (2026-12-24): all four batches run and confirmed

The owner ran Batch 1 to Batch 4 in Supabase (after a backup on 2026-12-24 at 8:44). A fresh install check confirms every file in them is installed. trip_folders.sql (the other session) ran before Batch 2, so golf_trip_co_organizer_powers.sql ran after it, as required.

Still missing on purpose:
- live_hole_submissions, account_activation_enforcement, golf_trip_score_overrides: retired or unused, never run.
- balata_hq_phase2: after the App Store submission (owner).
- round_follows_likes and golf_trip_import_round_edits: the other session's newest work; it says when they're due.
- signup_gate_apple_google: right before the Apple/Google sign-in TestFlight build.
