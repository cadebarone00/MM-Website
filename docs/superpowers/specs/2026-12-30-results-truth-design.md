# Results truth: every trip screen reads the one results engine

**Side:** Server + App + Website (shared `lib/` code; no new screens, no SQL)
**Status:** APPROVED by the owner 2026-12-30 (player points = the match's real points; the win-chance graph must work in every format, see Part B). Nothing is built yet.
**Lane:** 2, item 2 in `docs/architecture/truths-work-split-2026-12-30.md`. Findings R1 to R12 in `docs/architecture/truths-audit-2026-12-30.md` section 1.
**Builds on:** the trip results engine the owner and Cam approved on 2026-12-14 (`docs/superpowers/specs/2026-12-14-trip-results-engine-design.md`). That design stands; this finishes the job of making it the only place results are worked out.

## 1. Why

The engine (`lib/platform/tripResults/`) is the real answer to "who is winning" on a Golf Trip. But the audit found it is not the only answer:

- **A second match engine** (`lib/platform/matchCenter.ts` `matchCard` / `withHoleStandings`) re-works every match of the round being played and overwrites the engine's standing on the match boxes, the golf box, the recap and team points. Its rules differ: it always starts at hole 1 (the engine uses the group's start hole, which matters now that Shotgun starts exist), counts a side's hole when only one partner has scored, treats shared-ball formats as best ball, uses a different handicap, always plays match play, closes Nassau early, and knows nothing about rounds ended early, withdrawals, stroke-play matches or Press.
- **A back-up team points adder** (`teamPoints.ts`) that pays stroke-play matches nothing and reads forfeits as halves. "TODAY" points always use it.
- **Flat player points** (`golfTab.ts` `playerPoints`): 1, ½ or 0 per match whatever the match was worth.
- **Screens that never ask the engine:** the Live Activity and Dynamic Island, Balata Live (app, TV, website), the Play-board ticker.
- **Math inside screens:** TO WIN, RETAIN, points per game, round totals in `TripGolf.tsx` and others.

Why does the second engine exist? Because the real engine only says where a match stands. It does not say what happened **hole by hole**, and the match page, the scorecard dots and the win-chance graph need that. So a second calculator grew to fill the gap, and then other code started trusting it for standings too.

## 2. Goals, non-goals, anti-goals

**Goals**
- The engine gives every results number any screen needs. If a screen needs a number the engine lacks, the number is added to the engine.
- Every Golf Trip surface (app, website trip dashboard, Live Activity, Balata Live, pushes, ticker) shows the engine's numbers.
- The second match engine, the team points fallback and the screens' own results math are deleted, not left beside the new path.
- The engine's hole-by-hole results are also what the Stats truth (Lane 3) reads for holes won, droughts, comebacks and lead changes, and what the tabled Day / Trip Wrapped needs.

**Non-goals (not in this spec)**
- Predict reading the engine and telling the model who is out of a round (Lane 2 item 3; its own spec, right after this).
- Counting Scores and Pairs moving onto the engine, and the handicap-strokes and pars inputs (Lane 3).
- Stats and Records (Lane 3).
- Play rounds, Leagues, Tourneys (each already has one truth).
- Imported past trips (they keep their stored results).
- Any change to how a screen looks.

**Anti-goals**
- Two code paths for the same number at any moment after a part ships.
- A screen that shows nothing (or a different number) because the engine's result was not passed to it.
- Changing a result rule quietly. Where the engine's rule differs from what a screen shows today, it is listed in section 6 so the owner sees it before it ships.

## 3. Constraints

- App-first: logic in `lib/` as plain TypeScript; the phone works results out itself from the scores it loads and "look again" signals (owner decision 2026-12-14). That stays.
- Scaling (`docs/architecture/scaling.md`): heavy math once per change, not per viewer; nothing polls faster than 60 s.
- Same brain, same results: the app, the website trip dashboard and the server use the same `lib/` functions.
- "Is the round finished / who is in it" comes from `lib/platform/roundState` (built 2026-12-30), never a rule of the engine's own, except "a match is finished", which is the engine's.
- Owner UI rules still hold wherever a label is produced: "E" for even, no "·", fixed layout.
- Launch is 2026-01-03/04. Part A changes nothing by itself. Parts B and C change what players see; B needs a new app build.

## 4. Approaches

**A. Grow the engine, keep the screens' data shape (picked).** Screens today read one screen-shaped object, `GolfMatchPreview`, which `tripResults/preview.ts` already fills from the engine. Add the missing numbers to the engine, carry them through that same object, and delete everything that re-works them after the fact. Screens change very little: they stop calling the old calculators and read fields.
- For: smallest change to screens; each old calculator is removed in one step; the website dashboard follows for free.
- Against: `GolfMatchPreview` stays as a middle layer, with text labels in it.

**B. Screens read the engine's results directly,** dropping `GolfMatchPreview`.
- For: the purest form of the owner's rule.
- Against: rewrites every trip screen and the website dashboard at once; far too much to verify around launch. Can follow later, screen by screen, once A has removed the wrong math.

**C. Keep `matchCenter` but have it call the engine.**
- Against: two modules still claim to know a match's standing; the next person adds a rule to the wrong one. It is the situation we have.

**Picked: A** (builder's call; the owner left the how to the builder).

## 5. What gets built, in four parts

### Part A: the engine gains what the screens need (no behaviour change)

All in `lib/platform/tripResults/`, with tests. Nothing reads the new outputs yet.

1. **Hole by hole for every match.** Each `MatchResult` gets:
   - `holes`: all 18 holes in card order, each with its par, each side's counted score (net strokes applied in net mode; best ball of the side; in shared-ball formats the side's one score, which counts when the cards entered so far agree, as the engine does today), who won it (a, b, halved, or not counted yet), and side a's lead after it. `order` gives the holes in the order played (the group's start hole first). A "Both" round already has a gross result and a net result per match; each carries its own list.
   - `players`: for each player in the match, their side, their own gross score per hole and the handicap strokes the engine actually gave them per hole (none in a gross match; a shared-ball net match has side strokes instead). This is what the match page's player rows and stroke dots read, so a dot can never show on a match the engine played gross.
   - `decidedBy`: `holes`, `endedEarly`, `forfeit`, `nullified` or `press`. The list is always **the holes as they were played**. When `decidedBy` is `holes` or `endedEarly`, the engine's standing, thru and result are worked out from the list, so they cannot disagree. A forfeit or nullified match (a withdrawal) keeps the holes that were played but takes its result from the organizer's choice; a Press match's list holds who won each hole while its score stays the press points it has today. Stats (Lane 3) count holes won from the list in every case and skip margin-type numbers unless `decidedBy` is `holes`.
   - **One walk for everyone.** The loop that turns two sides' hole scores into winners and a lead is one pure function in the engine that takes plain scores. Golf Trips reach it through the engine. The surfaces whose data never goes through the engine (imported past trips, Tourneys, the dev simulators, the TV view) reach the same function through a small adapter from their name-keyed hole lists. So `matchCard` as a separate set of rules is deleted, but those surfaces keep their match pages.
2. **Team points by round.** `team.byRound`: each round's points won and projected per side. "Today's points" = the sum for that day's rounds.
3. **Points per player.** `players[id]`: matches played, won, lost, halved, and points earned (section 8 decides how a pair's points are credited).
4. **TO WIN and RETAIN.** On the team score: the points a side needs to win outright and to keep the title on a tie, from the points available. One place, used by the Golf tab and the board.
5. **Places.** One function, `rankIndividual(rows, { net, stableford, today })`, owned by the engine and returning rows with their place labels ("1", "T2", "WD", none). It takes over from `golfLeaderboardOrder.ts` `rankLeaderboard`, which becomes a thin call to it and is then removed in Part B.
6. **Who is in each round.** `roster[round]`: each player as playing, sitting out or withdrawn, from `lib/platform/roundState`. Not used by screens yet; it is what Predict (item 3) and Stats need.
7. **One server reader.** `tripResultsForTrip(tripId)` in a new `lib/platform/tripResults/server.ts`: loads the trip, its setup, every played round's scores and the handicap inputs with the service role, and runs the engine. Today three server files each do this by hand (`tripFinalServer.ts`, `tripRecordsServer.ts`, and nothing at all for the Live Activity). Part C uses it.
8. **"Is this result whole?"** The engine's answer carries `complete` and, when false, why: a played round's scores could not be loaded, or a net round's handicap inputs are missing so its matches were played gross. Nothing is hidden from players because of it, but a server caller never caches or pushes an incomplete result over a complete one, and the walk-through test asserts `complete`. (What the engine does when pars or handicap inputs are missing is not changed here: that is Lane 3's "one strokes answer, one pars reader". This only makes it visible.)

### Part B: the app and the website dashboard read the engine (needs an app build)

1. `tripGolfView` (`lib/platform/tripHome.ts`) always has engine results for a saved trip. Today they are optional (`results?`); a caller that leaves them out silently gets the old math. They become required, and every caller passes them. The one caller allowed to say "none" out loud is Predict's input (`predictOddsServer.ts`), until Lane 2 item 3 moves Predict onto the engine.
2. `GolfMatchPreview` carries the new outputs: each pairing's hole-by-hole list, team points by round, player points, TO WIN / RETAIN.
3. Readers switched, old code deleted in the same change:
   - `matchCenter.ts` `matchCard`, `withHoleStandings`, `hasHoleScores`: deleted. The match page (`TripMatchDetail`, `MatchReplay`, `matchReplay.ts`), the scorecard's hole winners and the win-chance graph's "holes so far" read the engine's `holes`, `players` and `order`.
   - **The win-chance graph (owner 2026-12-30: "it should work no matter the format").** It is not hidden anywhere. In this part it keeps today's simulation, fed the engine's holes in the order played, so it is at least as right as today and now right for back-nine and Shotgun starts. Today's simulation only knows best-ball match play, so on Nassau, stroke-play, shared-ball and Press matches it can still disagree with the real standing, exactly as it does now. Making it right for every format is a requirement of Lane 2 item 3 (Predict on the engine): the graph becomes a picture of the Odds truth for that match, whatever the format, and its own simulation (audit finding O11) is deleted.
   - `teamPoints.ts`: the fallback and `dayTeamPoints` deleted; `teamPoints` reads the engine; "TODAY" reads `byRound`.
   - `golfTab.ts` `playerPoints`, `golfDay.ts`: read the engine's player points.
   - `golfBox.ts`, `mySnapshot.ts`, `roundRecap.ts` line 134 (Lane 3's file: Lane 2 hands over the one-line change), `bigBoard.ts`: read the preview's engine fields.
   - `TripGolf.tsx`, `TripMatchDetail.tsx`, `TripHome.tsx`, `TripMyPerformance.tsx`, `TripPlayerCard.tsx`, `components/platform/GolfTripMatch.tsx`: inline TO WIN, RETAIN, points per game and round totals replaced by fields.
4. A test walks one simulated trip (the owner's reference format: individual stroke play + 2 teams match play, 8 rounds in 4 days, with a net round, a Nassau round, a shared-ball round, a back-nine start, a sit-out and a withdrawal) and checks that every number the preview exposes equals the engine's.

### Part C: the server paths that skip the engine (server only)

1. **Live Activity and Dynamic Island** (`lib/notifications/myLiveRoundServer.ts`, `islandPushServer.ts`, `liveActivityFromMatch.ts`): use `tripResultsForTrip`; read the standing for the round's scoring mode (today it always reads gross, so a net round shows all square); read numbers, not parsed labels.
2. **Balata Live** (app watch screen, TV, website watch page; `watchServer.ts` / `watchView.ts` were released by the scoring tab). Today each watcher's device builds the board itself from a cut-down payload with one round and no handicaps, so it cannot run the engine. The server runs the engine once (`tripResultsForTrip`) and sends the **results** in the watch payload; the watch screens turn them into the board with the same `tripResultsPreview` the trip page uses. No handicaps or extra rounds are sent to spectators. The website watch page and the TV pick this up with the server; the app's watch screen reads the results when the payload has them and so changes with the next app build (older builds keep working as they do today).
3. **Play-board ticker** (`boardTripMatches.ts`): reads the engine's matches instead of calling `matchResult` with its own rules.
4. **Cost.** These run on the server for many viewers. `tripResultsForTrip` is worked out once per change per trip and shared: one run per score save (the save already triggers the pushes), reused by every Live Activity update and watch-page read until the next save. How it is kept (in memory per server instance, or Next's data cache with a per-trip tag) is the builder's call in the plan, with one rule: a missed refresh must show a slightly old number, never a different rule.

### Part D: lock the door

- `scripts/check-app-first.mjs` (or a small new check beside it) fails the build if any file outside `lib/platform/tripResults/` imports a deleted name or re-adds a match-play loop over hole scores for a trip. Simple text rules; the goal is that the next person who reaches for their own calculator gets a clear message pointing at the engine.
- `docs/architecture/truths-audit-2026-12-30.md` is updated: R1 to R7, R10, R11 marked closed with the commit.

## 6. What players will see change (Parts B and C)

The engine's rules were approved on 2026-12-14; these are places a screen shows something else today.

| Today, on some screens | After |
|---|---|
| A match that started on hole 10 or a Shotgun hole is scored from hole 1 | Scored in the order played |
| A fourball hole counts as soon as one partner has a score | Counts when every player in the match has a score on it, so a live match box can sit one hole behind for a moment |
| A scramble / alt shot match takes the lower of the two cards | The side's one score counts when the cards entered so far agree, as the engine does |
| A net match gives 18 strokes to a player whose handicap is unknown, and also to a scratch (0) player, on the match page and match boxes | Each player gets the strokes the engine gives; if anyone's handicap is unknown the whole match is played gross |
| Nassau closes out early on the match box | Nassau plays all 18; front, back and overall each pay |
| A round ended early, a forfeit or a withdrawal can show the wrong result on the match box | Shows the engine's result |
| "TODAY" points pay stroke-play matches nothing and can drop the morning round's Nassau nines | Same rules as the trip total |
| Points earned per player are 1 / ½ / 0 per match | The match's real points (section 8) |
| The Live Activity never asks the engine: every real trip match reads all square, and its team points only count today's round | Shows the engine's standing for the round's scoring and the trip's real team points. Expect the numbers on the lock screen to jump the day this ships |
| Balata Live can differ from the Golf tab | Same numbers |

## 7. Build order and done

Each part is its own plan, built and reviewed before the next. A fresh reviewer checks every part; anything touching what a number means gets a test that fails first.

1. **Part A** now. Safe during launch week: additions only.
2. **Part C** next (server only), one surface at a time, Live Activity first.
3. **Part B** with the first app build after launch.
4. **Part D** with B.

**Done when**
- Part A: every new output has tests, including a net fourball with a back-nine start, a shared-ball match, a Nassau match, a stroke-play match, a Press match, an ended-early round, a forfeit and a nullified match; the adapter gives an imported trip's match the same hole list `matchCard` gives today for a plain gross match; the engine's existing tests still pass unchanged.
- Parts B and C: the walk-through test in B.4 passes; `matchCard`, `withHoleStandings`, the `teamPoints` fallback, `dayTeamPoints` and flat `playerPoints` no longer exist (imported trips, Tourneys, the simulators and the TV view use the engine's walk through the adapter); a search of `lib/`, `mobile/src/` and `components/` finds no other code comparing two sides' hole scores for a trip match.
- On the owner's test trip, on a phone: the Golf tab, a match page, the Live Activity and Balata Live show the same standing for a live net fourball that started on hole 10.

## 8. Decided by the owner (2026-12-30)

1. **Points earned per player:** each player in a match gets that match's real team points (win a 2-point fourball and both partners show 2; a Nassau match pays its front, back and overall parts; a halved match splits). The players' numbers can add up to more than the team total.
2. **The win-chance graph works in every format.** Never hidden; made right for every format with the Predict work (Part B note above).
3. **Balata Live is just another visual of the same data.** The server sends the engine's results; the watch screens only draw them.
4. **Forfeits and withdrawals keep the holes that were played,** to be seen on the trip.
5. **The engine says when its answer isn't whole.**
