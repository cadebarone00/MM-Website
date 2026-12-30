# What Cade is working on (2026-12-30)

Cam, this is a snapshot of the three Claude tabs I have open today, so you know what is moving and which files to stay out of. All three work in the same folder on `main`. Almost none of it is committed yet, so you will not see it in the repo until I push.

## The big idea

Today is about one rule: **scores go in, the truths come out (results, stats and records, odds), and every screen only shows a truth.** No screen, push or share picture does its own math. We found many places where two screens work out the same number two different ways and can disagree, so we are folding each one into a single source.

The full list of what we found is in `docs/architecture/truths-audit-2026-12-30.md`. Who owns which file is in `docs/architecture/truths-work-split-2026-12-30.md`. Day and Trip Wrapped is on hold until this is done, because it will be easy once the truths are solid.

## Tab 1: Scoring

**What it is:** one way to enter, save, attest and submit scores, for Play rounds and trips.

**Where it stands:** built and tested (558 of 558 app tests pass). It is not committed and has not been checked on a phone.

**What changed:**
- **Round Summary is one card.** Your row is on top and the player you attest is right under it. Each hole is green (saved and both phones agree), red (the two phones differ) or grey (not finished).
- **Both rows must be green to submit.** This is true on trips and on Play. A player who withdrew never blocks you.
- **Starting hole.** You pick Hole 1, Hole 10 or Shotgun (any hole 1 to 18), and the sheet plays in that order.
- **Putts check.** If putts are equal to or more than the score on a hole, Submit Hole stops with a buzz and an error.
- **Watch page.** It picks the round by what has been started or scored, and no longer goes by the clock.

**Still to do:** I need to run `supabase/golf_trip_submit_both_green.sql` after the new build is on phones. Moving Play and Tourneys onto the trip save engine ("Part 5") has not started.

**Spec:** `docs/superpowers/specs/2026-12-30-scoring-one-system-design.md`

## Tab 2: Round state and results

**What it is:** one answer for "who is winning, and is it finished."

**Where it stands:** the audit, the work split, the spec and the build plan for Part 1 are written and approved. No app code is written yet.

**What it will build:**
1. **Round state.** A new folder, `lib/platform/roundState/`, with one answer each for round started, round finished, day finished, competition final, live now, and "today" in the trip's own time zone.
2. **Results.** Every trip screen reads the one results engine in `lib/platform/tripResults/`. The second match engine in `matchCenter.ts` and the fallbacks in `teamPoints.ts` go away.
3. **Predict.** Its inputs and its bet grading come from that same engine.

**Decisions made today:**
- **No Show is a withdrawal.** If you do not play a round in a competition, you are withdrawn from it. On a trip you can still play later rounds, but they do not count in the competition.
- **End Competition button.** The organizer presses it, and then the champions count, the final push goes out and whole-trip Predict bets pay. It does not end or lock the trip. There is also Reopen Competition.

**Spec:** `docs/superpowers/specs/2026-12-30-round-state-truth-design.md`

## Tab 3: Stats

**What it is:** one counter for everything that comes off a scorecard (greens, fairways, putts, birdies and so on), for one round, one day, one trip or all time.

**Where it stands:** step 1 is built in the new folder `lib/platform/stats/` with 22 passing tests. It is new files only, so nothing a player sees has changed. It is not committed.

**Decisions made today:**
- **Green in regulation is the ticked box**, everywhere.
- **"Birdies" means birdie or better**, so an eagle counts.
- **The card as submitted is the trip's one true value.** Trip Stats, Records, Balata Live and Predict all read it. If a player edits stats later, only their own profile changes. An organizer correction to the trip card does flow everywhere.

**What a test run on real cards showed:** I ran the 2024 and 2026 Maroon Masters cards (119 cards) through the new counter and the old ones. Scoring average, greens % and fairways % agree. Three things differ:
- Records overrule the ticked green on 51 cards.
- Profile and trip putts per round differ for 9 players.
- Profile and Recap show one birdie fewer on 7 cards that have an eagle.

**Next:** move the trip screens (Stats tab, team card, match box, TV board) onto the new counter one at a time. That is the first step that changes numbers players see.

**Spec:** `docs/superpowers/specs/2026-12-30-stats-truth-design.md`

## Please stay out of these for now

These have uncommitted changes on my machine. If you edit them, we will collide when I push.

- **Scoring:** `lib/platform/tripScoring*.ts`, `tripSubmission.ts`, `tripRoundSave.ts`, `personalRound.ts`, `playAttest.ts`, `watchServer.ts`, `watchView.ts`, and in the app `ScoringSheet.tsx`, `RoundSummaryPage.tsx`, `TripScoringSheet.tsx`, `TripRoundScreen.tsx`, `TripPlayerCard.tsx`, `rounds/new.tsx`, `rounds/[id].tsx`.
- **Results and Predict:** `lib/platform/tripResults/`, `matchCenter.ts`, `teamPoints.ts`, `golfTab.ts`, `golfDay.ts`, every `predict*.ts`.
- **Stats:** `lib/platform/stats/`, `lib/platform/tripRecords/`, `tripStats.ts`, `lib/profile/*`.

The full file lists are in the work split file. If you need one of these, text me first.
