# Truths audit, 2026-12-30

**What this is:** a read-only audit of where every number in Balata is worked out, done at the owner's request before any more "visuals" (Day Wrapped, Trip Wrapped) are built. Nothing was changed. The scoring engine was left out because another session is building it.

**The owner's rule (2026-12-30):** scores go in and produce the **truths** (results, stats and records, odds). Every screen, push and share picture is a **visual**: it shows a truth, it never does its own math. A new number is added to a truth first, then shown.

**How it was done:** four reviewers each read one area's code. Claims marked VERIFIED were read in the code; INFERRED ones were not confirmed. The "example" cases are reasoned from the code. Nothing was run, so treat each example as a lead to confirm with a test before fixing.

## Verdicts

| Area | Verdict | Canonical source today |
|---|---|---|
| Results, Golf Trips | **Several truths** | `lib/platform/tripResults/` (`tripResults`), adapters `fromTrip.ts` in, `preview.ts` out |
| Results, Play / Leagues / Tourneys | One truth each | `roundBoard.ts` + `roundGames.ts`; `leagues.ts`; `codeTournaments.ts` |
| Stats and Records | **Several truths** (5+ calculators plus screen math) | none; best base is `lib/platform/tripRecords/` over `lib/golf/holeResult.ts` |
| Odds shown to users | One truth with leaks | `priceTrip` (`predictBets.ts:430`) via `refreshPredictOdds`, stored in `golf_trip_predict_odds` |
| Odds inputs and settlement | **Several truths** | Predict never imports `tripResults` or `tripRecords`; it has its own rules |
| Handicap strokes | One truth with leaks | `courseHandicap` / `strokesReceived` (`roundGames.ts:202,214`), trip inputs from `boardTripNetServer.ts` |
| Pars and course data | One truth with leaks | `golf_trip_rounds.momentum_pars` via `tripRoundPars.ts:46` |
| Round state (started, finished, live, trip over) | **Several truths** | none |
| Money games | One truth with leaks | `scoreGame` (`roundGames.ts:255`), `moneyByHole`, `sideGameMoney` |

## 1. Results (Golf Trips)

Real engine callers: `tripHome.ts:164` (only when the page sends `played`), `tripFinalServer.ts:62`, `tripRecordsServer.ts:98`, `tripPressSetup.ts:13`.

| # | Where | What it works out itself | Risk |
|---|---|---|---|
| R1 | `matchCenter.ts:40` `matchCard`, `:69` `withHoleStandings` | A second match-play engine that overwrites the engine's standing, thru and result for the current round. Starts at hole 1 always; one partner's score is enough; shared-ball takes the lower score; net uses preview handicap with no rating/slope and assumes 18 when unknown; always match play; closes Nassau early; ignores endedEarly, withdrawals, stroke-play matches, Press. Called from `TripGolf.tsx:623,629,738,908`, `TripMatchDetail.tsx:35`, `TripPlayerCard.tsx:274`, `golfBox.ts:62`, `mySnapshot.ts:47`, `roundRecap.ts:134`, `teamPoints.ts:37,59`, `components/platform/GolfTripMatch.tsx` | High |
| R2 | `teamPoints.ts:37-76` fallback | Team points re-added from preview pairings: stroke-play matches pay nothing, Counting Scores points missing, Nassau nines only for the round on screen, forfeits read as halved | High |
| R3 | `teamPoints.ts:84` `dayTeamPoints` | "TODAY" points. Deletes the engine result on purpose, so always uses R2. Worst on two rounds a day | High |
| R4 | `golfTab.ts:89` `playerPoints`, `golfDay.ts:37` | Points earned per player as flat 1 / ½ / 0 per match; ignores points per match and Nassau, so players need not add up to the team | High |
| R5 | `lib/notifications/myLiveRoundServer.ts:77`, `islandPushServer.ts:75` | Live Activity / Dynamic Island call `tripGolfView` without `results`: no engine. `liveActivityFromMatch.ts:53` always reads the gross standing; `:73-83` may misread the engine's "−3" and "Thru 9" labels (INFERRED) | High |
| R6 | `mobile/src/components/live/WatchScreen.tsx:119`, `liveTvFromWatch.ts`, `components/platform/WatchPage.tsx:70` | Balata Live builds from `savedTripPresentation` with no engine | High |
| R7 | `predictOddsServer.ts:93` | Predict's inputs use `tripGolfView` without `results` | Medium |
| R8 | `countingScoresServer.ts:34,72` | Counting Scores card and team strokes totals, own handicap handling | High on net |
| R9 | `pairsStandings.ts:47,67` | The whole Pairs competition: a third match algorithm, engine never used | Medium |
| R10 | `golfLeaderboardOrder.ts:30` `rankLeaderboard` | Re-ranks the board from text labels on seven screens; engine ranks gross, screens re-rank net or today | Medium |
| R11 | `boardTripMatches.ts:49` | Play-board ticker: calls the engine's `matchResult` with its own rules (no Nassau, endedEarly, withdrawals) | Low-Medium |
| R12 | `tripResults/individual.ts:16`, `countingScores.ts:24`, `leagues.ts:184` | Three Stableford formulas | Low |

Math in screens: `TripGolf.tsx:191` (Counting Scores points), `:292-298` (round score), `:539,544,633` (points per game), `:563,565` (TO WIN / RETAIN, repeated in `bigBoard.ts:36`); `TripPlayerCard.tsx:297,583,645,703`; `TripStats.tsx:60`; `LeagueViews.tsx:131`.

## 2. Stats and Records

Calculators that each define stats on their own: `tripRecords/` (about 200 records), `tripStats.ts` (+ `liveTripStats.ts`, `tapInStats.ts`), `tripInsights.ts` (+ `tvStatsLeaders.ts`), `matchSideStats.ts`, `teamCardStats.ts`, `importedTripPresentation.ts:51`, `roundRecap.ts`, `lib/profile/roundStats.ts` (+ `roundTrend.ts`, `compareMetrics.ts`, `matchupInsights.ts`), `boardTicker.ts:40`, `liveRounds.ts:93`, `scorecardOverview.ts:18`, `predictStats.ts` / `predictBets.ts:703` / `predictModel.ts:405`, `roundAlerts.ts`, `lib/highlights/detect/scoreMoments.ts`. Only about six files use the shared hole classifier `lib/golf/holeResult.ts`.

Definition mismatches:

| # | Stat | The difference | Example |
|---|---|---|---|
| S1 | Green in regulation | Records derive it (strokes − putts ≤ par − 2, `fixCard.ts:19`); everyone else trusts the ticked box | Par 4, score 4, 1 putt, green ticked: Records = miss, Trip Stats and Profile = hit |
| S2 | Putts | Records correct putts ≥ strokes (`fixCard.ts:14`); others use raw | Score 2, putts 2: Records 1, Trip Stats 2 |
| S3 | "Birdies" | Or-better in Records, `tripInsights.ts:131`, TV, Predict; exactly birdie in `roundRecap.ts:36`, `roundStats.ts:78`, `tripInsights.ts:83` | 1 eagle + 2 birdies: Records 3, Recap 2 |
| S4 | Birdie streak | Highlights (`scoreMoments.ts:126`) break on an eagle; Records, alerts, recap continue | Birdie, eagle, birdie: Highlights none, Records 3 |
| S5 | Unsubmitted cards | `liveTripStats.ts:18` counts 18 entered holes; `tapInStats.ts:14` and `fromLive.ts` need a submit; `teamCardStats.ts:14` counts every entry | Holed out on 18, not submitted: in-app Stats has the round, Watch page and Records do not |
| S6 | Edits after submit | `player_round_stat_edits.sql:47` updates `player_rounds` only; trip stats and Records read trip entries (INFERRED nothing syncs back) | Putts 36 → 32: Profile 32, Trip Stats and Records 36 |
| S7 | Putts per round | Trip: full 18s only (`tripStats.ts:20`); Profile: per hole × 18 (`roundStats.ts:120`) | An 18 with 36 + a 9 with 14: Trip 36.0, Profile 33.3 |
| S8 | Putts per green | TV and match box divide by every putted hole; Records by greens hit only | 2.00 vs 2.22 |
| S9 | Fairway holes | `par !== 3` vs `par >= 4`; differ when par is unknown (filled as 0) | No pars: Trip Stats counts the hole, ticker does not, Records drop the card |
| S10 | Old-round blanks | `roundStats.ts:64` and `predictStats.ts:44` count a blank as a miss; `roundTrend.ts:33` does not | Profile 50%, trend graph 100% |
| S11 | Stableford rounds | Live trips count them, imported trips skip them (`fromImported.ts:26`) | |
| S12 | Shared-ball rounds | `fromLive.ts:27` skips them; `liveTripStats` and `teamCardStats` have no format check (INFERRED impact) | |
| S13 | 9-hole rounds | Never count on live trips (`fromLive.ts:34`, `liveTripStats.ts:21`); Profile scales them | |

Consistent everywhere: doubles = double or worse; 3-putt = 3 or more; a hit = "center"; all stats are gross.

Screens doing stat math: `TripPlayerProfile.tsx:31-38` (a full copy of tripStats), `TripStats.tsx:59-66`, `components/platform/GolfTripStats.tsx:39-45`, `TripPlayerCard.tsx:680-685,301`, `ImportHandEntry.tsx:125`, `mobile/src/app/trips/import.tsx:941`, `ProfileTabs.tsx:130`, `friends/RoundGraphs.tsx:35`, `TripStatDetail.tsx:37`, and several website components.

Recommended base for one Stats truth: `tripRecords` (the `RecHole` / `RecCard` shape, `fixHole`, the pick functions) on top of `holeResult.ts`. Gaps: no plain "stats for this set of cards" function scoped by round / day / trip / all time; no reader for Play, league, tourney or old rounds in `player_rounds`; submitted cards only (live screens need an "include in progress" switch); server-only today; missing a few stats; 9-hole and Stableford handling. Owner decisions needed: S1, S2, S3, S6.

## 3. Odds (Predict)

Shown numbers: one server run, one stored snapshot, read by the Predict tab, bet pricing (`predictTrust.ts:33`), the leaderboard, win % on the Indi board, the team bar on trip cards, and pushes. Leaks that compute a chance themselves:

- O11 `matchCenter.ts:91-118`, run on the phone (`TripMatchDetail.tsx:54`) and in recaps (`roundRecap.ts:144`): its own "chance to win" simulation. High.
- O10 `tripCardOdds.ts:104` (table `golf_trip_card_odds`): a second match-odds calculation for My Trips cards. Medium.
- O12 `TripSelectionRoom.tsx:602`: matchup chance on the phone, strokes off the low player. Low.
- O13 `useTripMarkets.ts:22`: website hook runs the model in the browser at 4,000 sims; callers not found (INFERRED). Medium.

Inputs and settlement: **every bet, stat bets included, is graded by Predict's own tally inside `priceTrip`, never by `tripResults` or a stats module.**

| # | Where | Predict's own rule vs the engine | Risk |
|---|---|---|---|
| O1 | `predictFromSaved.ts:73,121` vs `fromTrip.ts:69` | Stroke-play match rounds have no matches in Predict | High |
| O2 | `predictBets.ts:554` vs `tripResults/matches.ts:91` | Press matches use a simulated press rule and grade by holes won, not press points | High |
| O3 | `predictBets.ts:173` | Round done = every player has all 18 holes; no ended-early, withdrawals or sit-outs, so those bets never settle | High |
| O4 | `predictBets.ts:595,644` vs `individual.ts:13,81` | Individual standings: Predict ranks net on a net trip and counts every own-ball round; the engine ranks gross by `inIndividual` | High |
| O5 | `predictProfilesServer.ts:26` vs `boardTripNetServer.ts:26` | Today's handicap vs the handicap frozen at the round's date | Medium |
| O6 | `predictBets.ts:389,562` vs `matches.ts:30` | Shared-ball formats as best ball; start hole ignored; Nassau closes early | Medium |
| O7 | `predictBets.ts:617` | Team total rebuilt from simulated matches; "Tie" pays even when a retain tie-breaker names a winner (partly VERIFIED) | Medium |
| O8 | `predictModel.ts:405`, `predictBets.ts:701`, `predictStats.ts:104` | Its own stat counting | Medium |
| O9 | `predictFromPreview.ts:84` | Invents earlier-round totals by splitting the to-par total evenly | Medium |

## 4. Shared inputs

**Handicap strokes.** The math is one pair of functions; callers feed it different inputs.
- `countingScoresServer.ts:18-22` (also Pairs): no rating/slope, no stroke index (strokes land on holes 1, 2, 3 in order), today's handicap. High.
- `tripSkins.ts:36`: same, with par falling back to all 4s. High for net skins.
- `tripGames.ts:89,71`: no rating/slope or stroke index, handicap from `golfer.hcp` which `savedTripPresentation.ts:37` sets to 0 (INFERRED not filled elsewhere). High for net trip games.
- `tripCardOdds.ts:197`: strokes off the low man; the engine gives full strokes. Medium.
- Unknown handicap means three different things: 0 strokes (`predictBets.ts:449`), whole match goes gross (`tripResults/index.ts:96`), 18 strokes (`matchCenter.ts:29`). Medium.
- `pastMatchPlay.ts:47`: a second allocator for imported trips. Low.
- Allowance exists only in game config; trip results always use 100%.

**Pars.**
- The same made-up par-72 course is hard-coded in six files (`tripResults/types.ts:7`, `countingScoresServer.ts:15`, `pairsStandingsTrip.ts:14`, `predictFromSaved.ts:34`, `predictFromPreview.ts:57`, `tournamentToGolfTrip.ts:17`), so a round without pars is scored against a fake course, while Records refuse the same round. Medium.
- "Par 4" fallbacks in eight more places. Low-Medium.
- Stroke index comes from a different table (`golf_holes`) than pars; Predict loads its own copy (not verified identical).

**Round state.** Six definitions of "round finished":
1. `roundMoments.ts:33`: the last person submitted.
2. `tripScoring.ts:121`: everyone who started has submitted.
3. `predictBets.ts:173`: every trip player has all 18 holes, no submit needed.
4. `lib/notifications/tripPushes.ts:157`: every group player row submitted, including people who never started.
5. `tripResults/matches.ts:56`: hole-based (thru 18, clinched or ended early).
6. `tripRecords/fromLive.ts:47`: match finished and everyone in it submitted.

Also four notions of "started", two of "hole complete", four of "live now", three of "trip over".

Time zones: the trip's own zone in `tripToday()` (`tripScoringServer.ts:123`); hard-coded Central in `tripRecordsServer.ts:48`, `tripFinalServer.ts:25`, `tripFoldersServer.ts:19`; UTC+14h in `predictBook.ts:26`, `predictProfilesServer.ts:65`; plain UTC in `tripCardOddsServer.ts:61`, `liveRoundsServer.ts:28`, `cardRemindersServer.ts:28`, `myLiveRoundServer.ts:47` and others; phone local in `liveRoundDay.ts:57`.

## 5. Money games

Play rounds are clean: recap, live screen and profile P&L all go through `scoreGame`. Leaks:
- `tripSkins.ts:32`: a separate skins engine (no carryover, counts only). High if a group runs both on one round.
- `lib/platform/game-engine/`: a third engine, used only by the old website preview. Low.
- Profile P&L is written once at Play-round finish; an edit after submit leaves it stale, and trip game money never reaches it (INFERRED). Medium.
- Trip games are worked out on the phone with the weak handicap inputs above. High for net games.

## Not checked

The scoring engine; `lib/handicap`, `lib/skins`, `lib/wagers`, `lib/live` (old website); SQL functions; `boardTripNetServer.ts` line by line; imported-trip standings (`historicalTripStandings.ts`, `pastTripModel.ts`); exactly which totals Balata Live shows.
