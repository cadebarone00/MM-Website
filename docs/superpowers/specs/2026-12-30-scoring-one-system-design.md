# Scoring: one system, trusted attesting (2026-12-30)

**Side:** App (parts 1, 2), Server (parts 1, 3, 4). One new SQL file the owner runs (Part 1, server check for both-green).

**Status:** DRAFT, waiting for owner approval. Nothing built.

## Why

The owner wants scoring to work as well as the best scoring apps (the model is Scoreboard powered by Clippd), then build the fun parts on top. A code read on 2026-12-30 found that the round sheet is good, but:

- You cannot see whether a hole saved while you score.
- Attesting only half blocks Submit Round: your own card must match your attester, but the card you keep for another player never blocks.
- Trips save a starting hole but the scoring sheet ignores it, and only holes 1 and 10 can be picked.
- The public watch page picks the round by the clock (UTC date), so evening rounds can vanish.
- 12 trip scoring tests fail.
- Play, Trips, Leagues and Tourneys each save scores a different way.

The round sheet (`mobile/src/components/round/ScoringSheet.tsx`) stays the main concept of the app. This work makes it trustworthy.

## Goals

1. On the Round Summary and on the hole slider, a player can see at a glance which holes are agreed, which disagree, and which are not finished.
2. Submit Round is possible only when attesting has really happened in both directions.
3. A round can start on hole 1, hole 10, or any hole (Shotgun), and the sheet plays in that order.
4. The public watch page shows the round that has scores, with no clock involved.
5. The trip scoring tests are green again.

## Not in this push (agreed order, own spec later)

- **Part 5, one save engine.** Play and Tourneys move onto the trip save engine (`lib/platform/scoringQueue.ts`, `scoringSync.ts`, `useTripScoring`), with one small adapter per event type that says where scores go and what they feed. Tourneys switch to the round sheet. "Who scores" becomes one setting everywhere: Attest or Scorekeeper, so a trip can use a scorekeeper. Chosen approach: one engine on the phone plus adapters, existing server tables kept.
- Leaderboard polish (movement arrows, handicap dots, cut line, tie breaker setting).
- Pick up, concede, max score: owner decision 2026-12-30, NOT wanted. Every hole needs a number; the group settles any max.

## Anti-goals

- No second scorecard. All changes go in `ScoringSheet`, `RoundSummaryPage` and the shared `Scorecard`.
- No change to the round sheet's flow: holes start at par, Submit Hole, last hole opens Round Summary, Submit Round asks "Are You Sure?".
- No layout shift: the status colours must not change the size of any box.

## Approaches considered (for making it one system)

- **A (picked by owner): one phone engine plus an adapter per event type.** Reuses the trip engine that already survives dead zones and conflicts. Server tables stay.
- **B: one server score table for everything.** Cleanest, but rewrites saved data days before the App Store launch.
- **C: patch each of the four paths.** Fastest, and they drift apart again.

Parts 1 to 4 below are written so they fit approach A: status reaches the sheet through one generic prop, so Play and Tourneys get the same colours when they move to the engine.

## Part 1: Round Summary, colours, and the both-green rule

### What the player sees

One card, not two. Under my score row sits the row of the player I attest:

```
ROUND SUMMARY

HOLE   1  2  3  4  5  6  7  8  9   OUT
PAR    4  4  3  5  4  4  3  4  5    36
YOU    4  5  3  5  4  6  3  4  5    39      each box: green / red / grey
CAM    4  4  3  5  4 [5] 3  4  4    36      hole 6 red
(my stats rows, when the round tracks them)

Your card: Verified                         green
Cam's card: Holes 6 and 14 don't match      red

[ Keep Editing ]   [ Submit Round ]         locked until both are green
```

Meaning of each hole box, for both rows:

| Colour | Meaning |
|---|---|
| Green | My number is saved on the server and the other phone has the same number for that player. |
| Red | Both phones have a number for that player and they differ. |
| Grey | Anything else: not entered, entered but not sent yet, or the other phone has not entered it. |

- **My row** compares my own score with what my attester entered for me.
- **Attest row** compares what I entered for my player with that player's own score.
- Birdie circles and bogey squares stay. The colour is the box background or rim, the builder's choice, as long as the box size never changes and the colours pass contrast on the dark page.
- One status line per row, under the card: "Verified" (green), "Holes X and Y don't match" (red), or "Waiting for Cam on holes X" / "Not finished" (grey). These replace the three attest sentences in the trip's notice box (`TripScoringSheet.tsx:134-136`); the rest of that notice (delay, organizer changes, conflicts, corrections) stays.
- When a round has no attesting (attest off, a scorekeeper round, a solo round): there is no red. Green = saved on the server, grey = not entered or not sent yet. A scorekeeper's other players each get a row under the scorekeeper's row, same card.

### Submit Round rule

Submit Round unlocks only when:

1. every hole in play on **my row** is green, and
2. every hole in play on **the attest row** is green (when the round has attesting), and
3. every stat the round asks for is in (unchanged).

Today rule 2 does not exist (`tripCardCheck` in `lib/platform/tripScoring.ts:359-368` says the attest column "never blocks"). It becomes a blocker. In a group of 3 or 5 this is the existing loop (A scores B, B scores C, C scores A); nothing about seating changes.

Edge cases, decided here:

- My player **withdrew**: the attest row is not required.
- My player **already submitted**: their card matched mine at that moment, so the row is green; it must not turn grey because their card is locked.
- A **correction** reopened some holes: only those holes are judged again; the rest stay green.
- Server side: the real check lives in the database function `submit_trip_scorecard` (`supabase/golf_trip_scoring_submission.sql:94-101`), which compares only my card against my attester. `tripScoringServer.ts:312-318` is only a wrapper. Owner decision 2026-12-30: rule 2 IS enforced on the server in this push. Write a new SQL file (do not edit the old one in place; `create or replace` the function in a new file under `supabase/`) that adds the attest-column check with the same edge cases as the phone (withdrew, already submitted, correction holes). The owner runs it. Until it is run, the phone still enforces the rule and the old server check still works; nothing may break if the script is missing.
- Owner decision 2026-12-30: a player whose partner never finishes or never fixes a mismatch CANNOT submit. That is the point of attesting. No new way around it is built. The existing organizer tools stay as they are (End Round Early closes cards as they stand; the organizer can edit any hole), and they are the only way out.

### The hole slider

Each hole chip on the round sheet gets the same three states, taking the worse of the two rows:

- red rim: a disagreement on that hole (either row)
- green: both rows green
- today's "filled" look: saved or entered but not yet agreed
- the existing red square for a skipped hole with missing info stays

### Getting to the Round Summary easily

Today it opens only from the last hole. A **Round Summary** button is shown on every hole, as the smaller second button next to Submit Hole (the same spot it already takes once a card is submitted). Opening it never saves or submits anything. On the last hole the main button stays "Round Summary" and still saves that hole first.

### How it is wired (builder guidance)

- `ScoringSheet` gets one new optional prop, for example `holeStatus?: (personKey: string, hole: number) => "agreed" | "mismatch" | "open"`, and passes it to `RoundSummaryPage` and to the chips. No trip words inside `ScoringSheet`.
- `TripScoringSheet` builds it from what it already has: `seat.attestedForMe`, `seat.attesteeOwn`, `card.holes`, `card.opponentHoles`, the queued ops (`score.ops`, a pending op on a hole means "open"), and `score.connected`. Put the pure rule in `lib/platform/tripScoring.ts` next to `tripCardCheck`, with tests, and make `check.ready` include rule 2.
- Play rounds with attest pairs get the full colours in this push. Play already has both phones' numbers per hole (`SharedRound.attestHoles` plus `holes`, compared both ways in `lib/platform/playAttest.ts:54-70`, used in `mobile/src/app/rounds/[id].tsx:178-192`) and already blocks in both directions; it only needs to feed the same prop. Play has no offline queue yet, so its "not sent yet" grey arrives with Part 5.
- `Scorecard` (`mobile/src/components/trips/TripPlayerCard.tsx:641`) gains optional extra rows and per-box status. It is shared by many screens, so every new prop is optional and the default look is byte-for-byte what it is now.
- `RoundSummaryPage` draws one card: me, then the others as rows, replacing today's one card per person.
- Stale comments to fix while there: `TripScoringSheet.tsx:36` and `tripScoring.ts:356` say an untouched hole stays blank; holes start at par since 2026-12-29.

## Part 2: Starting hole 1, 10 or Shotgun

- Round setup's "Starting Hole" choice becomes three options: **Hole 1**, **Hole 10**, **Shotgun**. Play: `mobile/src/components/setup/RoundSetupTop.tsx:216`. Trips: `mobile/src/components/trips/TripRoundScreen.tsx:425`.
- Tapping **Shotgun** opens a small pop-up with minus, the hole number, plus (1 to 18, wraps), and Done. After Done the Shotgun option shows as selected and reads "Shotgun, Hole 7". The row title reads "18 Holes | Starting Hole 7".
- Shotgun is offered for 18-hole rounds only (as the 1 / 10 choice is today).
- `playOrder` (`lib/platform/personalRound.ts:102`) takes any start hole: start there, play to 18, wrap to 1, end on the hole before the start. Tests for 1, 10, 7 and 18.
- A second any-hole order already exists at `lib/platform/tripPress.ts:43`; end with ONE shared function, not two.
- The database already allows 1 to 18 (`supabase/golf_trip_round_pars.sql:30,96`, `app/api/golf-trips/[tripId]/round-pars/route.ts:69`). The 1-or-10 limits are all TypeScript and all widen to 1 to 18: `lib/platform/savedTripSetup.ts:80`, `lib/platform/tripRoundSave.ts:25`, `lib/platform/roundSetupForm.ts:99,202`, `lib/platform/personalRound.ts:71,104`, `lib/platform/tripScoringServer.ts:84,89`, `mobile/src/components/trips/TripRoundScreen.tsx:93,425`, `mobile/src/components/setup/RoundSetupTop.tsx:171,183,216`. Old saved values stay valid.
- `mobile/src/components/round/RoundSettings.tsx:80,96` special-cases `startHole === 10`: any start hole other than 1 behaves as 10 does there.
- **Trips obey it:** `TripScoringSheet` passes the player's group start hole to `ScoringSheet` (it passes none today).
- **Round versus group (design call):** a group's start hole is never empty (`not null default 1`), so "none saved" cannot be detected. Rule: the round setup choice is copied to every group that has not started (extend `withRoundStartHole`, `tripScoringServer.ts:84,89`, to copy any value 1 to 18, including back to 1). A group that has started keeps its hole. The existing per-group `start-hole` route keeps working, but a later round setup change overwrites groups that have not started.
- In this push a trip round has ONE starting hole for every group, set in round setup. Round setup UI for a true shotgun (each group its own hole) is a follow-up; the storage for it already exists. (Design call flagged to the owner.)
- Every place that shows or uses hole order must use `playOrder`: first open hole, "Round Summary" on the last hole in order, skipped-hole marks, Thru. Balata Press already takes `startHole`.

## Part 3: Public watch page with no clock

- `lib/platform/watchServer.ts` picks a trip's round by date (`today`, UTC). Replace with: **the highest round number that has been started (turned on) or has at least one score; if none, round 1.** No dates, no clock. "Started" counts so that a round's groups and tee times show before its first score instead of yesterday's finished round (design call).
- Remove the `today` parameter from `loadWatch`, `loadEventView` and `viewFor`. No caller passes it (`app/balata-live/[code]/page.tsx:17`, `app/balata-live/[code]/tv/page.tsx:23`, `app/api/watch/[code]/route.ts:9`, `app/api/app/live-events/[kind]/[id]/route.ts:23`). The same function feeds the in-app live view, which changes with it.
- There is no `watchServer` test today: pull the round pick into a pure helper and test that.
- Finding the round must stay cheap (one small query for the latest round with entries, not loading every round's scores). Follow `docs/architecture/scaling.md`.
- The page itself already re-reads every 10 to 15 seconds; no change there.

## Part 4: The 12 failing trip scoring tests

Failing on main today: `lib/platform/tripScoringReadApi.test.mts`, `tripScoringWriteApi.test.mts` (success cases return 500 instead of 200), and the whole files `tripScoringDatabase.test.ts` and `tripWithdrawalsDatabase.test.ts`. They were failing before this work (first noted 2026-12-18).

- Find the cause first (superpowers:systematic-debugging). A likely place: the write route now does more after a save (`app/api/golf-trips/[tripId]/scoring/route.ts:55-73`: signal, pushes, odds) than the test set-up provides.
- If it is the test set-up, fix the tests. If it is a real bug in the route, fix the route and say so plainly in the hand-over.
- The two database test files may need a local database that this machine does not have. If so, report that as "cannot run here" with the reason; do not delete or skip them silently.

## Constraints

- App-first rules (`docs/architecture/app-first.md`); owner UI rules: Spectral font, 16px gutter, no dot separators, "E" for even par, fixed layout with no shifting.
- One scorecard rule: changes only in the shared sheet and scorecard.
- Another session has uncommitted changes in `project_specs.md` and `lib/platform/tripRoundSave.test.ts`. Do not touch the test file; only append to the specs file.
- Every new screen state gets a control in the Building blocks simulators (Play and trip scoring sims): agreed, mismatch, open, shotgun start.
- Nothing has been run on a phone. The owner tests on a phone after the push; tests and the simulator are the check before that.

## Done means

- Unit tests for: the hole status rule, the both-green submit rule (including withdrew / submitted / correction cases), `playOrder` with any start hole, the watch round pick.
- Mobile and root test suites: no new failures; the Part 4 files pass or are reported with a reason.
- `tsc` clean for mobile and root.
- The simulator shows all three colours on the Round Summary and the slider, and a round starting on hole 7.

## Left to the builder

Exact colours and rim versus fill, the look of the Shotgun pop-up (use the app's existing small pop-up style), prop names, where the pure helpers live, and how the latest-round-with-scores query is written.
