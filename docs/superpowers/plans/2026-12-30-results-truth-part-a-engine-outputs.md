# Results Truth, Part A (the engine's new outputs) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The trip results engine outputs everything a results screen needs: each match hole by hole with its players' rows, team points by round, TO WIN / RETAIN, points per player, a ranking function, who is in each round, and whether its answer is whole.

**Architecture:** Additions to `lib/platform/tripResults/`. The engine already walks each match hole by hole (`matches.ts` `diffs`) and throws the walk away; this keeps it. The walk itself moves into one pure function that takes plain scores, so surfaces whose data never goes through the engine can reach the same rule later (Part B). No existing output changes value; nothing reads the new outputs yet.

**Tech Stack:** TypeScript, `node:test`, `tsx --test`.

**Spec:** `docs/superpowers/specs/2026-12-30-results-truth-design.md` section 5 Part A and section 8.

## Global Constraints

- Edit only files in `lib/platform/tripResults/`. Test fixtures that build a `MatchResult` by hand elsewhere (only `teamScore.test.ts` today) are updated to the new required fields.
- Every existing engine test passes with its assertions unchanged: `npx tsx --test lib/platform/tripResults/*.test.ts lib/platform/tripEndToEnd.test.ts lib/platform/tripRecords/*.test.ts`.
- Plain TypeScript, relative imports with `.ts`. No commits (the owner commits).
- Points per player (owner 2026-12-30): each player in a match gets that match's real points for their side.
- TO WIN = points available ÷ 2 + ½; RETAIN = points available ÷ 2 (the formulas the Golf tab and the board use today).

## Review Focus

1. A match that starts on hole 10: `order` starts at 10, and `holes` stays in card order 1 to 18 with `lead` following play order.
2. A hole one partner has not scored yet in fourball: not counted, and no hole after it in play order is counted, even if scored.
3. A match decided early (4&3): the holes played after it are in `holes` with scores but `won: null`.
4. "Both" rounds: the gross and net results of one match carry different `holes` and different `players[].strokes`.
5. A forfeit with nine holes played: `decidedBy: "forfeit"`, the nine played holes still listed, points from the forfeit.

---

### Task 1: Hole by hole for every match

**Files:**
- Create: `lib/platform/tripResults/walk.ts`, `lib/platform/tripResults/walk.test.ts`
- Modify: `lib/platform/tripResults/types.ts`, `matches.ts`, `index.ts` (`decided`), `teamScore.test.ts` (fixture)
- Test: `lib/platform/tripResults/matches.test.ts` (append)

**Interfaces (produces):**

```ts
// walk.ts: THE one rule for turning two sides' hole scores into holes won and a lead.
export interface Walk { counted: { hole: number; diff: number; lead: number }[]; lead: number }
/** a / b: each side's counted score per hole in card order (index 0 = hole 1), null = no score yet. order: hole numbers in the order played.
 *  stroke: diff = strokes saved by side a; else +1 / 0 / -1. closeOut: stop once the lead is bigger than the holes left (match play without Nassau).
 *  Stops at the first hole either side has no score for. */
export function walkHoles(a: (number | null)[], b: (number | null)[], order: number[], opts: { stroke: boolean; closeOut: boolean }): Walk;
export function playOrder(startHole: number | undefined, holes?: number): number[];   // 1..18 starting at startHole (bad / missing = 1)
/** Best ball of a side: null until every player has a score on the hole. `strokes[i]` = player i's strokes received per hole. */
export function bestBall(players: (number | null)[][], strokes?: (number[] | null)[]): (number | null)[];

// types.ts
export interface MatchHole { hole: number; par: number; a: number | null; b: number | null; won: -1 | 0 | 1 | null; lead: number | null }
export interface MatchPlayerRow { id: string; side: Side; gross: (number | null)[]; strokes: number[] | null }
export type DecidedBy = "holes" | "endedEarly" | "forfeit" | "nullified" | "press";
// MatchResult gains (all required):
//   holes: MatchHole[]            all holes in card order; won / lead null where the hole is not counted
//   order: number[]               hole numbers in the order played
//   players: MatchPlayerRow[]     side a's players then side b's; strokes = what this result gave them (null in gross and in shared-ball net)
//   decidedBy: DecidedBy
```

Rules: `matchResult` computes both sides' scores for all 18 holes with its existing `sideScore`, calls `walkHoles` (stroke = stroke-play match; closeOut = match play and not Nassau), and derives `lead` / `thru` from the walk exactly as today. `won` = sign of the hole's diff. Press matches: `holes` from `walkHoles` over best-ball scores (net strokes when the result is net) with `closeOut: false`; `decidedBy: "press"`; lead / text / points unchanged. `decidedBy`: `"endedEarly"` when `rules.endedEarly`, else `"holes"`; `decided()` in `index.ts` sets `"nullified"` for Nullified and `"forfeit"` otherwise.

- [ ] **Step 1: Write failing tests.** `walk.test.ts`: `playOrder(10)` starts `[10, 11, ..., 18, 1, ..., 9]`, `playOrder(undefined)` and `playOrder(99)` start at 1; `walkHoles` stops at the first null in play order; closeOut stops after a 10-hole lead with 8 left and not without closeOut; stroke diffs are strokes; `bestBall` is null until both partners score and applies strokes. Append to `matches.test.ts`, using `card()` and `rules()` from `fixtures.test-helpers.ts`: (a) singles, A wins holes 1 to 10: `holes.length === 18`, `holes[0]` is `{ hole: 1, won: 1, lead: 1 }`, `holes[9].lead === 10`, `holes[10].won === null` with its scores still present, `decidedBy === "holes"`, and for every finished non-Press result in this file `holes.filter(h => h.won !== null).length === thru` and the last counted lead `=== lead`; (b) start hole 10: `order[0] === 10`, `holes[9].lead` is the lead after the first hole played; (c) fourball with one partner missing hole 3: holes 3 to 18 not counted; (d) net singles: `players[0].strokes` equals the strokes passed in and `holes[n].a` is net; the gross result of the same match has `strokes: null`; (e) scramble net: `players[].strokes === null`; (f) stroke-play match: `won` is the sign and `lead` the running strokes; (g) Press match: `decidedBy === "press"`, 18 holes listed; (h) ended early after 9: `decidedBy === "endedEarly"`, 9 counted.
- [ ] **Step 2: Run, verify they fail.** `npx tsx --test lib/platform/tripResults/walk.test.ts lib/platform/tripResults/matches.test.ts`
- [ ] **Step 3: Implement** `walk.ts`, the type additions, `matchResult` / `pressMatchResult`, `decided`; update the `teamScore.test.ts` fixture.
- [ ] **Step 4: Run** the Global Constraints command: all pass.

### Task 2: Team points by round, TO WIN / RETAIN, points per player

**Files:**
- Modify: `lib/platform/tripResults/teamScore.ts`, `index.ts`
- Create: `lib/platform/tripResults/playerPoints.ts`, `playerPoints.test.ts`
- Test: `teamScore.test.ts`, `index.test.ts` (append)

**Interfaces (produces):**

```ts
// TeamScore gains:
//   byRound: { round: number; won: [number, number]; projected: [number, number] }[]   points trips: every competition round with a result, in round order; strokes trips: []
//   toWin: number | null; retain: number | null                                        points trips: available / 2 + 0.5 and available / 2; else null
export function dayPoints(team: TeamScore, rounds: number[]): [number, number] | null;  // sum of byRound.won for those rounds; null when none of them is in byRound

// playerPoints.ts
export interface PlayerRecord { played: number; won: number; lost: number; halved: number; points: number }
/** Finished matches only, in the mode that decides points (teamPointsScore's rule). Each player on a side gets that side's match points. A nullified match is not played. */
export function playerRecords(matches: MatchResult[], rounds: RoundRules[]): Record<string, PlayerRecord>;
// TripResults gains: players: Record<string, PlayerRecord>
```

The "which mode decides" rule is used by `teamPointsScore`, `playerRecords` and `tripRecords/fromLive.ts`; export it once from `teamScore.ts` as `decidingMatches(matches, rounds): MatchResult[]` and have `teamPointsScore` use it (no change in its results).

- [ ] **Step 1: Write failing tests.** `byRound`: two rounds, Nassau in round 2: each round's won and projected; their sums equal `won` / `projected`; a Counting Scores round appears with its points. `toWin` / `retain` for 16 available = 8.5 / 8. `dayPoints(team, [1, 2])` sums; `dayPoints(team, [9])` is null. `playerRecords`: a 2-point fourball win gives both partners `points: 2, won: 1`; a halved 1-point singles gives each ½ and `halved: 1`; Nassau 1-point match won front, lost back, won overall gives the winner side 1.5 and the loser 0.5 (default split ½, ½, 1), `won: 1` for the overall winner; a nullified match adds nothing; a "Both" round counts the net result only; an unfinished match adds nothing.
- [ ] **Step 2: Run, verify they fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the Global Constraints command.

### Task 3: One ranking function

**Files:**
- Modify: `lib/platform/tripResults/individual.ts`
- Test: `individual.test.ts` (append)

**Interfaces (produces):**

```ts
/** The rows in board order with their place labels for this view. Same rules individualBoard uses today: ranked rows first ("1", "T2"), then
 *  in-contention rows with no score ("—"), then Not in Contention (""), then withdrawn ("WD"). Ties keep the order given. */
export function rankIndividual(rows: IndividualRow[], view: { net?: boolean; stableford?: boolean; today?: boolean }): IndividualRow[];
```
`individualBoard` ends by calling `rankIndividual(rows, { stableford: kind === "Stableford" })`, so its output is unchanged. Stableford ranks most points first; otherwise lowest to par (net / today pick the column).

- [ ] **Step 1: Write failing tests:** the default view equals today's `individualBoard` order and positions on an existing fixture; `{ net: true }` re-ranks by `net` with "T" for ties; `{ today: true }` ranks by `todayGross` and gives "—" to a row with no score today; WD and Not in Contention rows keep their place at the bottom in every view; the input array is not changed.
- [ ] **Step 2: Run, verify they fail.** **Step 3: Implement.** **Step 4: Run** the Global Constraints command.

### Task 4: Who is in each round, and "is this answer whole?"

**Files:**
- Create: `lib/platform/tripResults/roster.ts`, `roster.test.ts`
- Modify: `lib/platform/tripResults/index.ts`

**Interfaces (produces):**

```ts
export type RoundPart = "playing" | "sittingOut" | "withdrawn";
/** For every round that has scoring loaded: each trip player's part in it. A seat in one of the round's groups = playing; no seat = sitting out;
 *  withdrawn in that round or an earlier one = withdrawn, seat or not (the same "from that round on" rule as lib/platform/roundState). */
export function roundRoster(players: string[], scores: Record<number, TripRoundScoring>, withdrawn?: Record<string, { round: number }>): Record<number, Record<string, RoundPart>>;
// ResultsInput gains: notLoaded?: number[]      rounds that were played but whose scores could not be read
// TripResults gains:  roster: Record<number, Record<string, RoundPart>>;  incomplete: string[];  complete: boolean
```
`incomplete` reasons, one string each: `round <n>: scores not loaded` for each `notLoaded`; `round <n>: net not possible, played gross` when a round set to Net or Both produced a gross-only result for a match. `complete = incomplete.length === 0`.

- [ ] **Step 1: Write failing tests** for the three parts, a withdrawal in round 2 (playing in round 1, withdrawn in 2 and 3), a round with no scoring (absent from the roster), `notLoaded`, and a Net round where one player has no strokes.
- [ ] **Step 2: Run, verify they fail.** **Step 3: Implement.** **Step 4: Run** the Global Constraints command plus `npx tsc --noEmit` (no error outside `.next/` and `scripts/scenery/`).

### Not in this plan

Spec Part A item 7 (`tripResultsForTrip`, the one server reader) moves to Part C's plan, where its callers are: it is a database loader with no caller yet, so it would ship untested.
