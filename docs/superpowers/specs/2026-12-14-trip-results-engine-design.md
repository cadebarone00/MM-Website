# Trip results engine — design (2026-12-14)

**Side:** App + Server (shared `lib/platform`), dev-only simulator work in Part 2
**Status:** APPROVED 2026-12-14 (owner, with Cam on the call). Project 1 BUILT 2026-12-14 on branch worktree-trip-results-engine (not merged, not phone-checked).
**Talked through with the owner:** 2026-12-14 (decisions below marked *owner*; my calls marked *call*)

## Why

A golf trip is a **shared scoresheet**: everyone writes their own cells (hole scores), the math runs on top, and each
person sees the view they're allowed (player, organizer, Balata Live viewer; phone, web, TV). The math is the main
function of the app ("we're lowkey a pretty math app" — owner).

Today the trip page can't do that math. Found 2026-12-14:
- The trip page's board (`lib/platform/savedTripPresentation.ts`) always returns **no matches** and "—" for positions,
  totals and team score. It only knows today's round.
- Pieces exist but aren't joined: per-round match play status (`boardTripMatches.ts`, used only as ticker text on the
  Play board), Total / Counting Strokes across rounds (`teamWin.ts` + server `teamStrokeRounds`, `/team-strokes`),
  Counting Scores rounds (`countingScores.ts`), Pairs standings, `matchPlay` (`pastMatchPlay.ts`, import only).
- Nothing adds up **match points** across rounds (the default "Points" trip), nothing scores **stroke-play matches**,
  nothing builds a cross-round **individual leaderboard**.
- Other phones see new scores only on the trip page's 20-second reload.
- No central check that a setup is possible and fair.

## Goals

1. **One results engine** (pure, shared): every round's scores + the trip setup in → matches, team score, individual
   leaderboard out. Same numbers on every phone, the website, Balata Live, Predict, pushes.
2. **Fast everywhere**: a score entered on one phone shows on every open phone and Balata Live in ~1–2 seconds.
3. **A simulator that walks a whole trip** (4 days, 6 rounds, any moment) to test 1 and 2.
4. **A rules checker**: block only what's impossible or unfair, explain why in plain words, allow everything else.

## Non-goals

- Imported (past) trips, Play rounds, Tourneys, Leagues (they keep their own math for now). **Built to extend:** the owner will later add Pairs and put this engine into Leagues and Tourneys, so the engine takes "a competition" (players, sides, rounds, rules), not a trip specifically.
- Pairs standings (has its own engine; untouched).
- How scores are entered (scoring sheet, attesting, offline queue stay as they are).
- Predict's odds math (it may read the engine's numbers later; not in this).

## Anti-goals (would be a failure even if it "works")

- Two phones showing different numbers for the same moment.
- The math living in two places that can drift (e.g. phone adds today, server adds the past).
- Blocking a setup that is mathematically possible and fair.
- Showing "0" for even par. **Golf terms always: E, −3, +2** (*owner*).

## The rules (owner decisions)

### How a team wins (per trip, existing setting `teamWinBy`)

**Points** (*owner*)
- Each match pays the round's **points per match** to the side that wins it. A halved match splits them.
- **Nassau** on: front 9, back 9 and overall each pay the points (existing setting).
- A match can be **match play** (holes won, "3&2", "2 UP thru 11") or **stroke play** (lower total for the round wins;
  tie halves — *call*). Stroke-play matches are **new math**; the setting already exists (`matchType`).
- Side score per hole follows the format: Singles = your score; Fourball = better of the pair; shared-ball formats
  (Scramble, Alternate Shot, Chapman) = the side's one score; Shamble = best of the side (existing rules in
  `boardTripMatches`).
- Net follows each round's Scoring (Gross / Net / Both), with handicap strokes as today.
- Counting Scores rounds pay their points to the lower team total, as today (`countingScores.ts`).
- Points add across every match of every competition round; most points wins; a tie is a tie (existing).
- Projected, per kind (*call*): match play = whoever leads now (all square = half); stroke-play match = lower to par
  over the holes both sides have finished; Nassau = each of front / back / overall by its own standing.
- **Live team score** (*owner chose B*): finished points big ("Maroon 9 · White 7") and a smaller
  **"Projected 12–10"** line = if every live match ended as it stands now (a match leading = its points, all square =
  half).

**Strokes** (*owner*)
- **All count** (existing Total Strokes): every player's score to par counts each round; uneven teams drop the bigger
  team's worst so both count the same number.
- **Drop the worst, per round** (existing Counting Strokes): each round, the team's best N scores count.
  Example (*owner*): −1, −1, −1, +3, +7, +10, count 4 → team shoots **E**.
- **Best players, whole trip** (**new**, *owner chose A*): add each player's total to par across the trip's competition
  rounds; the team's best N player totals count; the rest of the players drop out entirely.
- The organizer sets the mode and N by hand (Trip Settings → Team Competition).

### The individual leaderboard (*owner*)

- A round counts for a player **only if they played their own ball from tee to hole**:
  - Counts: Singles, Fourball / Best Ball, Stroke Play, Stableford, Counting Scores.
  - Doesn't count: Scramble, Alternate Shot, Chapman, Shamble (shared ball or shared drive).
- One round can do both jobs: a Fourball match earns team points AND each player's own score goes on the individual
  board (the Maroon Masters setup; the normal case).
- Stroke Play: total to par across counted rounds, lowest wins. Stableford: points, most wins (trip-wide setting
  `localCompetitionType.individual`). Columns: position (T3 for ties — *call*), name, total, today, thru.
- Rounds switched off for competition don't count (existing `compRounds`).

### Sitting out (*owner*)

- Allowed when the fairness rule holds. Example: 6 v 5 Singles = 5 matches, 1 Maroon sits; 6 v 5 Fourball = 2 matches,
  2 Maroon + 1 White sit.
- Everyone must be able to see it: "Round 2 Singles: 1 Maroon player sits out (5 matches)". A player sitting out of a
  match still plays and still counts on the individual board (when the round counts).
- Who sits is chosen the same way matches are chosen now (organizer / Match Selection).

### The fairness rule (rules checker, *owner*)

> A setup is allowed if, **before the round starts, both teams can earn the same maximum points**. Anything that is
> mathematically possible and fair is allowed, however unusual.

- Impossible example: a Scramble with sides of 4 when White only has 3 players → no White side can be made, so the
  teams can't earn the same points → blocked: "White needs at least 4 players for a Scramble with sides of 4."
  (6 v 5 Fourball is **possible**: 2 matches with sit-outs, see above.)
- Possible example: 8 v 8, morning Fourball worth 3, afternoon handicapped Nassau worth 2 per part → allowed.
- Shared-ball sides may be 2, 3 or 4 players, however the group sets it up; the side counts as one (*owner*). This is a
  **new per-round setting** (today the side size is fixed by the format).
- Strokes trips: uneven teams are already handled by dropping (counted per team = the smaller side).

## Approaches (where the math runs)

| | How | Trade-off |
|---|---|---|
| **A — phone does the math** ✅ *owner picked* | Server sends every round's scores; the phone runs the shared engine. Server runs the same engine for Balata Live, Predict, pushes. | Your own entries move the board instantly, even offline. Data is small (6 rounds × 16 players × 18 holes ≈ 1,700 numbers). |
| B — server does the math | Phone asks for finished numbers. | Simple phone, but a lag after every hole, nothing offline. |
| C — split | Server adds the past, phone adds today. | Two places adding up → can disagree. Rejected (anti-goal). |

**Plus a live signal** (*owner*: "it shows everywhere, everyone on the trip sees it, Balata Live sees it"):
- After a score batch saves, the server sends a **"round N changed"** tap on a Supabase Realtime **broadcast** channel
  for the trip (no scores in the tap, so nothing private travels on it — *call*). The Expo app already has a Supabase
  client (`mobile/src/lib/supabase.ts`); Realtime is already used for trip games and the team draft.
- Open phones and Balata Live then fetch just that round's scores and re-run the engine → ~1–2 seconds.
- The 20-second reload stays as a backup. Past rounds are fetched once and kept; reloads carry only the live round.
- Offline: your phone saves first and sends when it has signal (existing queue). Others see it once it sends.

## The build (three projects, in this order — *owner*)

### Project 1 — Results engine + trip page shows it
- `lib/platform/tripResults.ts` (pure, tested): input = trip members, setup snapshot, every round's
  `TripRoundScoring`, handicaps / course data for net; output = per round: matches (sides, status text, thru,
  final, points earned / projected), sit-outs; team: points (won + projected) or strokes (per mode); individual
  leaderboard rows.
- Reuse, don't copy: lift the per-match loop out of `boardTripMatches` into a structured result (the ticker then
  formats from it), reuse `teamWin` / `countingResult` / `matchPlay`.
- Server: the trip page download includes every played round's scoring (or a separate "all rounds" fetch made once);
  `loadPlayedTripRound` already exists per round.
- Trip page: `savedTripPresentation` is replaced by the engine's output for the board, Golf tab Matches list, team
  box, individual leaderboard, trip cards.
- Live signal (above).
- **Done =** tests for every rule above (match play, stroke-play matches, Nassau, halves, projected, all three strokes
  modes incl. the −1,−1,−1,+3,+7,+10 → E example, own-ball rule, sit-outs, net); the trip page shows real matches,
  team score and leaderboard; a score on one phone shows on another in ~2 s.
- **As built (2026-12-14):** lib/platform/tripResults/ (types, holes, matches, teamScore, individual, index, fromTrip, preview, sitOuts) + tests; boardTripMatches formats from matchResult; new team mode "players" (Best Players (Trip)) in teamWin + Settings/builder; rankLeaderboard keeps Not in Contention rows last; trip page download carries played rounds + netInputs (?played=skip on reloads); trip Home board + Golf tab show matches, Projected line (space always reserved), NOT IN CONTENTION, sit-out lines; live signal lib/platform/tripLive.ts + tripLiveSignal.ts + mobile/src/lib/tripLive.ts. Pending: owner two-phone check (score → other phone in ~2 s; organizer past-round edit; card submit; offline recovery), Supabase Realtime public broadcast allowed. Next plan: Predict uses the rulebook + live win chances + strokes Projected line (with Cam).

### Project 2 — Trip simulator timeline (dev only)
- The made-up trip is always **4 days, 6 rounds**: Day 1 R1 · Day 2 R2+R3 · Day 3 R4+R5 · Day 4 R6.
- SIM's "Trip" row becomes **When**: Week before · Day before · During (Day 1–4 → that day's Round → Before / Live /
  After) · Day after · Week after. "Day 1 · R1 · Before" = morning of day 1.
- Every round before the moment is finished and submitted; the picked round is before (groups + matches set, not
  started) / live (groups part way, different holes) / after (all in, matches final); later rounds unplayed; Match
  Selection done up to the picked round.
- Rounds use a mix of formats so each rule is exercised (*call*, e.g. Fourball, Singles, Alternate Shot, Stroke-play
  matches, a Nassau round). Team / Indi / Both / None all follow the same timeline.
- Tee times set from the real clock (Before = tee in 30 min) so time-based bits behave.
- The pretend server (`mobile/src/lib/mockTripServer.ts`) answers every round's scores and sends the live signal.
- **Done =** stepping through every stop shows what a real trip would show, for Team, Indi, Both.
- **As built (2026-12-14, not phone-checked):** `lib/dev/simTimeline.ts` (schedule, 22 stops, step, labels, round status, calendar, clock tee times) + tests; `lib/dev/sampleTripPage.ts` rebuilt on a stop (`moment`), mixed formats R1 Fourball · R2 Singles · R3 Alternate Shot · R4 Counting Scores (best 3, 2 pts) · R5 Fourball Nassau Both · R6 Singles 2 pts, every round scored for its stop, `played` + `netInputs`; pretend server (`mobile/src/lib/mockTripServer.ts`) answers `?played=skip`, any round's scores, saving scores on the live round, organizer edits on any round; SIM panel When / Day / Round / Moment + ◀ Earlier / Later ▶, Players 2; `lib/dev/simTimelineWalk.test.ts` walks all 22 stops (no throws, finals and points never go down, live stops have projected, TO WIN fixed all trip). The walk found: (1) team-only trips lost every player on Home once `played` was present — FIXED; (2) stroke-play match rounds never counted — the engine now reads a stroke-play round's SAVED matches (`tripRoundMatches(..., strokePlay=true)`), but planning (Settings, TO WIN before matches are saved, Match Selection, Predict) still treats stroke play as match-free, because organizers can't set stroke-play matches up yet. OPEN (owner): wire stroke-play matches end to end?

### Project 3 — Rules checker
- `lib/platform/tripRules.ts` (pure, tested): setup in → allowed, or impossible + plain reason; sit-out notices.
- Used by Trip Settings, the builder, Golf Schedule, Match Selection; also by the server's setup save (`validSetup`)
  so a bad setup can't be saved from anywhere.
- New per-round shared-ball side size (2 / 3 / 4).
- **Done =** tests for possible / impossible examples above and a broad generated set (team sizes × formats × points).

## Left to the builder

- Exact data shapes, file split, how the trip page download carries past rounds.
- Realtime channel naming and the server hook point after `save_hole_scores`.
- UI details of the Matches list / projected line, following existing Golf tab looks.

### Missing a round (*owner*)

- The competition must stay fair. The organizer either edits the competition so every player in it plays every
  competition round, or keeps it as is.
- Kept as is: the player can still play (assigned a tee time), but is **out of the competition** and listed in a bottom
  section of the individual board labeled **"Not in Contention"**.
- *Call:* a Not in Contention player also can't be one of the team's "best players, whole trip".

### Live win chances (*owner*: "super immersive, especially down the stretch")

- Strokes trips get a **Projected** line too (*owner*).
- The board shows **live win chances** for individuals and teams, moving with every score: e.g. 3 ahead with 3 to play
  ≈ 88%; a group ahead eagles 18 → 59%; he doubles 16 → 23%. Same for team points and match swings.
- Source: the existing Predict model (`lib/platform/predictModel.ts`: per-player outcome profiles from real history,
  good / bad days, course difficulty, Monte Carlo from the holes already played via `todayForm`). The results engine
  feeds it the live scores; no new odds math.

- **Predict off = no win chances anywhere** for that trip (the Predict engine doesn't run). Turned on later → they
  appear (*owner*).
- **Ties for 1st:** a competition setting (playoff / tiebreak / tie), **built later** (*owner*). Until then: "T1".

## The whole system (owner vision, 2026-12-14)

> "People could be ID numbers for all I care. 1265 puts in a 4 and 5629 puts in a 6 … it's just numbers being pulled
> from different devices. The golf is the human aspect; our engines don't care about that." — owner

Four layers, each only reads the one before it:

1. **Scoresheet** — numbers: (player id, round, hole, strokes), from any device. Saved on the phone first, sent when
   online (existing queue), live signal to everyone.
2. **Scoring engine** (this doc) — the rulebook: setup (formats, team sizes, points, match / stroke, counts, Nassau,
   net) + the numbers → who's winning what. Pure and air-tight; the rules checker guards what setups can exist.
3. **Predict engine** (Cam's, built 2026-12-02 → 12-10) — player models from real history (outcome odds per par 3 / 4 /
   5, good / bad days, course difficulty), thousands of simulated finishes from the live state, the house market,
   charts, Biggest Movers; the server re-runs it after every score.
   **Change:** Predict stops keeping its own copy of "who wins" (today inside `predictBets` / `predictFromSaved`: its
   own match, team-strokes and round-done logic). Each simulated finish fills the unplayed holes with modeled scores
   and hands the full sheet to the **scoring engine**; win chance = share of simulated finishes won. So odds can never
   disagree with the real rules, and every new format works in Predict automatically.
4. **Views** — each person sees what they're allowed (player, organizer, Balata Live viewer; phone, web, TV).

**Instant:** a new number → the phone re-runs layers 2 (and 3 when Predict is on) right away; the server re-runs them
for Balata Live, charts, pushes.
