# Historical Maroon Masters data: what is public, what is private, and a controlled public read model (E2)

**Side:** Website + Server
**Date:** 2026-12-15 · **Status:** analysis + SQL **prepared for your review; nothing was run** against any Supabase project, and no row was read, changed or deleted.
**Files:** `supabase/public_read_model_verify.sql` (read-only checks), `supabase/public_read_model_proposal.sql` (the change, with a rollback section).

## The finding in one paragraph
22 old Maroon Masters tables have a row-level-security policy "any role may read every row" (`for select using (true)`), plus default table privileges for the public (anon) key. The anon key is in the phone app, so anyone can read them straight from Supabase, bypassing every rule of our website. **But no code of ours needs that:** every place our application reads these tables uses the server's service-role key (checked file by file below), and the only browser-side code that subscribes to them (the old TV-broadcast hooks) is imported by nothing. So the public never needed direct access; the public pages and APIs that matter read through our server, which can choose exactly which fields to show.

## Your data is kept
Nothing here deletes, updates or rewrites any row. The proposal only removes the *public's* direct read access. The verify file counts rows before and after: the numbers must be identical.

## 1. Which RLS policies and grants allow anonymous access today (from the repo's SQL; hosted state to be confirmed with the verify file)
| Table (rows seen by anon, count only) | Policy that opens it | Defined in |
|---|---|---|
| archived_scorecard_holes (2,790), archived_scorecard_rounds (159), archived_shot_videos (5) | `*_select_all` `for select using (true)` | schema.sql |
| broadcast_config (1), broadcast_display_year (1), broadcast_playlist_tracks (1), broadcast_state (2) | `*_select_all` | schema.sql |
| broadcast_player_video_queue (2) | `*_select_all` | broadcast_player_video.sql |
| live_active_season (1), live_courses (32), live_roster (10), live_round_state (8), live_tournament_settings (2), player_profile_overrides (19) | `*_select_all` | schema.sql |
| live_roster_assignment_locks (13) | `*_select_all` | live_match_publication.sql |
| round_format_setups (22) | `round_format_setups_read` + explicit `grant select … to anon, authenticated` | round_format_setups.sql |
| low_individual / player_birdies / player_doubles / team_winner / total_birdies odds snapshots (24 / 9 / 8 / 17 / 21), team_winner_pair_odds (1,020) | `*_select_all` | the V1 odds SQL files |
Because the policies have no `to` clause they apply to **every** role: the anon key *and* every signed-in browser session (including anyone who self-registers while Supabase sign-up is open, audit F1).
Also open on purpose: `ribbon_content` (`ribbon_content_public_read`, grant to anon): the Play board's public ribbon text; it showed 0 rows to anon (it is empty or filtered), so it is not in the 22, but it is on the Group B list below.

## 2. What is intentionally public vs. private (my classification; yours to change)
**Intended public (if you want it on the public site, served only through our own server routes with a fixed list of fields):**
- Tournament **dates and venue** (`live_tournament_settings`, `live_active_season`): already public on the old site.
- **Course names and tee names** (`live_courses`), without internal ids.
- **Round format names** (`round_format_setups`), e.g. "Scramble, Alternate Shot".
- Maroon Masters **champions, teams, trophies and past course photos**: these are *not* database data. They are static files in the code (`lib/data/*.ts`, `public/`), so they are not affected by this change.
**Private (never public):**
- Players' **hole-by-hole archived scores and shot videos** (`archived_scorecard_*`, `archived_shot_videos`): personal performance records of named people.
- **Live rosters, roster locks, profile overrides, round state** (`live_roster*`, `player_profile_overrides`, `live_round_state`): names, handicaps and internal tournament control.
- **TV broadcast control state** (`broadcast_*`): operations, not content.
- **Betting-style odds and pricing** (`*_odds_snapshots`, `team_winner_pair_odds`): from the retired Wagers feature (Predict replaced it); no reason to publish.

## 3. Which public pages and endpoints depend on these tables
Every old public **page** (`/schedule`, `/players`, `/history`, `/leaderboard`, `/vault`, `/teams`, `/fantasy`, `/wagers`, `/portal`, `/my-team`) is now a **redirect** (`accessPolicy.ts`: "retired V1 pages: they only redirect"); `/broadcast` requires sign-in. So no page needs these tables from a stranger's browser. The remaining **public endpoints** are all server routes (service role) and all become **tester-only** in Pre-Launch (Phase 2):
| Endpoint (public today, closed in Pre-Launch) | Reads (service role) |
|---|---|
| `/api/home-team-rosters`, `/api/confirmed-roster` | live_roster, live_roster_assignment_locks |
| `/api/live`, `/api/live/standings`, `/api/live/matches*`, `/api/live/players/*`, `/api/live-feed` | live_* via lib/live, lib/broadcast |
| `/api/broadcast*` (4 routes), `/api/broadcast/video/advance`, `/complete` (public POST) | broadcast_* |
| `/api/countdown`, `/api/upcoming-round-schedule`, `/api/season-catalog`, `/api/season-feed` | live_tournament_settings, season data |
| `/api/players/names`, `/api/players/[slug]/{archived-scores,handicap,overrides}`, `/api/player-archive-stats` | archived_scorecard_*, player_profile_overrides |
| `/api/wagers/*` (read endpoints; 4 currently return HTTP 500) | the odds tables, live_tournament_settings, live_roster |
**Code that touches the 22 tables** (static search of `app/`, `lib/`, `components/`): every `.from('<table>')` in a server file uses `createSupabaseServiceRoleClient()`. The only browser-side subscriptions (`lib/broadcast/use*.ts`, realtime on `broadcast_*`, `live_hole_scores`, `live_match_boxes`) are **not imported by any page or component** (searched). `components/portal/ScoringPanel.tsx` subscribes to `live_hole_scores` / `live_match_boxes` with the signed-in session; those two tables are **not** among the 22 and are not touched by the proposal.

## 4. The controlled public read model
**Principle: the database has no public door; the server is the only door, and it decides the fields.**
1. **Database:** `public_read_model_proposal.sql` removes the open policies and the anon/authenticated privileges on the 22 tables. RLS stays on. The service role (our server) still reads everything.
2. **Server:** when the owner wants any of the "intended public" items shown, we add one small read route per item that returns a **fixed list of fields** (for example `{ name, startDate, endDate, venue }`), not `select *`. The Balata Live spectator API (`/api/watch/<code>`) is the existing example of this pattern (stripped by `watchView.ts`).
3. **If a database-level public view is ever needed** (a CDN-cached public list), it is created as a named view `public_<thing>_v` with only the allowed columns, granted to anon on the view alone, never on the table. **No such view is needed today**, so none is proposed.
4. **Group B (30 tables, answer "200 with 0 rows" to anon; RLS hides every row today):** `career_archive_*` (3), `career_match_participants`, `career_stat_*` (5), `career_stats_workbook_sheets`, `handicap_round_holes`, `handicap_rounds`, `live_hole_scores`, `live_match_box_submissions`, `live_match_boxes`, `live_match_odds_snapshots`, `live_match_official_state`, `live_publication_jobs`, `live_score_audit_events`, `live_submission_receipts`, `mm_coin_bets`, `player_profile_edits`, `player_slots`, `profiles`, `ribbon_content`, `season_calendar`, `team_winner_pricing_lease`, `wager_types`, `wagers_accounts`, `wagers_market_settlements`. They leak nothing today (0 rows), but the anon *grant* is still there, so one careless policy later would expose them. **Proposal (Phase 3, after the RLS review):** revoke the anon grant on all of them except `ribbon_content`, after confirming no signed-out code path queries them with the anon client. I have **not** drafted that SQL yet because it needs the review first.
5. **The 146 tables the anon key already cannot read** are fine for anonymous access, but their `authenticated` policies must still be reviewed (audit F3): until Supabase sign-up is closed and the tester gate exists, "authenticated" includes strangers.

## 5. How to apply it (when you approve)
1. Supabase dashboard → SQL Editor → paste `public_read_model_verify.sql` → Run. Save the row counts (query 4).
2. Paste `public_read_model_proposal.sql` → Run (one transaction; it stops and undoes everything if anything fails).
3. Run the verify file again: queries 1 and 2 must no longer list the 22 tables; query 4's counts must be identical.
4. Signed out, open the live site and Balata Live for the current trip; sign in as a tester and open Play and a trip. Nothing should look different.
5. If anything looks wrong: run the ROLLBACK block at the bottom of the proposal file.

## Risks and what I did not verify
- I cannot read the hosted database's policies; the repo's SQL is the source and the verify file shows the truth in one run.
- I did not execute the SQL anywhere (no local Postgres here); it uses only `to_regclass`, `drop policy if exists`, `revoke`, `alter table … enable row level security`, all idempotent.
- The tables listed as "rows seen by anon" counts were measured with `limit=0` (count only); no row content was read.
