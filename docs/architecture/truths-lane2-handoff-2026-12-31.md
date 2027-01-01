# Truths work, Lane 2: hand-off (2026-12-31)

**For:** the one central session taking over from the three tabs. This covers Lane 2 only: "who is winning, and is it finished" (round state, the results engine, Predict). Lane 1 (scoring) and Lane 3 (stats, strokes and pars, money games) have their own notes and specs.

**Read in this order**
1. `CLAUDE.md` and `docs/architecture/app-first.md`
2. `docs/architecture/truths-audit-2026-12-30.md`: what was wrong, with file and line (ids R1 to R12, S1 to S13, O1 to O13)
3. `docs/architecture/truths-work-split-2026-12-30.md`: who owned which files, plus the "Claims" list at the bottom
4. This file

## 1. The rule everything follows

Owner, 2026-12-30: **scores go in and produce the truths (results, stats and records, odds). A screen, push or share picture shows a truth and never does its own math. A new number is added to a truth first, then shown.**

The audit found Golf Trips were not airtight: a second match engine, a back-up team points adder, several screens that skipped the results engine, six different answers to "is the round finished", stats counted in five or more places, and Predict grading bets with its own rules.

## 2. Owner decisions that are settled (do not re-ask)

**Round state**
- A round is finished when every player in it has submitted their card, or the organizer ended it early. Sit-outs and withdrawn players are never waited on.
- A seated player who never starts **is** waited on, until the organizer marks them **No Show**. A No Show is a withdrawal with a different reason: "if you don't play a round in a comp, that withdraws you." On a trip they can keep playing later rounds; those rounds don't count in the competition.
- Two levels: the math completes things by itself (a round = cards submitted; that is also Predict's sign-off). A **competition** is only final when the organizer presses **End Competition**. Never by date, never automatically, so a round added later can't close it. It is the competition that ends, never the trip; the trip just becomes "past" by its dates.
- End Competition waits only for rounds that count in the competition (builder's call, told to the owner, not objected to).

**Results**
- Points per player ("Pts Ern"): each player in a match gets that match's real points for their side. Partners both get the full points, so players can add up to more than the team.
- The win-chance graph must work in every match format. Never hide it.
- Balata Live is just another visual of the same data. **Cam is working on Balata Live: leave `watchServer.ts`, `watchView.ts`, `liveTvFromWatch.ts` and the watch screens alone until the owner says to come back.**
- A forfeit or withdrawal keeps the holes that were actually played, to be seen on the trip.
- Lock screen: shipped showing the net standing on Net and Both rounds, even though the Golf tab's live match box still shows gross there until the app is rebuilt (owner: "ship now").

**Predict** (spec approved, recommended answer on all four)
- Individual Winner pays whoever the Golf tab's individual board crowns; the other-way version stays as its own labelled bet.
- A tied trip with a "retain" tie-break: "Tie" pays.
- A number that was not fully played is refunded (a round ended early; a player who sat out, withdrew or was a no show). Field bets are decided among the players who played all of it. Match bets follow the engine's result.
- A bet on one hole pays when that hole turns green (both phones agree). Everything else pays when the round's cards are in.
- Round and day bets pay when the cards are in; whole-trip bets pay when the organizer ends the competition.
- **Safer order:** settler steps first; the step that changes how live odds move waits until after the Maroon Masters (Jan 6, 2027). The owner does not want the live odds engine disturbed: how odds move, when the server is asked, charts, Biggest Movers, bet placing, wallets and pushes all stay as they are.

**Parked**
- Day Wrapped and Trip Wrapped: look approved from the mockup, tabled until the truths are airtight. Spec `docs/superpowers/specs/2026-12-30-day-trip-wrapped-design.md`; its build section must be redone so every number comes from a truth.

## 3. What is built

| Piece | Where | State |
|---|---|---|
| One answer for "is it finished" | `lib/platform/roundState/` (`state.ts`, `today.ts`, `fromTrip.ts`, `finished.ts`, `server.ts`) | On GitHub. Reviewed. |
| "Round is final" pushes ask it | `lib/notifications/cardSubmitNews.ts`, `tripPushes.ts` `pushCardSubmitted` | On GitHub. Reviewed. |
| Predict waits for submitted cards | `predictBets.ts` `roundsDone` + `TripSetup.finished`, `predictRun.ts`, `predictOddsServer.ts` | On GitHub. Reviewed. |
| Results engine, Part A: hole by hole for every match | `lib/platform/tripResults/walk.ts`, `types.ts`, `matches.ts` | On GitHub. Reviewed (40,000 random matches, old vs new identical). |
| Results engine, Part A: points by round, TO WIN / RETAIN, player points, ranking, roster, "is the answer whole" | `tripResults/teamScore.ts`, `playerPoints.ts`, `individual.ts` `rankIndividual`, `roster.ts`, `index.ts` | On GitHub. Reviewed. **No screen reads these yet.** |
| Lock screen on the engine | `tripResults/server.ts` `loadEngineInputs`, `myLiveRoundServer.ts`, `islandPushServer.ts`, `liveActivityFromMatch.ts` | On GitHub, deployed 2026-12-30. Reviewed. **Not checked on a phone.** |
| Predict settler, Part A, in shadow | `lib/platform/predictSettle/` (new), one log line in `predictOddsServer.ts`, `loadPlayedRounds` in `tripResults/server.ts` | **Uncommitted.** Reviewed. 30 tests pass. |

**Uncommitted Lane 2 files right now** (safe to commit; the settler only logs):
`lib/platform/predictSettle/` (whole folder), `lib/platform/predictOddsServer.ts`, `lib/platform/tripResults/server.ts`, `docs/superpowers/plans/2026-12-30-predict-settler-a-shadow.md`, and this file.

## 4. What is left, in order

Each item needs its own short plan, tests first, and a fresh reviewer before it is called done.

### A. Predict settler (spec `2026-12-30-predict-on-the-engine-design.md`, plan `plans/2026-12-30-predict-settler-a-shadow.md`)
1. **Ship Part A** (log only). Then read the server log during a real trip: lines start `predict shadow <tripId>:` and list bets the settler would grade differently. Nothing on an ordinary round.
2. **Part B: the other bet families**, each with a cross-check against today's grading on an ordinary round (`predictSettle/crossCheck.test.ts` is the pattern):
   - Matches (winner, margin, ends by, team-score lines) from the engine's `MatchResult` (`holes`, `decidedBy`). A match is found by its players, not its index.
   - Team Winner and spreads (trip, day, round) from `team.won` / `team.byRound` or team strokes.
   - Point Earner and Player Points from `TripResults.players`.
   - Individual Winner, Winning Margin, Top 3, Last Place, Lowest / Highest Total from the engine's board (`rankIndividual`). Trips with no Individual competition use the same board function as gross stroke play.
   - Head To Head, trip score lines, ladders, from the cards.
   - Birdies, Doubles, Greens, Fairways, Putts, 3-Putts from Lane 3's stats truth (`lib/platform/stats/` `statsFor`).
   - Net versions (`@net`) and net Low / High Round: need net totals from the engine's strokes.
   - Hole Bets: pay when the hole is green (`lib/platform/holeStatus.ts`).
3. **Part C: the settler pays**, one family at a time, only after the owner has seen the shadow list. A read-only script lists open production bets whose grading would change (needs the owner's OK to read production). Hide a sat-out player's lines while a round is live. Add a time limit around the shadow.
4. **After the Maroon Masters:** the forecast uses the engine's rules (spec step 3), with the pin test and the speed check in the spec.
5. **One win chance everywhere** (spec step 4): save each match's chances per refresh (one small table, SQL), draw the graph from them, delete `matchCenter.ts` `winCurve`, `tripCardOdds.ts`'s own calculation and the on-phone matchup calculation.

### B. Results truth (spec `2026-12-30-results-truth-design.md`)
1. **Part C, rest:** the Play-board ticker (`boardTripMatches.ts`) reads the engine. Balata Live waits for Cam.
2. **Part B (needs an app build):** `tripGolfView` always gets engine results; `GolfMatchPreview` carries the new outputs; delete `matchCenter.ts` `matchCard` / `withHoleStandings`, the `teamPoints.ts` fallback and `dayTeamPoints`, flat `playerPoints`; replace the inline math in `TripGolf.tsx` and friends. Imported trips, Tourneys and the simulators reach the engine's `walkHoles` through a small adapter. Things screens must handle (from the Part A review): a forfeit keeps its played holes but its result is the forfeit (branch on `decidedBy`); a Press match lists holes won while its score is press points; Nassau player points only appear when the match finishes; a scramble's side strokes are not in `players` yet.
3. **Part D:** a build check that fails if anyone adds another match calculator.

### C. Round state (spec `2026-12-30-round-state-truth-design.md`)
1. **Part 2b: "today" and "past" in the trip's own time zone.** The phone (`mobile/src/app/(tabs)/golf-trips.tsx`), `tripFolders.ts` and three server files share one fixed-Central date, and the trips list carries no time zone. Needs the list to carry it and an app change.
2. **Part 3: No Show.** Reuse `golf_trip_withdrawals` with a `reason` column. SQL plus the organizer button beside Withdraw.
3. **Part 4: End Competition.** `golf_trips.competition_ended_at` / `_by`, end and reopen functions, the button in Trip Settings, the organizer nudge when the last round finishes, a one-time mark for trips already past. Then "The trip is final" push, champions and whole-trip Predict bets move to it. `roundState` already reads `competition_ended_at` when present.
4. Remaining callers still using their own rule: `tripRecordsServer.ts` / `tripFinalServer.ts` "over by date", `roundMoments.ts` `finalAt`, `tripScoring.ts` `myRoundState`, the plain-UTC "today" spots listed in the audit.

### D. Then
Day Wrapped and Trip Wrapped, built as pure pickers over the truths.

## 5. Things learned the hard way

- **Predict's model invents any hole that is missing.** Marking a round "done" with holes missing (a sit-out, a withdrawal, an early end) pays bets from made-up golf. Proven by running it. Never mark a Predict round or market done from the simulation unless every priced player's holes are real. This is why deciding moved to the settler.
- **A real trip's preview always says `scoring: "Gross"`** (`savedTripPresentation.ts`), whatever the round's setting. The engine fills only the standings that count. Code that reads `matchScoring(match)` to pick gross or net is wrong on a real trip; use `pairing.net ?? pairing.gross` on an engine preview.
- **The Live Activity is polled every 30 seconds per phone.** Anything it loads must be shared per trip (see the 5-minute / 20-second keep in `tripResults/server.ts`).
- **Reviewers earn their cost.** Every piece above had a fresh reviewer, and four of them caught a real defect the tests had missed. Ask the reviewer to run it, not only read it.
- **Shared folder.** Other sessions commit and edit here. Stage by file name only. To ship one piece while others have open work, verify and push from a clean worktree of `origin/main` (remove a `node_modules` junction with `rmdir` before removing the worktree, never `rm -rf`).
- The machine is slow with several sessions running tests: run long test commands in the background.

## 6. What the owner still needs to do for Lane 2

1. Check the lock screen on a phone: start a round on the test trip with a Live Activity and confirm the match score and trip points are right.
2. Say whether to ship the shadow settler now (log only), so the Maroon Masters produces the list of differences.
3. No SQL is waiting for Lane 2 today. SQL arrives with No Show, End Competition and the win-chance table.
