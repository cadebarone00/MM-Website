# Trip Simulator Timeline (Project 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Trip simulator walks a whole made-up 4-day, 6-round trip — Week before → Day before → every round's Before / Live / After → Day after → Week after — and at every stop the real trip page shows exactly what a real trip would (matches, team score, leaderboard, Start round), with scores enterable on the live round.

**Architecture:** A pure timeline module (`lib/dev/simTimeline.ts`) defines the 22 stops and what each round's status is at a stop. The pure generator `sampleTripPage` builds the whole trip for a stop (setup, every round's scoring, `played`, `netInputs`). The in-app pretend server (`mobile/src/lib/mockTripServer.ts`) serves it like the real API, incl. `?played=skip`, any round's scores, and saving scores. The SIM panel gets a When picker and ◀ / ▶ step buttons.

**Tech Stack:** TypeScript, `node:test` via `tsx --test`, Expo / React Native (`mobile/`).

**Spec:** `docs/superpowers/specs/2026-12-14-trip-results-engine-design.md` → "Project 2 — Trip simulator timeline" (APPROVED 2026-12-14). Project 1 (the scoring engine the page now runs) is merged.

## Global Constraints

- Dev only: nothing here ships to players; the simulator never touches the real database (pretend server answers every call for `SAMPLE_TRIP_ID`; unknown calls answer "Not in the simulator yet").
- Schedule (owner, exact): **Day 1 = Round 1 · Day 2 = Rounds 2 + 3 · Day 3 = Rounds 4 + 5 · Day 4 = Round 6.**
- Stops (owner, exact order): **Week before · Day before · (Day 1 R1 Before, Live, After) · (Day 2 R2 Before, Live, After, R3 Before, Live, After) · (Day 3 R4 …, R5 …) · (Day 4 R6 Before, Live, After) · Day after · Week after** = 22 stops. "Day 1 · Round 1 · Before" = the morning of day 1.
- At a stop: rounds before the picked one are finished (18 holes, every card submitted); the picked round is Before (groups + matches set, nobody started, no scores) / Live (groups part way, at different holes) / After (all 18, submitted, matches final); later rounds unplayed. Match Selection done (matches saved) for every round up to the picked one; later rounds still waiting.
- Formats are mixed so every rule is exercised (spec *call*): R1 Fourball (Match Play, 1 pt) · R2 Singles (Match Play, 1 pt) · R3 Alternate Shot (Match Play, 1 pt) · R4 Singles (**Stroke Play** match, 1 pt) · R5 Fourball (Match Play, **Nassau**, 1 pt, scoring **Both**) · R6 Singles (Match Play, 2 pts). Indi-only trips: every round Stroke Play, no matches. None: no competition.
- Team / Indi / Both / None all follow the same timeline.
- Tee times come from the phone's real clock (spec *call*): picked round's first tee = Before: now + 30 min · Live: now − 2 h · After: now − 5 h; the other round that day is 5 h after (morning) / before (afternoon) the picked one; groups 10 min apart; clamp to the same calendar day (00:00–23:50).
- Golf terms: E, −3, +2. Same picks + seed = same trip.
- Keep everything the simulator already has (Look, Players, View as, Predict, Player Stats, team colors, Island, Liquid Glass, Pretend Apple, buttons, New random trip).

## Review Focus

1. **Afternoon round on a two-round day** (e.g. R3 Live): the pretend page must treat R3 as the live round and R2 as played — the real app's `liveTripRound` picks the *first* round of the day, so the generator must not rely on it → test in Task 2.
2. **Late-night / early-morning clock** (now = 00:20 or 23:40): tee-time clamping keeps every tee time on the stop's calendar day and still ordered → test in Task 1.
3. **Odd player counts / sit-outs** (Players = 2 and 12 with uneven teams is impossible here — teams are even — but Fourball with 2 players can't form 2v2): R1/R5 Fourball with 2 players fall back to Singles for that trip so matches exist → test in Task 2.
4. **Entering a score in the simulator on the live round** then stepping ▶: the step builds a fresh trip (entered scores are not kept) — expected and stated in the SIM panel note; entering must not crash or reach the real server → test in Task 3.
5. **Indi / None at "Live"**: no matches, no team box, leaderboard still moves → test in Task 4.

---

## File Structure

| File | Responsibility |
|---|---|
| `lib/dev/simTimeline.ts` (new) | Schedule, the 22 stops, labels, stepping, round status at a stop, tee-time clock |
| `lib/dev/sampleTripPage.ts` (rewrite) | Whole made-up trip for a stop: setup (formats, matches, teams), every round's scoring, `played`, `netInputs` |
| `mobile/src/lib/mockTripServer.ts` (modify) | `?played=skip`, any round's scores, pretend score saving |
| `mobile/src/app/dev/trip.tsx` (modify) | When picker + ◀ ▶, Players 2, island mapping |
| Callers to update | `lib/platform/tripHome.test.ts`, `lib/dev/sampleTripPage.test.ts`, `mobile/src/lib/sampleMatchSelection.ts` |

Run one test file: `npx tsx --test <file>`. App: `cd mobile && npx tsc --noEmit 2>&1 | grep -v module.css` (expect empty) and `cd mobile && npm test` (only the known failure "every screen is listed in the root layout…").

---

### Task 1: Timeline module

**Files:** Create `lib/dev/simTimeline.ts`, test `lib/dev/simTimeline.test.ts`

**Interfaces — Produces:**
```ts
export type SimPhase = "before" | "live" | "after";
export type SimMoment = { kind: "weekBefore" | "dayBefore" | "dayAfter" | "weekAfter" } | { kind: "round"; round: number; phase: SimPhase };
export const SIM_DAYS = 4;
export const SIM_SCHEDULE: { round: number; day: number; slot: 0 | 1 }[]; // R1 d0 s0, R2 d1 s0, R3 d1 s1, R4 d2 s0, R5 d2 s1, R6 d3 s0
export function simMoments(): SimMoment[];                       // 22, in owner order
export function stepMoment(m: SimMoment, by: 1 | -1): SimMoment; // clamps at both ends
export function momentLabel(m: SimMoment): string;               // "Week before", "Day 2 · Round 3 · Live", "Day after"
export function roundStatus(round: number, m: SimMoment): "final" | "before" | "live" | "unplayed";
export function simCalendar(m: SimMoment, today: string): { start: string; todayDay: number | null }; // trip day 0 date; which trip day is today
export function simTeeTimes(m: SimMoment, nowLocal: string, groups: number): Record<number, string[]>; // round → "HH:mm" per group, only the picked day's rounds
```
- Calendar: Week before → start = today + 7; Day before → today + 1; round stop → start = today − (that round's day); Day after → start = today − 4; Week after → start = today − 10. `todayDay` null outside the trip.
- `roundStatus`: weekBefore/dayBefore → all "unplayed"; dayAfter/weekAfter → all "final"; round stop → earlier "final", picked = phase ("after" → "final"), later "unplayed".

- [ ] **Step 1: Failing tests**
```ts
test("22 stops in the owner's order", () => { const s = simMoments(); assert.equal(s.length, 22); assert.equal(momentLabel(s[0]), "Week before"); assert.equal(momentLabel(s[2]), "Day 1 · Round 1 · Before"); assert.equal(momentLabel(s[11]), "Day 3 · Round 4 · Live"); assert.equal(momentLabel(s[21]), "Week after"); });
test("step clamps at both ends", ...);              // stepMoment(first,-1) = first; stepMoment(last,1) = last
test("round status at Day 2 · Round 3 · Live", ...); // R1,R2 final; R3 live; R4–R6 unplayed
test("calendar", ...);                               // week before: start today+7, todayDay null; R3: start today−1, todayDay 1; day after: start today−4
test("tee times follow the clock and stay on the day", ...); // R2 Before at 10:00 → R2 "10:30","10:40"; R3 "15:30"…; at 23:40 R3 Live clamps ≤ "23:50" and R2 < R3
```
- [ ] **Step 2–4:** fail → implement → pass (`npx tsx --test lib/dev/simTimeline.test.ts`).
- [ ] **Step 5: Commit** — `"Trip simulator: 4-day / 6-round timeline (22 stops)"`

---

### Task 2: The made-up trip for a stop

**Files:** Modify `lib/dev/sampleTripPage.ts`, `lib/dev/sampleTripPage.test.ts`, `lib/platform/tripHome.test.ts` (its `sampleOptions`), `mobile/src/lib/sampleMatchSelection.ts`

**Interfaces:**
- Consumes: Task 1 (`SimMoment`, `SIM_SCHEDULE`, `roundStatus`, `simCalendar`, `simTeeTimes`).
- Produces: `SampleTripOptions` — `state` is REPLACED by `moment: SimMoment`; `sampleTripPage(o): LiveTripPage` now also returns `played: TripRoundScoring[]` (every round with status "final" plus same-day rounds that aren't the picked one but have groups) and `netInputs: Record<number, BoardNetInputs>` (every round that has scoring; seeded handicaps 2–20, rating 72.0, slope 130, strokeIndex `[7,3,15,1,11,9,17,5,13,8,4,16,2,12,10,18,6,14]`, par = the sample PARS). `scoring` = the picked round (any phase) on a round stop, else null. Export `SIM_FORMATS` (the Global Constraints format list) for Task 4.

- [ ] **Step 1: Failing tests** (`sampleTripPage.test.ts`, rewrite the old state-based ones onto moments; keep the Comp Info test)
```ts
test("every stop × competition is a setup the real server accepts", ...);   // validSetup over simMoments() × team/indi/both/none
test("week before: 4 days, 6 rounds on days 1,2,2,3,3,4, nothing played", ...); // savedTrip.rounds day numbers / dates; played [], scoring null
test("Day 1 · Round 1 · Before: groups set, none started, no scores; matches saved for R1 only", ...);
test("Day 2 · Round 3 · Live: R1 + R2 final and submitted in played, R3 live at different holes, matches saved for R1–R3 only", ...);
test("afternoon round is the live one on a two-round day", ...);             // scoring.roundNumber === 3, played has 1 and 2 (Review Focus 1)
test("day after: all 6 rounds final in played, scoring null", ...);
test("shared ball (Alternate Shot) partners enter the same score", ...);     // R3 entries equal within each side
test("2 players: Fourball rounds fall back to Singles so a match exists", ...); // Review Focus 3
test("indi trip: no teeMatches, no teams; none: no competition", ...);
test("same seed, same trip", ...);
```
- [ ] **Step 2:** run → fail.
- [ ] **Step 3: Implement.**
  - Setup per Global Constraints: `dayCount: 4`, `roundsPerDay {0:1,1:2,2:2,3:1}`, slots keyed `"<day>-<slot>"`, courses rotate the existing COURSES, compFormats from the format list (R5 `nassau: true, scoring: "Both"`; R4 `matchType: "Stroke Play"`; R6 `pointsPerMatch: 2`).
  - Teams: even / odd member indices (as today). Groups of 4 = 2 from each team; matches per group by format (Singles 1v1 ×2, Fourball / Alt Shot 2v2 ×1).
  - Match Selection: rounds with status ≠ "unplayed" (and the picked round) get `teeMatches` + `completedMatchDrafts`; later rounds get no `teeMatches` and use the Match Draft method (read `roundMatchChoice` in `lib/platform/matchDraft.ts` for the setup key) so the page shows them waiting.
  - Scores (seeded, `PARS` ±): final = 18 holes, `submittedAt` set; live = group g thru `max(3, 15 − 3g)`, started; before = groups locked, `startedAt: null`, no entries. Shared-ball formats: both partners get the same strokes. Tee times from `simTeeTimes` with `o.now` converted to trip-local `HH:mm`.
  - Update callers: `tripHome.test.ts` sampleOptions → `moment: { kind: "round", round: 2, phase: "live" }` and fix its expectations only where the new schedule changes a number (note each in the report); `sampleMatchSelection.ts` → `moment: { kind: "weekBefore" }`.
- [ ] **Step 4:** `npx tsx --test lib/dev/sampleTripPage.test.ts lib/dev/simTimeline.test.ts lib/platform/tripHome.test.ts` → pass; `cd mobile && npx tsx --test src/lib/mockMatchSelection.test.ts` → pass.
- [ ] **Step 5: Commit** — `"Trip simulator: the made-up trip follows the timeline (6 rounds, mixed formats, every round scored for its moment)"`

---

### Task 3: Pretend server answers like the real one

**Files:** Modify `mobile/src/lib/mockTripServer.ts`; test `mobile/src/lib/mockTripServer.test.ts` (new)

**Interfaces:** Consumes Task 2's page (`played`, `netInputs`, `scoring`). Produces (same paths as the real API):
- `GET /api/app/golf-trips/<id>?played=skip` → page without `played` (keeps `netInputs`); without the param → full page.
- `GET /api/golf-trips/<id>/scoring?round=n` → `{ ok: true, scoring }` for the live round OR any round in `played`; else 404 `{ ok:false, error:"Round not found." }`.
- `POST /api/golf-trips/<id>/scoring` with `{ ops, groupId, scoredProfileId, expectedProfileId }` (parse with `holeOpsFromBody` from `lib/platform/tripScoring.ts`) → apply each op's entry to that group's round (entered by the viewer; replace same scorer/hole/enterer), `{ ok: true, results: ops.map(o => ({ opId: o.opId, status: "applied", version: n })), scoring }`; a group not in the live round → 404 "Round not found.". The legacy `{ entries }` body likewise → `{ ok: true, scoring }`.
- `/round-pars` and `/scoring/start` keep working for the picked round; `/scoring/organizer` edits work on any round in `played` too.
- Live signal: not sent in the simulator (one phone; the scoring sheet already updates its own screen; the real "round changed" signal was built and is tested in Project 1). The spec line "the pretend server … sends the live signal" is covered by this note.

- [ ] **Step 1: Failing tests** (`startMockTrip(sampleTripPage(...))` then `mockReply(path, method, body)`):
```ts
test("played=skip leaves out played rounds but keeps netInputs", ...);
test("any played round's scores can be fetched; unknown round → 404", ...);
test("saving a hole on the live round shows on the next fetch", ...);   // POST ops for hole 16 → GET scoring?round=n has it (Review Focus 4)
test("saving on a finished round's group → 404, real server never asked", ...);
```
- [ ] **Step 2–4:** fail → implement → pass (`cd mobile && npx tsx --test src/lib/mockTripServer.test.ts`).
- [ ] **Step 5: Commit** — `"Trip simulator: pretend server serves every round, played=skip and saving scores"`

---

### Task 4: SIM panel — When picker

**Files:** Modify `mobile/src/app/dev/trip.tsx`

- Replace the "Trip" row with: **When** (Week before · Day before · Trip · Day after · Week after); when Trip → **Day** (1–4) · **Round** (only that day's rounds) · **Moment** (Before · Live · After). Changing Day picks that day's first round, keeping Moment.
- Two buttons: **◀ Earlier** / **Later ▶** (`stepMoment`), and one caption line with `momentLabel(moment)`.
- Players row gains **2** (`[2, 4, 8, 12, 16, 24, 32]`).
- The drawn island / real Live Activity: map the stop to the Golf tab sample state — Week/Day before & round Before → "scheduled", Live → "live", After → "roundEnd", Day/Week after → "complete".
- Note line under the picker: "Scores you enter are kept until you change a pick."
- Default stop: Day 2 · Round 3 · Live.

- [ ] **Step 1:** implement.
- [ ] **Step 2:** `cd mobile && npx tsc --noEmit 2>&1 | grep -v module.css` → empty; `cd mobile && npm test` → only the known failure.
- [ ] **Step 3: Commit** — `"Trip simulator: When picker (week before → week after), step buttons, 2 players"`

---

### Task 5: Walk the whole trip (consistency check)

**Files:** Create `lib/dev/simTimelineWalk.test.ts`

- [ ] **Step 1: Write tests** that run `tripHomeView(sampleTripPage({...moment}), …)` over all 22 stops for team / indi / both / none and assert:
```ts
test("never throws, every stop, every competition", ...);
test("finished matches never go down and team points won never go down from stop to stop", ...);
test("after Round N · After, every match of rounds 1..N is final", ...);
test("a live stop has at least one match in progress (team / both)", ...);
test("indi / none at Live: no matches, no team score; leaderboard thru moves", ...); // Review Focus 5
test("day after: available points = every round's points (TO WIN fixed for the whole trip)", ...);
```
- [ ] **Step 2:** run; any failure is a real bug in Task 2 or the engine — fix it in the owning file (note it in the report).
- [ ] **Step 3: Commit** — `"Trip simulator: walk all 22 stops and check the trip adds up"`

---

### Task 6: Spec bookkeeping

- [ ] Mark Project 2 BUILT in `docs/superpowers/specs/2026-12-14-trip-results-engine-design.md` (as-built bullet like Project 1's) and the pointer line in `project_specs.md` ("Trip simulator timeline …").
- [ ] Commit — `"Trip simulator timeline: spec status"`
