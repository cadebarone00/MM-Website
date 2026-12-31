# Predict Settler, Part A (in shadow) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A settler that decides a finished Predict pool from real cards and results instead of the simulation, running beside today's grading and only reporting where the two differ. It pays nothing in this part.

**Architecture:** `lib/platform/predictSettle/`. A pool's key already says what it is about (`roundScore:0:Cam:72.5`, `lowRoundToday:r1`), so the settler is a pure function from a pool and a small "facts" object (who played each round, their real hole scores, whether the round is finished) to the pool's decided chances, a refund, or "not mine to decide". `shadow.ts` runs it over the pools today's code has marked done and lists every difference. Families are added one at a time, each with a cross-check: on an ordinary finished round the settler must equal today's decided chances.

**Tech Stack:** TypeScript, `node:test`, `tsx --test`. Server-side shared code only.

**Spec:** `docs/superpowers/specs/2026-12-30-predict-on-the-engine-design.md` (step 1 and step 2, sections 6 and 8). Order: owner's "safer order": this part changes no odds and no payouts.

**Refinement of the spec's step 1 (builder's call):** the roster of who played is not pushed into the simulation. The simulation gives every player every round by design; dropping a player there is exactly the risky surgery the owner asked to avoid. The roster lives in the settler's facts instead: a finished pool is decided among the players who played. Taking a sat-out player's lines off the screen while a round is still live is a small display filter, done when the settler starts paying (Part C).

## Global Constraints

- Create files only under `lib/platform/predictSettle/`. Do not edit `predictBets.ts`, `predictPools.ts`, `predictPicks.ts`, `predictBookServer.ts` or `predictOddsServer.ts` in this part (Task 5's log line in `predictOddsServer.ts` is the single exception).
- The settler never reads a simulated number. Its inputs are real hole scores and real results only.
- A bet on a number that was not fully played is refunded; a field bet is decided among the players who played all of it (owner 2026-12-30). A pool the settler does not cover, or whose round is not finished, returns `null` (not decided here), never a guess.
- Keys keep players' Predict ids (display names in production). The "@net" / "@gross" versions are not covered in Part A (`null`).
- No commits (the owner commits).

## Review Focus

1. A player id that contains ":" (the key is split on ":").
2. A tie for low or high round among three players: each tied outcome gets an equal share, the rest 0.
3. A line exactly equal to the score (whole-number line): refund, not a win for either side.
4. A round finished with one player's card missing a hole (ended early): that player's score line refunds; Low Round is decided among the complete cards only; if no card is complete it refunds.
5. Shadow must never throw into the odds refresh: any error is caught and logged.

---

### Task 1: Facts and the pool key

**Files:** Create `lib/platform/predictSettle/facts.ts`, `keys.ts`, `keys.test.ts`.

**Interfaces (produces):**
```ts
// facts.ts
export interface SettleRound { finished: boolean; par: number[]; /** Predict player id → their real gross score per hole, card order; null = no score. Only players who PLAYED the round are listed. */ cards: Record<string, (number | null)[]> }
export interface SettleFacts { /** By Predict round index. */ rounds: SettleRound[] }
export type Settled = { chances: number[] } | { refund: true } | null;   // null = not decided here

// keys.ts
export type PoolKey =
  | { kind: "playerLine"; bet: "roundScore" | "frontNine" | "backNine"; round: number; id: string; line: number }
  | { kind: "roundField"; bet: "lowRoundToday" | "highRoundToday"; round: number }
  | null;                                                             // not covered yet (or a "@net" / "@gross" version)
export function parsePoolKey(key: string): PoolKey;
```
- [ ] Tests: `roundScore:0:Cam:72.5`, `frontNine:2:Mary Ann:36.5`, an id with a colon (`roundScore:1:A:B:80.5` → id `A:B`), `lowRoundToday:r1`, `highRoundToday:r0`, a variant (`roundScore@net:0:Cam:72.5` → null), an unknown bet → null, a malformed number → null.
- [ ] Implement; run.

### Task 2: Settle score lines and the round's low / high

**Files:** Create `lib/platform/predictSettle/settle.ts`, `settle.test.ts`.

**Interfaces (produces):** `export function settlePool(pool: { key: string; outcomes: string[]; ids?: string[] }, facts: SettleFacts): Settled`

Rules:
- Round not in facts, or not finished → `null`.
- **Player line** (outcomes `[over, under]`): holes needed = all 18 (`roundScore`), card holes 1 to 9 (`frontNine`), 10 to 18 (`backNine`). Player has no card, or any needed hole is null → refund. Sum above the line → `[1, 0]`; below → `[0, 1]`; equal → refund.
- **Round field** (`ids` = the outcomes' player ids): among players whose card has all 18 holes, the lowest (or highest) total wins; tied players share equally; every other outcome, including players who did not play, gets 0. No complete card → refund.
- [ ] Tests for each rule above and each Review Focus item 2 to 4.
- [ ] Implement; run.

### Task 3: Cross-check against today's grading

**Files:** Create `lib/platform/predictSettle/crossCheck.test.ts`.

- [ ] Build a two-round `TripSetup` like `predictBets.test.ts` (four players, real holes for round 1 for everyone, distinct totals plus one variant with a tie), run `priceTrip(setup, 300, 1)`, take `poolsFor` of every market, and for every pool that is `done` and that `parsePoolKey` covers assert `settlePool(pool, facts)` deep-equals `{ chances: pool.chances }` (within 1e-9). `facts` is built in the test from the same holes. Assert at least 20 pools were compared, so the test cannot pass by covering nothing.
- [ ] If a family disagrees on an ordinary round, the settler's rule is wrong or today's has a convention the plan missed (tie handling is the likely one): fix the settler to match on ordinary rounds and record the convention in `settle.ts`.

### Task 4: Shadow comparison

**Files:** Create `lib/platform/predictSettle/shadow.ts`, `shadow.test.ts`.

**Interfaces (produces):**
```ts
export interface ShadowDiff { key: string; today: number[] | "open"; settler: number[] | "refund" }
/** Every covered pool where the settler and today's grading disagree: decided differently, or decided by one and open in the other. Never throws. */
export function shadowDiffs(pools: { key: string; outcomes: string[]; ids?: string[]; chances: number[]; done?: boolean }[], facts: SettleFacts): ShadowDiff[];
```
- [ ] Tests: no differences on the cross-check trip; a sit-out round (the round finished, one player has no card) lists that player's score lines as `today: "open", settler: "refund"` and Low Round as `today: "open", settler: [...]`; a thrown error inside is swallowed and returns `[]`.
- [ ] Implement; run.

### Task 5 (separate, small): facts from a real trip + one log line

Built after Tasks 1 to 4 are reviewed. `lib/platform/predictSettle/fromTrip.ts`: facts from the results engine's input (each round's submitted own-ball cards by Predict id, `lib/platform/roundState` for finished, the engine's roster for who played). Then in `refreshPredictOdds`, after the odds are saved: `shadowDiffs(...)` inside a try/catch, logged as one line (`predict shadow <tripId>: N differences ...`). No payout, snapshot or stamp changes.

### Later parts (own plans)

- **Part B:** the remaining families (matches, team winner and spreads, points, individual board bets, Head To Head, stat lines and leaders, trip-wide lines, ladders, Hole Bets timing by green holes).
- **Part C:** the settler decides (pays), family by family, after the owner has seen the shadow differences; sat-out players' lines hidden while a round is live.
