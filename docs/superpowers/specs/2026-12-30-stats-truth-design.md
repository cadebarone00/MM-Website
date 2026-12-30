# Stats truth: one place that counts a scorecard (2026-12-30)

**Side:** Server + shared logic (`lib/`). App and Website screens only change where they stop doing their own math. No SQL in steps 1 to 3.

**Status:** APPROVED by the owner 2026-12-30, with the four decisions below. Old cards with impossible putts: the putts count as not entered for that hole and the hole is reported. Step 1 in progress.

**Lane:** 3, item 1 of `docs/architecture/truths-work-split-2026-12-30.md`. Findings S1 to S13 are in `docs/architecture/truths-audit-2026-12-30.md`.

## Why

The owner's rule: scores go in and produce the truths; a screen shows a truth and never does math. Today stats are counted in more than fifteen files, and they disagree (the audit found 13 mismatches). The same player can have 3 birdies in Records and 2 in the Round Recap, or 32 putts on their Profile and 36 on the trip.

## What gets built

One new folder, `lib/platform/stats/`, plain TypeScript, usable by the server, the website and the app.

1. **One card shape.** `StatCard`: who, where it came from (trip, Play, league, tourney, imported, old round), date, 9 or 18 holes, submitted or still in progress, and its holes. The hole shape is the one Records already use (`RecHole`: hole number, par, strokes, putts, fairway, green hit).
2. **One reading step.** Every hole passes through one function before anything is counted (it replaces `fixHole` in `tripRecords/fixCard.ts`). It no longer corrects putts or greens (owner decisions below); it only applies the plain rules: no fairway on a par 3, nothing counted on a hole with no score. Saved cards are never changed.
3. **One counter.** `statsFor(cards)` returns every stat for that set of cards: rounds, holes, scoring average, to par, eagles, birdies, pars, bogeys, doubles or worse, putts (total, per round, per hole, per green hit), one-putts, three-putts, fairways, greens, scrambling, scoring by par 3 / 4 / 5, streaks. It uses `lib/golf/holeResult.ts` to name each hole. No other file names a hole or counts a stat.
4. **Scope is just which cards go in.** One round, one day, one trip or all time is a filter on the card list (`pickCards`), then the same counter. So "birdies today" and "birdies this trip" can never use different rules.
5. **Readers** that turn saved data into `StatCard`s: live trips (from `tripRecords/fromLive.ts`), imported trips (`fromImported.ts`), and `player_rounds` (Play, league, tourney and old rounds). The live trip reader takes a switch, "include cards in progress", for live screens only.
6. **Records sit on top.** A record is the best value of a stat across a set of cards. `tripRecords/records.ts` keeps its record list and reads the counter instead of counting itself.

## Rules (one answer each)

**Owner decisions, 2026-12-30:**

| # | Question | Decided |
|---|---|---|
| S1 | Green in regulation: the ticked box, or worked out? | **The ticked box, everywhere.** Records drop their "greens follow the math" rule (`fixCard.ts:19`) and their numbers change to match. |
| S2 | Putts entered equal to or above the score | **Never corrected quietly. The player is stopped when they enter it:** a small haptic and an error that the score and putts do not align (for example "Score 2 and Putts 2 do not align"), and the hole cannot be submitted until one is fixed. Records drop their "score beats putts" correction (`fixCard.ts:14`). |
| S3 | Does "birdies" include eagles? | **No (owner, refined 2026-12-30): an eagle is not a birdie.** "Birdies" is exactly birdies, "Eagles" is its own number, and the two together are always labelled **"Birdies or Better"**. Records, bets and leaders that mean "went under par" use Birdies or Better and say so. |
| S4 | Does an eagle end a birdie streak? | **No.** An eagle is an upgrade on a birdie, so the streak keeps going; only a par or worse ends it. Birdie, birdie, birdie, eagle, birdie is a 5-hole streak, 6 under. The same rule for stats, notifications and Highlights. |
| Fairways | A par 4 or 5 with no fairway mark | **On a past card that tracked fairways it is a miss** (fixed in the imported trip's data, not guessed by a reader). **Going forward it cannot be saved that way:** Import a Trip now refuses a card that keeps a stat on some holes and not others. |

**Golf context lives in the code** (owner 2026-12-30): `lib/platform/stats/definitions.ts` holds each stat's label, meaning and the owner's reasoning. A screen takes its label from there and its number from the counter. New context the owner teaches is added there first.
| S6 | A player edits stats after submitting | **The submitted card is the trip's one true value** (owner, refined 2026-12-30). Trip Stats, Records, Balata Live and Predict all read the card as submitted, so a bet can never be changed by an edit made afterwards. A later edit changes only the player's own profile numbers. Changes the organizer makes to the trip card itself (corrections) are official and do flow everywhere. The same score-and-putts check applies to the edit. |

What S6 means for the readers: anything about a trip reads the trip's own saved card (the trip score entries). Anything about a player across all their golf reads `player_rounds`, which holds the edits. Today `tripStats.ts` reads `player_rounds` for the trip's Stats tab, so it moves to the trip card.

**Impossible entries (owner, refined 2026-12-30): "the tick box counts, but impossibilities bring up a warning".** The words name the two values and say they are not possible, and the hole cannot be submitted until one is changed:

- Putts equal to or above the score: **"Score & Putts are not possible"**.
- A green ticked as HIT when score minus putts is more than par minus 2 (par 4, score 5, 2 putts): **"Green & Putts are not possible"**. A green ticked as MISSED is always allowed, because players putt from the fringe.

Both rules are one function, `holeStop` in `lib/platform/stats/hole.ts`. It now guards the round sheet (Submit Hole and Round Summary), stat edits, Import Round, Import a Trip (new and changed cards) and the Play card check. Past imported cards keep their ticks: 41 old holes have a green ticked hit that the numbers rule out, and they stay as ticked.

**S2, two parts to build:**

- *The check* is one pure function in the stats module (`puttsFit(strokes, putts)`: putts must be lower than the score), so the phone, the stat-edit screen, imports and the server all use the same rule.
- *The stop on the round sheet* lives in `ScoringSheet.tsx`, which Lane 1 holds. Claimed in the split file; Lane 1 adds the haptic and error, or releases the file.
- *Cards saved before the check existed* (old rounds, imports) can still hold impossible putts. Such a hole's putts count as not entered, and the hole is listed in the report, so nothing is guessed.

**Builder's calls (say so if you want any changed):**

- S5 A card counts once it is submitted. Live screens may include cards in progress through the switch, and nothing else may.
- S7 Putts per round uses full 18-hole rounds only (owner rule 2026-12-14). Percentages use every hole tracked, 9-hole rounds included.
- S8 Putts per green hit divides by greens hit only. "Putts per hole" is its own stat.
- S9 A fairway hole is a par 4 or longer with a known par. A hole with no par is not counted for fairways.
- S10 Old Maroon rounds: a blank fairway or green is a miss when that round tracked the stat at all. One rule, in the reader.
- S11 Stableford rounds count like any own-ball round, live or imported.
- S12 Shared-ball rounds (alt shot, scramble) never count toward a player's own stats.
- S13 9-hole rounds count in hole-based stats, never in per-round averages.
- A round with no pars is left out of stats and reported, as Records do today. No made-up par.

## Order of work

Every step starts with a test that shows two places disagreeing today. If the test cannot make them disagree, the finding is dropped and noted in the audit file. When a caller moves, its old math is deleted in the same change.

1. **The module and its tests.** New files only. Includes one test per mismatch S1 to S13, run against today's calculators. Changes nothing a player sees.
2. **Past years as the answer key.** Run the 2024 and 2026 Maroon Masters cards through the new counter and through each old calculator, and report every number that differs. Read-only.
3. **Trip callers move over:** `tripStats.ts`, `liveTripStats.ts`, `tapInStats.ts`, `teamCardStats.ts`, `matchSideStats.ts`, `tvStatsLeaders.ts`, `tripInsights.ts`, `importedTripPresentation.ts`, then the screens `TripStats.tsx`, `TripStatDetail.tsx`, `TripPlayerProfile.tsx` and the website's `GolfTripStats.tsx`.
4. **Everything else:** `lib/profile/roundStats.ts`, `roundTrend.ts`, `roundRecap.ts`, `boardTicker.ts`, `liveRounds.ts`, `scorecardOverview.ts`, `roundAlerts.ts`, `lib/highlights/detect/scoreMoments.ts`.
5. **Hand to Lane 2:** Predict's stat bets are graded by the counter (finding O8). Lane 2 does the wiring.

Steps 1 and 2 are safe before the Maroon Masters. Steps 3 and 4 change numbers players see, so each goes out only after its tests and a look in the Building blocks simulators.

## Not in this spec

Strokes and pars (Lane 3 item 2), money games (item 3), match numbers such as holes won (Lane 2 adds them to the results engine), new stats for the tabled Wrapped, and `TripPlayerCard.tsx` (Lane 1 holds it).

## Done means

- One test per mismatch that failed before and passes after.
- No file outside `lib/platform/stats/` and `lib/golf/holeResult.ts` counts a stat or names a hole (checked by search).
- Root and mobile tests show no new failures; `tsc` clean for both.
- The past-years report shows no differences left between screens.
