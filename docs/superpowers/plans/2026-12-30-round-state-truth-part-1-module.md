# Round State Truth, Part 1 (the shared module) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One pure TypeScript module that gives the single answer to "is a player in / started / done", "is the round started / finished", "is the day finished", "are the trip's rounds complete", "is the competition final", "is the trip past" and "what day is it for this trip".

**Architecture:** New folder `lib/platform/roundState/`. `state.ts` holds pure functions over a small plain "facts" shape. `today.ts` gives the trip's date from a time zone. `fromTrip.ts` turns the shapes the app already loads (`SavedGolfTrip`, `TripRoundScoring[]`, the saved setup values) into facts. Nothing calls the module yet, so this part changes no behaviour.

**Tech Stack:** TypeScript, `node:test` + `node:assert/strict`, run with `tsx --test`.

**Spec:** `docs/superpowers/specs/2026-12-30-round-state-truth-design.md` (sections 2 and 3). Lane rules: `docs/architecture/truths-work-split-2026-12-30.md`.

**Later parts (own plans, not here):** Part 2 switch each caller (spec section 5); Part 3 No Show; Part 4 End Competition. Parts 3 and 4 need SQL and a new app build.

## Global Constraints

- Only create files under `lib/platform/roundState/`. Do not edit any existing file. In particular do not edit Lane 1's files (`lib/platform/tripScoring.ts`, `tripScoringServer.ts`, and the rest of the list in the split file); importing **types and functions** from them is fine.
- Plain TypeScript: no `window`, `document`, React, Next.js or Supabase imports. Relative imports with the `.ts` extension, like the neighbouring files (`import type { X } from "../tripScoring.ts"`).
- No timers and no stored state: every answer is worked out from the facts passed in.
- Dates are `"YYYY-MM-DD"` strings; stamps are ISO strings or `null`.
- Do not commit. The owner commits; stage by file name only if asked.
- Tests live beside the code as `*.test.ts` and run with `npx tsx --test lib/platform/roundState/*.test.ts`.

## Review Focus

1. A seat whose player withdrew (or was marked No Show) in an **earlier** round but who plays and never submits a later round: the later round must still finish. (Task 1 test "a withdrawn player's later card is never waited on".)
2. A round where every seated player is withdrawn: not finished by itself (no players in it), finished once ended early. (Task 1.)
3. A database without per-player Start (`startedAt` absent on the player): the group's start counts, same as today's `playerStarted`. (Task 3 test.)
4. A round added after the competition was ended: `roundsComplete` is false again, `competitionFinal` stays true until reopened; callers must check both. (Task 1 test.)
5. A bad or missing time zone must fall back to Central, never throw, never use UTC. (Task 2 test.)

---

### Task 1: The definitions (`state.ts`)

**Files:**
- Create: `lib/platform/roundState/state.ts`
- Test: `lib/platform/roundState/state.test.ts`

**Interfaces:**
- Produces:

```ts
/** One seat in a round's playing groups. */
export interface SeatFacts { id: string; startedAt: string | null; submittedAt: string | null }
export interface RoundFacts { number: number; date: string | null; deleted?: boolean; endedEarly?: boolean; seats: SeatFacts[] }
export interface TripFacts {
  rounds: RoundFacts[];
  /** Player id → the round number they withdrew (or were marked No Show) in. Out of the competition from that round on. */
  withdrawn: Record<string, number>;
  /** When the organizer ended the competition; null = not ended (or reopened). */
  competitionEndedAt: string | null;
  /** The trip's last day, "YYYY-MM-DD". */
  endDate: string | null;
}

export function playersIn(trip: TripFacts, round: number): SeatFacts[];      // seats minus players withdrawn in this round or earlier; [] for a deleted or unknown round
export function playerStarted(seat: SeatFacts): boolean;                      // startedAt or submittedAt set
export function playerDone(seat: SeatFacts): boolean;                         // submittedAt set
export function waitingOn(trip: TripFacts, round: number): string[];          // ids in the round and not done; [] when ended early
export function roundStarted(trip: TripFacts, round: number): boolean;        // some player in it has started
export function roundFinished(trip: TripFacts, round: number): boolean;       // endedEarly, or (playersIn.length > 0 and all done); false for deleted / unknown
export function roundsOn(trip: TripFacts, date: string): RoundFacts[];        // not deleted, that date, by number
export function dayFinished(trip: TripFacts, date: string): boolean;          // roundsOn.length > 0 and all finished
export function roundsComplete(trip: TripFacts): boolean;                     // at least one non-deleted round and all of them finished
export function competitionFinal(trip: TripFacts): boolean;                   // competitionEndedAt !== null
export function tripPast(trip: TripFacts, today: string): boolean;            // endDate !== null && today > endDate
export function liveRound(trip: TripFacts): number | null;                    // lowest-numbered round started and not finished
export function myRound(trip: TripFacts, date: string, id: string): number | null; // first of that date's rounds I'm in and not done with; all done = the last one I'm in; none = null
```

- [ ] **Step 1: Write the failing tests** in `state.test.ts` (`import { test } from "node:test"; import assert from "node:assert/strict";`). Helpers: `seat(id, started = false, submitted = false)` returning stamps `"2027-01-06T15:00:00Z"` / `null`; `trip(rounds, over = {})` returning `{ rounds, withdrawn: {}, competitionEndedAt: null, endDate: "2027-01-07", ...over }`. One test per line:

```ts
// a sit-out is never waited on
const t1 = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, true), seat("b", true, true)] }]); // "c" has no seat
assert.equal(roundFinished(t1, 1), true);

// a seated no-show is waited on
const t2 = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, true), seat("b")] }]);
assert.equal(roundFinished(t2, 1), false);
assert.deepEqual(waitingOn(t2, 1), ["b"]);

// marking them withdrawn in that round finishes it
assert.equal(roundFinished({ ...t2, withdrawn: { b: 1 } }, 1), true);

// a withdrawn player's later card is never waited on
const t3 = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, true), seat("b", true, true)] },
                 { number: 2, date: "2027-01-07", seats: [seat("a", true, true), seat("b", true, false)] }], { withdrawn: { b: 2 } });
assert.equal(roundFinished(t3, 2), true);
assert.deepEqual(playersIn(t3, 1).map((s) => s.id), ["a", "b"]); // still in the round before they withdrew

// holes in but not submitted is not finished
assert.equal(roundFinished(trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, false)] }]), 1), false);

// ended early finishes a round with cards out, and nobody is waited on
const t4 = trip([{ number: 1, date: "2027-01-06", endedEarly: true, seats: [seat("a", true, false)] }]);
assert.equal(roundFinished(t4, 1), true); assert.deepEqual(waitingOn(t4, 1), []);

// no groups yet: not started, not finished
const t5 = trip([{ number: 1, date: "2027-01-06", seats: [] }]);
assert.equal(roundStarted(t5, 1), false); assert.equal(roundFinished(t5, 1), false);

// every seat withdrawn: not finished until ended early
const t6 = trip([{ number: 1, date: "2027-01-06", seats: [seat("a")] }], { withdrawn: { a: 1 } });
assert.equal(roundFinished(t6, 1), false);

// a deleted round is skipped by everything
const t7 = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, true)] }, { number: 2, date: "2027-01-06", deleted: true, seats: [seat("a")] }]);
assert.equal(dayFinished(t7, "2027-01-06"), true); assert.equal(roundsComplete(t7), true); assert.equal(roundFinished(t7, 2), false);

// two rounds in a day: the day waits for both
const t8 = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, true)] }, { number: 2, date: "2027-01-06", seats: [seat("a", true, false)] }]);
assert.equal(dayFinished(t8, "2027-01-06"), false); assert.equal(liveRound(t8), 2); assert.equal(myRound(t8, "2027-01-06", "a"), 2);

// a day with no rounds is not finished
assert.equal(dayFinished(t8, "2027-01-09"), false);

// myRound: all done stays on the last one; not in any = null
assert.equal(myRound(t7, "2027-01-06", "a"), 1); assert.equal(myRound(t7, "2027-01-06", "zzz"), null);

// a round added after the competition was ended: rounds complete flips back, competition stays final until reopened
const ended = { ...t7, competitionEndedAt: "2027-01-06T23:00:00Z" };
const added = { ...ended, rounds: [...ended.rounds, { number: 3, date: "2027-01-07", seats: [seat("a")] }] };
assert.equal(roundsComplete(ended), true); assert.equal(roundsComplete(added), false); assert.equal(competitionFinal(added), true);

// trip past is by date only, never by results
assert.equal(tripPast(t2, "2027-01-07"), false); assert.equal(tripPast(t2, "2027-01-08"), true); assert.equal(competitionFinal(t2), false);

// a trip with no rounds is not complete
assert.equal(roundsComplete(trip([])), false);
```

- [ ] **Step 2: Run to verify they fail.** `npx tsx --test lib/platform/roundState/state.test.ts` → fails: cannot find module `./state.ts`.
- [ ] **Step 3: Implement `state.ts`** with exactly the exported names and rules in Interfaces. A file-top comment names the spec and says "the one answer; do not add another round-finished rule elsewhere".
- [ ] **Step 4: Run to verify they pass.** Same command → all pass.

### Task 2: The trip's date (`today.ts`)

**Files:**
- Create: `lib/platform/roundState/today.ts`
- Test: `lib/platform/roundState/today.test.ts`

**Interfaces:**
- Consumes: `isTimeZone`, `localNow`, `DEFAULT_TRIP_TIME_ZONE` from `lib/notifications/reminders.ts` (existing; read their signatures there first).
- Produces: `export function tripDate(timeZone: string | null | undefined, now: Date): string` → `"YYYY-MM-DD"` where the trip is; Central when the zone is missing or not a real zone.

- [ ] **Step 1: Write the failing tests:**

```ts
const evening = new Date("2027-01-07T04:30:00Z"); // 8:30 PM Pacific on Jan 6, 10:30 PM Central on Jan 6
assert.equal(tripDate("America/Los_Angeles", evening), "2027-01-06");
assert.equal(tripDate("Pacific/Honolulu", new Date("2027-01-07T09:00:00Z")), "2027-01-06"); // 11 PM Hawaii, already Jan 7 in Central
assert.equal(tripDate("Europe/London", evening), "2027-01-07");
assert.equal(tripDate(null, evening), "2027-01-06");          // Central
assert.equal(tripDate("Not/AZone", evening), "2027-01-06");   // Central, no throw
assert.equal(tripDate(undefined, new Date("2027-01-07T06:30:00Z")), "2027-01-07"); // 12:30 AM Central
```

- [ ] **Step 2: Run to verify they fail.** `npx tsx --test lib/platform/roundState/today.test.ts`
- [ ] **Step 3: Implement `tripDate`** as a thin wrapper over the three existing helpers (do not write a second time zone formatter).
- [ ] **Step 4: Run to verify they pass.**

### Task 3: Facts from what the app already loads (`fromTrip.ts`)

**Files:**
- Create: `lib/platform/roundState/fromTrip.ts`
- Test: `lib/platform/roundState/fromTrip.test.ts`

**Interfaces:**
- Consumes: `TripFacts`, `RoundFacts`, `SeatFacts` (Task 1); types `SavedGolfTrip` (`lib/platform/golfTripCreate.ts`: `trip.end_date`, `rounds[].roundNumber`, `rounds[].playDate`, `withdrawals?: { profileId, round }[]`) and `TripRoundScoring` (`lib/platform/tripScoring.ts`: `roundNumber`, `groups[].players[].{ profileId, submittedAt, startedAt? }`, `groups[].startedAt?`); the existing function `playerStarted(group, profileId)` from `tripScoring.ts`. Read `lib/platform/tripResults/fromTrip.ts:36-52` to see how a round's slot key is found and how `values.endedEarly[slot.key]` is read; use the same slot helper it uses, do not re-derive the key.
- Produces:

```ts
/** `values` = the saved trip setup values (loadSavedTripSetup(...).values). `scoring` = every round that has been loaded; a round missing from it has no seats. */
export function tripFacts(trip: SavedGolfTrip, values: Record<string, unknown>, scoring: TripRoundScoring[]): TripFacts;
```

Rules: `seats` = every player of every group of that round; `submittedAt` straight through; `startedAt` = the player's own stamp when the field is present, else the group's `startedAt` when today's `playerStarted(group, id)` is true, else `null` (so the answer always equals today's `playerStarted`). `withdrawn` from `trip.withdrawals` (`profileId → round`). `deleted` from however `SavedGolfTrip` rounds mark a deleted round (check the type; if rounds deleted in Golf Schedule are simply absent from `trip.rounds`, leave `deleted` unset and say so in a comment). `competitionEndedAt`: read `trip.trip.competition_ended_at` if present, else `null` (the column arrives in Part 4; type it as an optional read without editing `golfTripCreate.ts`). `endDate` = `trip.trip.end_date`.

- [ ] **Step 1: Write the failing tests.** Build the smallest `SavedGolfTrip` / `TripRoundScoring` literals the function reads (cast with `as unknown as SavedGolfTrip`), and assert:

```ts
// seats and stamps come through; a player with per-player Start not pressed is not started
// a database without per-player Start (no startedAt on players): group startedAt set → playerStarted(seat) true; group startedAt null → false
// a round with no loaded scoring → seats []
// trip.withdrawals [{ profileId: "b", round: 2 }] → facts.withdrawn deep-equals { b: 2 }
// values.endedEarly for round 1's slot key → rounds[0].endedEarly === true
// no competition_ended_at on the trip → competitionEndedAt === null
// end to end: roundFinished(tripFacts(...), 1) is true for a fully submitted round and false with one card out
```

- [ ] **Step 2: Run to verify they fail.** `npx tsx --test lib/platform/roundState/fromTrip.test.ts`
- [ ] **Step 3: Implement `tripFacts`.**
- [ ] **Step 4: Run to verify they pass,** then the whole folder plus the type check: `npx tsx --test lib/platform/roundState/*.test.ts` and `npx tsc --noEmit` (root). Both clean. Also run `npx tsx --test lib/platform/roundMoments.test.ts lib/platform/tripResults/*.test.ts` to confirm nothing nearby broke (expected: same results as before this plan; note any that were already failing).

### Task 4: Record it

**Files:**
- Modify (append only): `docs/architecture/truths-work-split-2026-12-30.md` under "Claims": one line, `2026-12-30, Lane 2: lib/platform/roundState/ built (Part 1, no callers yet). Ask Lane 2 before adding any other "round finished / started / today" helper.`

- [ ] **Step 1:** Append the line. No other file changes.
