# One strokes answer and one pars reader (2026-12-30)

**Side:** Server + shared logic (`lib/`). No new screens. No SQL.

**Status:** APPROVED by the owner 2026-12-30 ("go"). Built, uncommitted: the module; Counting Scores, team strokes and Pairs; trip skins; the results engine's inputs (a player with no handicap plays as a 0; a tee with no rating or slope still plays net off the handicap index). LEFT: trip games on the phone (done with money games, Lane 3 item 3, because the game scorer takes a handicap number, not strokes); the made-up par 72 in Lane 2's files (`tripResults/types.ts`, `predictFromSaved.ts`, `predictFromPreview.ts`) and in `tournamentToGolfTrip.ts`; Pairs on a course with no hole handicaps plays gross even for stroke totals; the organizer warning for 'no handicap' and 'no hole handicaps' is not wired into the 'round is not set up' push yet.

**Lane:** 3, item 2 of `docs/architecture/truths-work-split-2026-12-30.md`. Findings are in section 4 of `docs/architecture/truths-audit-2026-12-30.md` ("Shared inputs").

## Why

Every net result leans on two inputs: **which holes a player gets a stroke on**, and **the pars for the round**. The trip results engine gets both right. Four other places work them out again, differently:

| Where | What it does today | What goes wrong |
|---|---|---|
| Counting Scores and team strokes (`countingScoresServer.ts:18`) | No course rating or slope, no hole handicaps, today's handicap | A 10 handicap gets strokes on holes 1 to 10 in order, not on the 10 hardest holes. The handicap can change after the round is over. |
| Pairs (`pairsStandings*.ts`) | Uses the same function | Same |
| Trip skins (`tripSkins.ts:36`) | Same, and treats every hole as a par 4 when pars are missing | Same, on a made-up course |
| Trip games on the phone (`tripGames.ts:71`) | Handicap comes from a field that is set to 0 for saved trips | Net trip games give nobody any strokes |

Pars: the same made-up par 72 course is typed into six files, so a round with no pars is scored against a course that does not exist, while Records and Stats refuse the same round.

"No handicap" means three different things: no strokes (Predict), the whole match goes gross (results engine), 18 strokes (the old match calculator).

## What gets built

One new folder, `lib/platform/roundInputs/`, plain TypeScript.

1. **`roundInputs(trip, round)`** answers, for one trip round, the only two questions any calculator may ask:
   - **The pars:** the round's 18 pars from the course scorecard, or "none yet". Never a made-up course.
   - **The strokes:** for each player, the strokes they get on each hole. Built the way the results engine builds them today: the player's handicap **as of the round's date** (so a finished match never changes later), the tee's rating and slope, and the course's hole handicaps (hardest hole first).
2. **The server loads it once per round** (it is today's `boardTripNetServer.ts`, which already feeds the engine) and hands the same answer to everything.
3. **Callers stop working strokes out:** Counting Scores, team strokes, Pairs, trip skins and trip games receive the strokes and pars and only use them. Their own handicap code is deleted in the same change.
4. **The six typed-in par 72 courses and the "every hole is a par 4" fallbacks are deleted.** A calculator with no pars follows the one rule below.

## Rules (one answer each)

**Owner decisions, 2026-12-30:**

| # | Question | Decided |
|---|---|---|
| H1 | A player in a net round has no handicap | **They get no strokes (they play as a 0)**, and the organizer gets the existing "round is not set up" warning naming them, the night before and an hour before. The match stays net for everyone else. |
| H2 | A round has no pars | **It should not happen: only a course with every par and yardage filled in is playable.** So the calculators have no fallback at all: if pars are somehow missing, nothing that needs par is worked out and it is treated as a setup fault, never scored against a made-up course. Follow-up (its own small spec, touches round setup and the course library): a course without its full scorecard cannot be picked for a round. Today a hand-typed course can be saved with the note "Set this round's pars in the app", which this rule ends. |
| H3 | The course has no hole handicaps | **Net totals still work** (gross minus the player's course handicap). **Net match play and net skins play gross for that round**, and the organizer is warned. Strokes are never handed out in hole order 1, 2, 3. |

**Builder's calls (say so if you want any changed):**

- The handicap for a round is the one the player had on that round's date. This is already the engine's rule (Ruling R9).
- Strokes are always 100% of the course handicap for trip results, as today. A game's own allowance setting (in Play) is untouched.
- A plus handicap gives strokes back on the easiest holes, as today.

## Order of work

Each step starts with a test that shows two places disagreeing today. If the test cannot make them disagree, the finding is dropped and noted in the audit file.

1. The module and its tests (new files only), plus proof tests: Counting Scores, skins and a trip game against the results engine on the same round.
2. Counting Scores and team strokes move over. Then Pairs.
3. Trip skins moves over.
4. Trip games move over (the phone gets the strokes from the server with the round, it no longer works them out).
5. Delete the six made-up par 72 courses and the par-4 fallbacks. Each caller gets the H2 behaviour.
6. One meaning for "no handicap" everywhere (H1), including the old match calculator if Lane 2 has not removed it by then.

Steps 2 to 4 change net results players see on a net round. Gross rounds are untouched.

## Where this touches the other lanes

- `boardTripNetServer.ts` and `tripResults/fromTrip.ts` feed the engine. Lane 3 owns the strokes and pars reading inside them (split file, "Where the lanes touch"); Lane 2 owns the rest of `tripResults/`.
- Predict loads its own copy of handicaps and hole handicaps (audit O5). Lane 2 repoints it at `roundInputs` once it exists.
- Moving Counting Scores and Pairs fully onto the results engine (R8, R9) is done with Lane 2, after this.

## Not in this spec

Money games (Lane 3 item 3), Play / league / tourney strokes (one truth each already), the handicap index calculation itself, and any new screen for setting a trip handicap.

## Done means

- One proof test per row of the table above that failed before and passes after.
- No file outside `lib/platform/roundInputs/` and the results engine works out a trip player's strokes (checked by search for `courseHandicap(` and `strokesReceived(` in trip code).
- No made-up par course left in the code (checked by search).
- Root and mobile tests show no new failures; `tsc` clean for both.
