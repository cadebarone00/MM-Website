# Golf Box: Always the Most Pressing Golf Thing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Trip Home golf box never goes blank while the trip has golf left: a round whose matches are not picked yet still counts as mine and shows a waiting box, and a finished round hands over to the next round after 60 minutes even when that round is on a later day.

**Architecture:** One pure helper, `lib/platform/golfBox.ts`, already decides what the box shows. We widen its "which rounds are mine" rule and its "move on" rule there, feed it two new facts from `lib/platform/tripHome.ts`, and teach `TripGolfBox.tsx` the waiting box text. No new files except this plan. No SQL.

**Tech Stack:** TypeScript, node:test via `tsx`, React Native (Expo) in `mobile/`.

**Spec:** `project_specs.md` → "Change: Golf box always shows the most pressing golf thing (owner request 2026-12-24)". Read it first, and the section above it ("Trip Home — the golf box at the top").

## Global Constraints

- **Side:** App (`mobile/` Trip Home) plus shared pure logic in `lib/platform`. Nothing player-facing goes on the website.
- Never a "·" between pieces of info. Never the word "crew". Even par is "E".
- Font stays Spectral through the existing `fonts.*` styles; no new styles unless a step names one.
- Maroon Masters gets the same change through the existing `useTripColors()` / `modStyles` path. No Maroon-only code.
- Exact copy: `Matches not selected yet`, `Opens on round day`, `No rounds scheduled yet`, date label like `Thu, Jan 7`.
- `POST_ROUND_MS` stays 60 minutes.
- **Another session has uncommitted edits in these same files** (`golfBox.ts`, `golfBox.test.ts`, `tripHome.ts`, `TripGolfBox.tsx`: "Two rounds in one day", owner 2026-12-24). Work on the files as they are on disk, keep every line of that work, and re-read a file right before editing it.
- **Do not commit.** The owner commits. Leave the work uncommitted when done.
- Tests run from the repo root: `npx tsx --test lib/platform/golfBox.test.ts`. Typecheck: `cd mobile && npm run typecheck`.

## Review Focus

1. A person who is not an accepted player (pending invite, follower): the box must stay on "No rounds scheduled yet", never a waiting box. (Task 1 test "not an accepted player")
2. A round whose date has passed and whose matches were never picked: the box must show the next round, not the stale one. (Task 1 test "a past unpicked round is skipped")
3. A trip with no competition at all: an accepted player still sees their next round, with no competition sections. (Task 1 test "no competition")
4. A finished round where we do not know when the card went in: the box must stay on the result as it does today, not jump away at once. (Task 2 test "no card-in time")
5. The trip's last round, long after 60 minutes: the box stays on its result. (Task 2 test "last round stays")

---

### Task 1: An unpicked round counts as mine (the waiting box data)

**Files:**
- Modify: `lib/platform/golfBox.ts`
- Modify: `lib/platform/tripHome.ts` (the `golf: golfBox({...})` call near line 297 and a helper beside `myTeeTimes`)
- Test: `lib/platform/golfBox.test.ts`

**Interfaces:**
- Produces, on `GolfBoxInput`:
  - `isPlayer?: boolean` — I am an accepted player on the trip.
  - `roundTees?: { round: number; first: string | null; named: boolean }[]` — per round: its first tee time ("HH:mm" or null) and whether any tee group has a player's name in it.
- Produces, on `GolfBoxSection`: the awaiting kind becomes `{ kind: "awaiting"; target: number | null; format: string }` (`format` = the round's team format exactly as `roundCompParts(values, slot.key).team` gives it).
- Produces: `export function golfBoxDateLabel(date: string): string` — `"2027-01-07"` → `"Thu, Jan 7"` (no year, no dots; build the Date at noon local so the day never slips).

- [ ] **Step 1: Write the failing tests** (append to `lib/platform/golfBox.test.ts`; import `golfBoxDateLabel` and `roundCompParts` from `./tripTeeSheet.ts`)

```ts
// Owner 2026-12-24: the box is never blank while the trip has golf left.
const unpicked = { isPlayer: true, myTees: [], matches: [] as GolfMatchPairing[] };

test("matches not picked, no tee times: the round is still mine (waiting box)", () => {
  const box = golfBox(input(unpicked));
  assert.deepEqual([box.state, box.round, box.teeTime], ["today", 2, null]);
  const s = box.sections[0];
  assert.ok(s.kind === "awaiting");
  assert.equal(s.format, roundCompParts(values(), "1-0")!.team);
});

test("waiting box days out: next round with its date", () => {
  const box = golfBox(input({ ...unpicked, today: "2027-04-10", values: values({ compFormats: { "0-0": { format: "Fourball" } } }) }));
  assert.deepEqual([box.state, box.round, box.date], ["next", 1, "2027-04-22"]);
  assert.equal(box.sections[0].kind, "awaiting");
});

test("waiting box borrows the round's first tee time until names are on the sheet", () => {
  assert.equal(golfBox(input({ ...unpicked, roundTees: [{ round: 2, first: "08:00", named: false }] })).teeTime, "08:00");
});

test("not an accepted player: still none", () => {
  assert.equal(golfBox(input({ ...unpicked, isPlayer: false })).state, "none");
});

test("matches picked without me: sitting out, skip to my next round", () => {
  const box = golfBox(input({ ...unpicked, matches: [pairing(2, ["Al Gray", "Cam Latto"], ["Jake Miller", "Ty Smith"])] }));
  assert.deepEqual([box.state, box.round], ["next", 3]);
});

test("tee sheet has names and I am not on it: sitting out", () => {
  const box = golfBox(input({ ...unpicked, roundTees: [{ round: 2, first: "08:00", named: true }] }));
  assert.deepEqual([box.state, box.round], ["next", 3]);
});

test("a past unpicked round is skipped", () => {
  assert.equal(golfBox(input({ ...unpicked, today: "2027-04-24" })).round, 3);
});

test("no competition: my next round, no sections", () => {
  const box = golfBox(input({ ...unpicked, today: "2027-04-10", values: values({ localCompetitionType: { individual: null, team: null }, compFormats: {} }) }));
  assert.deepEqual([box.state, box.round, box.sections], ["next", 1, []]);
});

test("date label", () => {
  assert.equal(golfBoxDateLabel("2027-01-07"), "Thu, Jan 7");
});
```

- [ ] **Step 2: Run to see them fail**

Run: `npx tsx --test lib/platform/golfBox.test.ts`
Expected: the nine new tests FAIL (state "none", missing export); every older test still passes.

- [ ] **Step 3: Implement in `lib/platform/golfBox.ts`**

Add the two input fields, the `format` on the awaiting section (set in `sectionsFor` from `parts.team`), and `golfBoxDateLabel`. The rule itself, inside `golfBox` right before `playing`:

```ts
// Owner 2026-12-24: before a round's matches are picked (and before names are on its tee sheet), every accepted
// player is in it. Once they are picked, the matches (or the tee sheet) decide; not in them = sitting out.
const sheet = (n: number) => input.roundTees?.find((t) => t.round === n);
const picked = (n: number) => board.matches.some((p) => (p.round ?? board.round) === n);
const open = (n: number) => !!input.isPlayer && !picked(n) && !sheet(n)?.named;
```

`playing` gains `|| open(round.number)` as its last test. The returned `teeTime` becomes: my own tee time, else `sheet(round.number)?.first` when `open(round.number)`, else null (the `tee` used for the "Up next at" note follows the same value). If the no-competition test shows `sectionsFor` returning something other than `[]`, fix the test's `values` override to whatever "no competition" really looks like in `roundCompParts`, not the rule.

- [ ] **Step 4: Run the tests**

Run: `npx tsx --test lib/platform/golfBox.test.ts`
Expected: all PASS.

- [ ] **Step 5: Feed the two facts from `lib/platform/tripHome.ts`**

In the `golf: golfBox({...})` call add `isPlayer: accepted.some((m) => m.profileId === viewer.profileId)` and `roundTees: roundTeeTimes(setup, data.setupSnapshot.basis, accepted.map((m) => m.displayName), competitive)`. Add beside `myTeeTimes`:

`function roundTeeTimes(setup: Record<string, unknown>, basis: SetupBasis, names: string[], competitive: boolean): { round: number; first: string | null; named: boolean }[]` — one entry per `tripTeeSheet` slot: `first` = the first group time that is set, `named` = any group has a player; returns `[]` if `tripTeeSheet` throws (same guard as `myTeeTimes`).

- [ ] **Step 6: Run the wider tests**

Run: `npx tsx --test "lib/platform/tripHome*.test.ts" lib/platform/golfBox.test.ts lib/platform/mySnapshot.test.ts`
Expected: all PASS, no TypeScript errors printed.

---

### Task 2: After 60 minutes, move on to the next round even on a later day

**Files:**
- Modify: `lib/platform/golfBox.ts` (the `pick` / `next` lines)
- Test: `lib/platform/golfBox.test.ts`

**Interfaces:**
- Consumes: `cardIn`, `justDone`, `todays`, `playing` already in `golfBox`.
- Produces: no type changes.

- [ ] **Step 1: Write the failing tests**

```ts
// Owner 2026-12-24: a finished round hands over to the next one after 60 minutes, even when that is tomorrow.
const finished = (nowLocal: string, over: Partial<GolfBoxInput> = {}) => golfBox(input({ started: true, matches: [], leaderboard: [row("Cade Barone", "F", "-1")],
  myTees: [{ round: 2, time: "08:00" }, { round: 3, time: "09:00" }],
  moments: { nowMs: Date.parse(nowLocal), myRound: { number: 2, submittedAt: new Date(Date.parse("2027-04-23T12:00:00")).toISOString() }, turnedOn: [2] }, ...over }));

test("finished today, next round tomorrow: holds 60 min, then tomorrow's round", () => {
  const hold = finished("2027-04-23T12:30:00");
  assert.deepEqual([hold.state, hold.round, hold.phase], ["today", 2, "final"]);
  const after = finished("2027-04-23T13:05:00");
  assert.deepEqual([after.state, after.round, after.phase, after.teeTime], ["next", 3, "before", "09:00"]);
});

test("no card-in time: stays on the result (as before)", () => {
  const box = finished("2027-04-23T20:00:00", { moments: undefined });
  assert.deepEqual([box.state, box.round, box.phase], ["today", 2, "final"]);
});

test("last round stays on its result", () => {
  const box = golfBox(input({ today: "2027-04-25", started: true, matches: [], leaderboard: [row("Cade Barone", "F", "-1")], myTees: [{ round: 4, time: "08:00" }],
    match: { round: 4, scoring: "Gross", matches: [], leaderboard: [row("Cade Barone", "F", "-1")], par: Array(18).fill(4), sides: [] } as unknown as GolfMatchPreview,
    moments: { nowMs: Date.parse("2027-04-25T20:00:00"), myRound: { number: 4, submittedAt: new Date(Date.parse("2027-04-25T12:00:00")).toISOString() }, turnedOn: [4] } }));
  assert.deepEqual([box.state, box.round, box.phase], ["today", 4, "final"]);
});
```

- [ ] **Step 2: Run to see the first one fail**

Run: `npx tsx --test lib/platform/golfBox.test.ts`
Expected: "finished today, next round tomorrow" FAILS on the `after` line (still round 2); the other two pass already and must keep passing.

- [ ] **Step 3: Implement**

In `golfBox`, the last fallback of `pick` (today's latest final round) is dropped when all three hold: that round's card-in time is known (`cardIn.has(n)`), it is past the hold (`!justDone(n)`), and `playing` has a round dated after `today`. `next` then picks that later round as it does now. Nothing else in the `pick` chain changes, so live, the 60-minute hold, same-day "Up next" and the other session's two-rounds-a-day work behave as before.

- [ ] **Step 4: Run the tests**

Run: `npx tsx --test lib/platform/golfBox.test.ts`
Expected: all PASS.

---

### Task 3: The waiting box on screen, and its simulator control

**Files:**
- Modify: `mobile/src/components/trips/TripGolfBox.tsx`
- Modify: `mobile/src/app/dev/round-moments.tsx`

**Interfaces:**
- Consumes: `GolfBoxSection` awaiting `format`, `golfBoxDateLabel` (Task 1).

- [ ] **Step 1: Waiting section text in `TripGolfBox.tsx`**

In `Section`, the `awaiting` branch shows, centered, in this order: `section.format` (`styles.text`; skipped when empty), `Matches not selected yet` (`styles.text`, replaces "Awaiting Match Selection"), then the existing `DraftCountdown` when `section.target !== null`.

- [ ] **Step 2: The right side of the head**

In the `!match` head block: with `box.teeTime`, unchanged (TEE TIME, the time, the countdown). With no tee time and `box.state === "next"` and `box.date`: label `DATE`, value `golfBoxDateLabel(box.date)` in `styles.tee`, no countdown. Otherwise unchanged (`TBD`). The `box.state === "none"` block is not touched.

- [ ] **Step 3: Simulator control in `round-moments.tsx`**

Add state `matches: "picked" | "waitingTees" | "waiting"` (default `"picked"`) and a `SimRow` labelled `Match Selection` with items `Picked`, `Not picked, tee times`, `Not picked, no tee times`. `boxFor` takes it: for the two "not picked" values, when the box's phase is "before", `sections` = `[{ kind: "awaiting", target: null, format: "Fourball" }]`, and for `"waiting"` also `teeTime: null`.

- [ ] **Step 4: Typecheck**

Run: `cd mobile && npm run typecheck`
Expected: exits 0 with no errors.

- [ ] **Step 5: Look at it**

Open the Round Moments simulator (`/dev/round-moments`) in Expo, set the clock to Pre-Trip, and flip `Match Selection` through its three values in both looks (Balata, Maroon Masters). Expected: "NEXT UP  ROUND 1", course, then DATE "Thu, Apr 22" or TEE TIME 8:00 with a countdown; under the line "Fourball" and "Matches not selected yet"; faded Start Round with "Opens on round day". If Expo cannot be run in this session, say so in the hand-off instead of claiming it was checked.

- [ ] **Step 6: Wrap up (no commit)**

Run the full check once more: `npx tsx --test lib/platform/golfBox.test.ts lib/platform/mySnapshot.test.ts` and `cd mobile && npm run typecheck`. In `project_specs.md` change the section's heading status to `APPROVED + BUILT 2026-12-24 (uncommitted, not phone-checked); no SQL`, and note whether `tripHome.ts` runs on the server for the app (then it needs a website deploy as well as a new app build).
