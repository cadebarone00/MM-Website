# Truths work: who does what (2026-12-30)

**Status:** APPROVED by the owner 2026-12-30 (the split). Each numbered item still needs its own short spec approved before code.

Three sessions share one checkout on `main`. Nothing is committed unless the owner asks. Stage by file name only. Only append to `project_specs.md`.

**Read first:** `docs/architecture/truths-audit-2026-12-30.md` (the findings, with file and line; ids like R1, S3, O4 below point into it).

**The owner's rule:** scores go in and produce the truths (results, stats and records, odds). A screen, push or share picture shows a truth and never does its own math. A new number is added to a truth first, then shown.

## The three lanes

### Lane 1: Scoring (the scoring tab, already running)
Entering, saving, attesting and submitting scores; start hole and Shotgun; hole status colours; the public watch page's round pick. Its spec is `docs/superpowers/specs/2026-12-30-scoring-one-system-design.md`. Its file list is in its own hand-off note. **Lanes 2 and 3 do not edit those files until it reports done**, in particular: `lib/platform/tripScoring.ts`, `tripScoringServer.ts`, `tripSubmission*.ts`, `tripRoundSave.ts`, `roundSetupForm.ts`, `personalRound.ts`, `tripPress.ts`, `savedTripSetup.ts`, `holeStatus.ts`, `playAttest.ts`, `watchServer.ts`, `watchView.ts`, `mobile/src/components/round/ScoringSheet.tsx`, `RoundSummaryPage.tsx`, `components/trips/TripPlayerCard.tsx`, `TripScoringSheet.tsx`, `TripRoundScreen.tsx`, `mobile/src/app/rounds/[id].tsx`, `rounds/new.tsx`, the scoring simulators.

### Lane 2: Round state + Results + Predict's results (the truths tab, this one)
"Who is winning, and is it finished."

1. **Round state truth.** One new module, `lib/platform/roundState/` (new files only at first): one answer each for round started, round finished, day finished, trip over, live now, and "today" in the trip's own time zone. Built on the scoring tab's rule that a card counts when it is submitted, with the organizer's End Round Early as the only other way a round ends. Then callers are repointed one at a time: `lib/notifications/tripPushes.ts`, `tripRecordsServer.ts`, `tripFinalServer.ts`, `tripFoldersServer.ts`, `roundMoments.ts`, `predictBets.ts` `roundsDone`, `predictResults.ts` `daySettled`, the UTC / Central "today" spots. `tripScoring.ts` `myRoundState` is repointed last, after Lane 1 is done.
2. **Results truth.** Every trip screen reads `lib/platform/tripResults/`. Remove the second match engine (R1 `matchCenter.ts` `matchCard` / `withHoleStandings`), the `teamPoints.ts` fallback and `dayTeamPoints` (R2, R3), flat player points (R4 `golfTab.ts`, `golfDay.ts`), pass the engine to the Live Activity and Dynamic Island (R5), Balata Live (R6, after Lane 1 releases the watch files), board re-ranking (R10 `golfLeaderboardOrder.ts`), the Play-board ticker (R11). Any number a screen needs that the engine lacks (today's points, points per player, TO WIN) is added to the engine. This matters more now that a round can start on any hole: `matchCenter` always starts at hole 1.
3. **Predict reads the Results truth.** Predict's inputs and its bet grading come from the engine (O1 to O7, O9, R7), and the phone's own chance math goes (O10 to O13).

Lane 2 files: `lib/platform/roundState/` (new), `tripResults/`, `matchCenter.ts`, `teamPoints.ts`, `golfTab.ts`, `golfDay.ts`, `golfBox.ts`, `mySnapshot.ts`, `tripHome.ts`, `bigBoard.ts`, `golfLeaderboardOrder.ts`, `boardTripMatches.ts`, `roundMoments.ts`, `tripRecordsServer.ts` (the "over" and "today" lines only), `tripFinalServer.ts`, `tripFoldersServer.ts`, `lib/notifications/tripPushes.ts`, `myLiveRoundServer.ts`, `islandPushServer.ts`, `liveActivityFromMatch.ts`, every `lib/platform/predict*.ts` except stat counting, `tripCardOdds*.ts`, `mobile/src/components/trips/TripGolf.tsx`, `TripMatchDetail.tsx`, `TripHome.tsx`, `TripMyPerformance.tsx`.

### Lane 3: Stats truth + shared inputs + money games (the third tab)
"Everything counted from a scorecard, and the inputs every engine leans on."

1. **Stats truth.** One module that answers "the stats for this set of cards", for one round, one day, one trip or all time, with `lib/golf/holeResult.ts` as the one hole classifier and the `tripRecords` card shape (`RecHole` / `RecCard`, `fixHole`) as the base. It needs readers for Play, league, tourney and old rounds (`player_rounds`), and an "include cards in progress" switch for live screens. Records become "the best value of a stat across all time". Then callers move over one at a time: `tripStats.ts`, `liveTripStats.ts`, `tapInStats.ts`, `tripInsights.ts`, `tvStatsLeaders.ts`, `matchSideStats.ts`, `teamCardStats.ts`, `importedTripPresentation.ts`, `roundRecap.ts`, `lib/profile/roundStats.ts`, `roundTrend.ts`, `boardTicker.ts`, `liveRounds.ts`, `scorecardOverview.ts`, `roundAlerts.ts`, `lib/highlights/detect/scoreMoments.ts`, Predict's stat counting (O8), then the screens doing their own stat math. Mismatches S1 to S13 are settled here.
   **Needs the owner first:** green in regulation ticked or worked out (S1); correct putts that equal the score (S2); does "birdies" include eagles (S3); do stat edits after submit change the trip's numbers (S6).
2. **One strokes answer and one pars reader.** "Player X gets a stroke on hole N of round R" and "the pars for round R" each come from one function, the one that feeds the results engine (`boardTripNetServer.ts` into `tripResults/fromTrip.ts`). Fix the hole-order strokes in `countingScoresServer.ts`, Pairs (`pairsStandings*.ts`), `tripSkins.ts`, `tripGames.ts`; one meaning for "handicap unknown"; one "no pars" behaviour in place of the six copies of the made-up par 72 and the par-4 fallbacks. This includes moving Counting Scores and Pairs onto the engine (R8, R9, R12).
3. **Money games.** One skins engine (`tripSkins.ts` onto `scoreGame`), retire `lib/platform/game-engine/` if nothing live uses it, and decide with the owner whether profile P&L follows score edits and includes trip games.

Lane 3 files: the stats module (new), `lib/platform/tripRecords/` (all of it except the two lines Lane 2 names), `lib/golf/holeResult.ts`, every file listed in items 1 to 3 above, `lib/profile/*`, `mobile/src/components/trips/TripStats.tsx`, `TripStatDetail.tsx`, `TripPlayerProfile.tsx`, `mobile/src/components/RoundRecap.tsx`.

## Where the lanes touch

- **`roundRecap.ts`** is Lane 3's. Its one call to `matchCard` (line 134) and its chance curve (line 144) are Lane 2 findings: Lane 2 hands Lane 3 the engine function to call instead; Lane 3 makes the edit.
- **`boardTripNetServer.ts` and `tripResults/fromTrip.ts`** feed the engine. Lane 3 owns the strokes and pars reading inside them; Lane 2 owns everything else in `tripResults/`. Say so in this file before either edits them.
- **Predict stat bets** (which stats code grades them) wait for Lane 3's stats truth; Lane 2 does the wiring once it exists.
- **`TripPlayerCard.tsx`** has findings from all three lanes. It stays with Lane 1 until that is done.
- **Holes won, droughts, comebacks, lead changes** (for the tabled Wrapped) are match numbers: Lane 2 adds hole-by-hole results, net included, to the results engine; Lane 3's stats read them from there.

## Ways of working (all lanes)

1. Owner approves a short spec for each numbered item before code (CLAUDE.md rule 2). Each spec starts with its `**Side:**` line.
2. Every fix starts with a test that shows the two places disagreeing today. The audit's examples were reasoned from the code, not run; if the test can't make them disagree, the finding is dropped and noted in the audit file.
3. After a caller is moved, its old math is deleted in the same change, so there is never a period with a "new truth" plus the old copy still live.
4. When a lane needs a file outside its list, it adds a line under "Claims" below first.
5. Launch is 2026-01-03/04 and the freeze was 2026-12-27. Each spec says whether it is safe before launch or waits for the first build after.

## Claims (append: date, lane, file, why)

- 2026-12-30: note for Lane 1: `lib/platform/tripRoundSave.test.ts` has an uncommitted change that is not from the truths tab (this tab has only written files under `docs/`).
- 2026-12-30: Lane 3 asks Lane 1: `mobile/src/components/round/ScoringSheet.tsx`. Owner decision today: when putts are equal to or above the score on a hole, the player is stopped with a small haptic and an error that the score and putts do not align, and nothing is corrected quietly. Lane 3 writes the pure check (`puttsFit` in `lib/platform/stats/`); Lane 1 adds the stop on the round sheet, or releases the file. Spec: `docs/superpowers/specs/2026-12-30-stats-truth-design.md`.
- 2026-12-30: Lane 3 owner decisions for the Stats truth: green in regulation = the ticked box everywhere; "Birdies" = birdie or better; stat edits after submit change the trip's numbers too.
- 2026-12-30: Lane 3, correction to the line above: the owner refined stat edits. The card as SUBMITTED on the trip is the trip's one true value (Trip Stats, Records, Balata Live, Predict). A player's later stat edit changes only their own profile. Organizer corrections to the trip card flow everywhere. Lane 2: Predict's stat bets grade from `cardsFromTripRound` + `statsFor` in `lib/platform/stats/` (built, new files only, no caller moved yet).
- 2026-12-30: Lane 1 (scoring) BUILT, uncommitted, tests pass, not phone-checked. Done for Lane 3: the putts stop is on the round sheet (`puttsStopped` in `ScoringSheet.tsx`, via `puttsStop` in `mobile/src/lib/holeSubmit.ts`, which imports `puttsFit` / `puttsMisfitMessage` from `lib/platform/stats/hole.ts`: commit those together or the app build breaks).
- 2026-12-30: Lane 1 rules Lane 2 builds on, as built: a trip card can be submitted only when BOTH rows are green (`tripCardCheck` in `lib/platform/tripScoring.ts` returns `own` / `attest` / `ready`; server side in the new `supabase/golf_trip_submit_both_green.sql`, reason `attest-mismatch`, owner has not run it yet). A withdrawn attestee's row is not required. Organizer End Round Early stays the only other way a round ends. No new "round started / done" helper was added: the watch page's round pick (`activeRoundNumbers` in `lib/platform/watchServer.ts`) reads `turned_on_at`, `started_at` and `assignments_locked_at` directly; Lane 2 may replace that with a `roundState` call.
- 2026-12-30: Lane 1 start hole, as built: `playOrder(range, startHole)` in `lib/platform/personalRound.ts` takes any hole 1 to 18 (`tripPress.playOrder` wraps it); `roundStartHoles` and `PersonalRoundSetup.startHole` hold 1 to 18; on every scoring read the round's hole is copied to each group that has not started or scored (`groupFollowsRoundStart`), so a per-group hole set through the `start-hole` route does not survive until round setup gets per-group Shotgun.
- 2026-12-30: Lane 1 RELEASES all its files: `lib/platform/` personalRound.ts, tripPress.ts, savedTripSetup.ts, tripRoundSave.ts, roundSetupForm.ts, tripScoring.ts (myRoundState is Lane 2's to change), tripScoringServer.ts, playAttest.ts, tripSubmission.ts, holeStatus.ts, watchServer.ts, watchView.ts; `mobile/src/` components/round/ScoringSheet.tsx, RoundSummaryPage.tsx, RoundSettings.tsx, components/trips/TripPlayerCard.tsx (Scorecard gained optional `scoreLabel` / `status` / `extraRows`; its totals are untouched and still Lane 3's finding), TripScoringSheet.tsx, TripRoundScreen.tsx, components/setup/RoundSetupTop.tsx, ShotgunHolePicker.tsx, app/rounds/new.tsx, app/rounds/[id].tsx, app/dev/scorecard.tsx, app/dev/play-round.tsx, lib/holeSubmit.ts, startHoleChoice.ts, startRoundData.ts, mockScoringServer.ts. Still Lane 1's, not started: "Part 5" (Play + Tourneys onto the trip save engine, Scorekeeper on trips).
