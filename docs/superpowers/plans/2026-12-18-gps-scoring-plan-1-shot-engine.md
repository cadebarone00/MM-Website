# GPS Scoring, Plan 1 of 4: Shot Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The shared, pure code that turns dropped shots into a lie, a distance, a hole score and the existing scorecard fields, with tests. No screens, no database, no routes.

**Architecture:** One new folder, `lib/platform/golfGps/shots/`, imported by the app and the server alike (the way `lib/platform/liveSignals.ts` is). Everything is pure functions over `{ lat, lng }` points and the existing `CourseMapFeature` shapes. Geometry is done by projecting to local meters around the point being tested, so it is accurate over a golf hole and needs no new dependency.

**Tech Stack:** TypeScript, `node:test` + `node:assert/strict` run through `tsx` (the repo's existing test setup). No new packages.

**Spec:** `docs/superpowers/specs/2026-12-18-gps-scoring-design.md` (sections 5.4 to 5.7, 6, 7). Read it before starting.

**The four plans (each ships working, tested software):**
1. **Shot engine** (this plan).
2. Tee and pin markers: SQL, routes, first-save-wins, signal, pushes, HQ "GPS scoring ready" switch.
3. App map and shot dropping for Play rounds, hole rundown, saving shots.
4. Trip rounds, trip settings, pin setters, Require GPS scoring (no organizer override: owner decision, spec section 12).

Plans 2 to 4 are written after this one is built, because they consume the exact names below.

## Global Constraints

- **Side:** Server/shared code only in this plan. No file under `mobile/`, `app/` or `components/` changes.
- Coordinates are WGS84. Points are `GolfCoordinate` `{ lat, lng }` (from `lib/platform/golfGps/domain`). Shape geometry is GeoJSON `[lng, lat]` (`Position` from `courseMap/features.ts`). Convert with the existing `toCoordinate` / `toPosition`.
- Distances are meters inside the code; yards on screen everywhere except on the green, which is feet. The fringe is yards.
- Fringe = within `FRINGE_YARDS = 1.5` of a green's outline, outside the green. Rough = on the hole and inside no other shape.
- A shot from the fringe is never a putt. A putt is a shot that starts on the green.
- The card fields are not changed: `PlayerRoundHole` and `HolePenalties` in `lib/platform/playerRounds.ts` stay exactly as they are.
- The shot record must accept `club`, `flight`, `shape`, `curveYards`, `miss` later without a redesign. This plan defines them as optional fields and never reads them.
- Golf wording: even par is E; never join UI text with "·".
- Run one test file with `npx tsx --test <path>`; run everything with `npm test`.
- The working tree holds other agents' uncommitted work. Stage only the files a task names. The owner commits; ask before running any `git commit`.

## Review Focus

1. A dot exactly on a shape's edge, or on the line two shapes share: it must get one lie, the same one every time, never crash.
2. A green drawn as a `MultiPolygon` or with an inner ring (a bunker cut out of it): a dot in the cut-out is not on the green.
3. A hole with no fairway shape or no hole line (a par 3, or a half-drawn hole): fairway result is `null`, nothing throws.
4. A hole ended by Picked up / Conceded with zero or one shot dropped: strokes come from the typed number, stats that cannot be known are `null`.
5. Stacked penalties on one hole (water, then lost ball): every penalty stroke is in the score, and both card flags can be set.

Each has a test in the task that owns the code (Tasks 2, 2, 3, 3, 3).

---

### Task 1: Shot model, strokes and pin distance

**Files:**
- Create: `lib/platform/golfGps/shots/model.ts`
- Test: `lib/platform/golfGps/shots/model.test.ts`

**Interfaces:**
- Consumes: `GolfCoordinate` from `../domain`; `distanceMeters` from `../distance`.
- Produces:

```ts
export const FRINGE_YARDS = 1.5;
export type Lie = "tee" | "fairway" | "rough" | "fringe" | "green" | "sand" | "water" | "penalty_area" | "out_of_bounds";
export type HoleEnding = "holed" | "picked_up";
export interface Shot {
  /** Where the ball stopped. null = lost ball (no spot). */
  end: GolfCoordinate | null;
  /** What `end` is on. null with a lost ball. "green" only after the player answered "Putting? Yes". */
  lie: Lie | null;
  /** The mapped kind under the dot when it adds detail to the lie (trees, bushes). */
  surface?: "trees" | "bushes";
  /** Penalty strokes added by this shot (water, penalty area, out of bounds, lost). */
  penalty?: 1 | 2;
  /** Lost / OB: the next shot is played again from where this one started. */
  replay?: boolean;
  /** After a water or penalty-area drop: where the NEXT shot is played from, when it is not `end`. */
  drop?: GolfCoordinate;
  /** The ball went in (the player tapped the pin). `end` equals the pin. */
  holed?: boolean;
  // Projects 2 and 3. Never read in this project.
  club?: string;
  flight?: "low" | "stock" | "high";
  shape?: "straight" | "fade" | "draw";
  curveYards?: number;
  miss?: "low" | "high";
}
export interface HoleShots {
  hole: number;
  /** The marker spots these shots were placed against, copied in. */
  tee: GolfCoordinate;
  pin: GolfCoordinate;
  shots: Shot[];
  ending: HoleEnding | null;
  /** Picked up / Conceded only: the score the player typed in the rundown. */
  typedStrokes?: number;
}
/** Where shot `index` (0-based) was played from, and the lie there. */
export function shotStart(hole: HoleShots, index: number): { point: GolfCoordinate; lie: Lie };
/** Shots dropped plus every penalty stroke. */
export function strokesFromShots(shots: Shot[]): number;
/** Whole yards, or whole feet when `onGreen`. */
export function pinDistance(point: GolfCoordinate, pin: GolfCoordinate, onGreen: boolean): { value: number; unit: "yd" | "ft" };
```

- [ ] **Step 1: Write the failing tests** in `model.test.ts` (use `offsetByYards` from `../distance` to build points, as `courseMap/features.test.ts` does):

```ts
const TEE = { lat: 33.8, lng: -116.4 };
const at = (north: number, east: number) => offsetByYards(TEE, north, east);
const PIN = at(350, 0);

test("strokes are shots plus penalty strokes", () => {
  assert.equal(strokesFromShots([{ end: at(240, 0), lie: "fairway" }, { end: at(340, 20), lie: "water", penalty: 1 }, { end: PIN, lie: "green", holed: true }]), 4);
  assert.equal(strokesFromShots([]), 0);
});
test("pin distance is whole yards off the green and whole feet on it", () => {
  assert.deepEqual(pinDistance(at(262, 0), PIN, false), { value: 88, unit: "yd" });
  assert.deepEqual(pinDistance(at(348, 0), PIN, true), { value: 6, unit: "ft" });
});
test("shot 1 starts on the tee marker; each next shot starts where the last one stopped", () => {
  const hole: HoleShots = { hole: 1, tee: TEE, pin: PIN, ending: null, shots: [{ end: at(240, 0), lie: "fairway" }, { end: at(345, 0), lie: "green" }] };
  assert.deepEqual(shotStart(hole, 0), { point: TEE, lie: "tee" });
  assert.deepEqual(shotStart(hole, 1), { point: at(240, 0), lie: "fairway" });
});
test("after Lost / OB the next shot starts where that shot started", () => {
  const hole: HoleShots = { hole: 1, tee: TEE, pin: PIN, ending: null, shots: [{ end: null, lie: null, penalty: 1, replay: true }, { end: at(240, 0), lie: "fairway" }] };
  assert.deepEqual(shotStart(hole, 1), { point: TEE, lie: "tee" });
});
test("after a water drop the next shot starts at the drop spot, in the rough", () => {
  const hole: HoleShots = { hole: 1, tee: TEE, pin: PIN, ending: null, shots: [{ end: at(200, 30), lie: "water", penalty: 1, drop: at(190, 20) }, { end: at(340, 0), lie: "fairway" }] };
  assert.deepEqual(shotStart(hole, 1), { point: at(190, 20), lie: "rough" });
});
```

- [ ] **Step 2: Run** `npx tsx --test lib/platform/golfGps/shots/model.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `model.ts`** with the exports above. `shotStart` walks back through `replay` shots (two lost balls in a row still start at the same spot). A drop spot's lie is `"rough"` (the app may re-read it with `lieAt` in Plan 3). Yards = meters / 0.9144, feet = meters / 0.3048, both `Math.round`.
- [ ] **Step 4: Run the test file.** Expected: PASS, 5 tests.
- [ ] **Step 5: Stage** `lib/platform/golfGps/shots/model.ts lib/platform/golfGps/shots/model.test.ts`. Commit message when the owner says so: `GPS scoring: shot model, strokes and pin distance`.

---

### Task 2: What is this spot on? (`lieAt`)

**Files:**
- Create: `lib/platform/golfGps/shots/lie.ts`
- Test: `lib/platform/golfGps/shots/lie.test.ts`

**Interfaces:**
- Consumes: `Lie`, `FRINGE_YARDS` from `./model`; `CourseMapFeature`, `Position` from `../courseMap/features`; `GolfCoordinate` from `../domain`.
- Produces:

```ts
/** `features` = one hole's shapes (HoleView.features, which already includes whole-course shapes). */
export function lieAt(point: GolfCoordinate, features: CourseMapFeature[]): { lie: Lie; surface?: "trees" | "bushes" };
/** True inside the outline and outside every inner ring. Polygon and MultiPolygon only; other geometry is false. */
export function insideFeature(point: GolfCoordinate, feature: CourseMapFeature): boolean;
/** Meters from the point to the nearest edge of the feature's outline(s). */
export function metersToOutline(point: GolfCoordinate, feature: CourseMapFeature): number;
```

Order when shapes overlap, first match wins: `out_of_bounds` polygon, outside a `course_boundary` polygon (when the hole has one) → `"out_of_bounds"`; `water` → `"water"`; `penalty_area` → `"penalty_area"`; `bunker` → `"sand"`; `green` → `"green"`; within `FRINGE_YARDS` of a green → `"fringe"`; `tee` → `"tee"`; `fairway` → `"fairway"`; else `"rough"` (with `surface` set when inside `trees` or `bushes`). `out_of_bounds` drawn as a `LineString` is ignored.

- [ ] **Step 1: Write the failing tests.** Build a fixture hole with square shapes via `offsetByYards` (helper `square(north, east, size, kind)` returning a closed-ring `Polygon` feature with `holes: [1]`, `source: "balata"`): tee at 0, fairway 150 to 300 north (40 wide), green 340 to 360 north (20 wide, centered), bunker 345 to 350 north just right of the green, water 200 to 220 north overlapping the fairway's right edge, trees left of the fairway.

```ts
test("reads each surface", () => {
  assert.equal(lieAt(at(5, 5), HOLE).lie, "tee");
  assert.equal(lieAt(at(250, 0), HOLE).lie, "fairway");
  assert.equal(lieAt(at(350, 0), HOLE).lie, "green");
  assert.equal(lieAt(at(347, 13), HOLE).lie, "sand");
  assert.equal(lieAt(at(100, 60), HOLE).lie, "rough");
});
test("water beats the fairway it overlaps", () => assert.equal(lieAt(at(210, 18), HOLE).lie, "water"));
test("just off the green is fringe, a little further is rough", () => {
  assert.equal(lieAt(at(339, 0), HOLE).lie, "fringe");   // 1 yard short of the green
  assert.equal(lieAt(at(337, 0), HOLE).lie, "rough");    // 3 yards short
});
test("trees count as rough and keep their kind", () => assert.deepEqual(lieAt(at(250, -40), HOLE), { lie: "rough", surface: "trees" }));
test("a dot on an edge gets one lie, the same every time", () => {
  const edge = at(150, 0); // the fairway's front edge
  const first = lieAt(edge, HOLE).lie;
  assert.ok(first === "fairway" || first === "rough");
  assert.equal(lieAt(edge, HOLE).lie, first);
});
test("a cut-out inside a green is not green", () => {
  // GREEN_WITH_HOLE: same green with an inner ring 348..352 north, -2..2 east
  assert.notEqual(lieAt(at(350, 0), [GREEN_WITH_HOLE]).lie, "green");
});
test("a MultiPolygon green works", () => assert.equal(lieAt(at(350, 0), [MULTI_GREEN]).lie, "green"));
test("outside the course boundary is out of bounds", () => assert.equal(lieAt(at(250, 500), [...HOLE, BOUNDARY]).lie, "out_of_bounds"));
test("no shapes at all is rough, not a crash", () => assert.equal(lieAt(at(1, 1), []).lie, "rough"));
```

- [ ] **Step 2: Run** `npx tsx --test lib/platform/golfGps/shots/lie.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `lie.ts`.** Project every position to local meters around `point` (x = Δlng × 111320 × cos(lat), y = Δlat × 110540), then use even-odd ray casting per ring and point-to-segment distance for the outline. A cut-out inside a green falls through to the fringe/rough rules by distance to the nearest ring edge.
- [ ] **Step 4: Run the test file.** Expected: PASS, 9 tests.
- [ ] **Step 5: Stage** the two files. Commit message: `GPS scoring: read the lie under a dot`.

---

### Task 3: Shots to the scorecard (`holeCardFromShots`)

**Files:**
- Create: `lib/platform/golfGps/shots/card.ts`
- Test: `lib/platform/golfGps/shots/card.test.ts`

**Interfaces:**
- Consumes: `HoleShots`, `Shot`, `shotStart`, `strokesFromShots` from `./model`; `ShotResult`, `HolePenalties` from `@/lib/platform/playerRounds`; `CourseMapFeature` from `../courseMap/features`; `featureCenter` from `../courseMap/measurements`; `bearingDegrees`, `distanceMeters` from `../distance`.
- Produces:

```ts
export interface HoleCard { strokes: number; putts: number | null; fairway: ShotResult | null; green: ShotResult | null; penalties: HolePenalties }
/** `features` = the hole's shapes. Fills exactly the fields the card already has. */
export function holeCardFromShots(hole: HoleShots, par: number, features: CourseMapFeature[]): HoleCard;
```

Rules (spec section 6):
- `strokes` = `hole.typedStrokes` when `ending === "picked_up"`, else `strokesFromShots(hole.shots)`.
- `putts` = number of shots whose start lie (`shotStart`) is `"green"`. `null` when the hole was picked up before any shot reached the green.
- `fairway`: `null` on a par 3 or when shot 1 is missing or lost. `"center"` when shot 1's lie is `"fairway"`. Otherwise `"left"` or `"right"`: the side of the tee-to-pin line the ball finished on.
- `green`: `"center"` when any of the first `par - 2` shots finished with lie `"green"` or `holed`. Otherwise the miss of shot number `par - 2`, measured from the green's center along the line of play (from that shot's start to the green center): mostly sideways → `"left"` / `"right"`; mostly short → `"down"`; mostly long → `"up"`. `null` when that shot does not exist, was lost, or the hole has no green shape.
- `penalties.fairway` = shot 1 has a penalty. `penalties.green` = any later shot has a penalty.

Before writing the green and fairway directions, open `mobile/src/components/round/ScoringSheet.tsx` and confirm which arrow means long ("up") and which means short ("down") on the card. If it is the other way round, swap them here and in the tests, and say so in the task report.

- [ ] **Step 1: Write the failing tests.** Move the Task 2 fixture into a small `fixtures.ts` in the same folder so every test file shares it. It exports `TEE`, `at(north, east)`, `PIN` (= `at(350, 0)`), `HOLE` (the fixture hole's features) and `holeOf(shots: Shot[]): HoleShots` (returns `{ hole: 1, tee: TEE, pin: PIN, shots, ending: null }`).

```ts
test("fairway hit, green in regulation, two putts on a par 4", () => {
  const hole = holeOf([{ end: at(250, 0), lie: "fairway" }, { end: at(345, 3), lie: "green" }, { end: at(349, 0), lie: "green" }, { end: PIN, lie: "green", holed: true }]);
  assert.deepEqual(holeCardFromShots(hole, 4, HOLE), { strokes: 4, putts: 2, fairway: "center", green: "center", penalties: { fairway: false, green: false } });
});
test("missed fairway right, missed green short, chip and one putt", () => {
  const hole = holeOf([{ end: at(240, 40), lie: "rough" }, { end: at(320, 0), lie: "rough" }, { end: at(348, 0), lie: "green" }, { end: PIN, lie: "green", holed: true }]);
  const card = holeCardFromShots(hole, 4, HOLE);
  assert.equal(card.fairway, "right"); assert.equal(card.green, "down"); assert.equal(card.putts, 1); assert.equal(card.strokes, 4);
});
test("a shot from the fringe is not a putt", () => {
  const hole = holeOf([{ end: at(250, 0), lie: "fairway" }, { end: at(339, 0), lie: "fringe" }, { end: PIN, lie: "green", holed: true }]);
  assert.equal(holeCardFromShots(hole, 4, HOLE).putts, 0);
});
test("a par 3 has no fairway result", () => assert.equal(holeCardFromShots(holeOf([{ end: at(350, 0), lie: "green" }, { end: PIN, lie: "green", holed: true }]), 3, HOLE).fairway, null));
test("no fairway shape or hole line still works", () => {
  const card = holeCardFromShots(holeOf([{ end: at(240, -40), lie: "rough" }]), 4, HOLE.filter((f) => f.kind === "green"));
  assert.equal(card.fairway, "left");
});
test("water then a lost ball: every stroke counted, both flags set", () => {
  const hole = holeOf([{ end: at(210, 18), lie: "water", penalty: 1, drop: at(200, 10) }, { end: null, lie: null, penalty: 1, replay: true }, { end: at(345, 0), lie: "green" }, { end: PIN, lie: "green", holed: true }]);
  const card = holeCardFromShots(hole, 4, HOLE);
  assert.equal(card.strokes, 6); assert.deepEqual(card.penalties, { fairway: true, green: true });
});
test("picked up after one shot: typed score, unknown stats are null", () => {
  const hole = { ...holeOf([{ end: at(240, 40), lie: "rough" }]), ending: "picked_up" as const, typedStrokes: 7 };
  assert.deepEqual(holeCardFromShots(hole, 4, HOLE), { strokes: 7, putts: null, fairway: "right", green: null, penalties: { fairway: false, green: false } });
});
test("picked up with no shots dropped", () => {
  const hole = { ...holeOf([]), ending: "picked_up" as const, typedStrokes: 6 };
  assert.deepEqual(holeCardFromShots(hole, 4, HOLE), { strokes: 6, putts: null, fairway: null, green: null, penalties: { fairway: false, green: false } });
});
```

- [ ] **Step 2: Run** `npx tsx --test lib/platform/golfGps/shots/card.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `card.ts`.** Left/right = sign of the cross product of (line direction) × (start → ball) in local meters. For the green miss, split (green center → ball) into along-the-line and across-the-line parts and compare their sizes.
- [ ] **Step 4: Run the test file.** Expected: PASS, 8 tests.
- [ ] **Step 5: Stage** `card.ts card.test.ts fixtures.ts` (and `lie.test.ts` if it now imports the fixture). Commit message: `GPS scoring: fill the scorecard from dropped shots`.

---

### Task 4: Is the hole done? Is the round ready to submit?

**Files:**
- Create: `lib/platform/golfGps/shots/complete.ts`
- Test: `lib/platform/golfGps/shots/complete.test.ts`

**Interfaces:**
- Consumes: `HoleShots`, `strokesFromShots` from `./model`.
- Produces:

```ts
/** none = no shots; in_progress = shots but not ended; complete = holed out, or Picked up / Conceded with a typed score. */
export type HoleGpsState = "none" | "in_progress" | "complete";
export function holeGpsState(hole: HoleShots | null | undefined): HoleGpsState;
/** Require GPS scoring: hole numbers (1-based, ascending) that still need shots dropped and ended. */
export function holesNeedingShots(holes: (HoleShots | null | undefined)[], holesPlayed: 9 | 18): number[];
/** A typed score that disagrees with a holed-out hole's dots. Never true for a picked-up hole or an unfinished one. */
export function scoreMismatch(typedStrokes: number | null, hole: HoleShots | null | undefined): boolean;
/** "Holes 2, 7, 11 need shots" / "Hole 4 needs shots" / "" when none. */
export function holesNeededLabel(holes: number[]): string;
```

A hole is `complete` only when `ending === "holed"` and its last shot has `holed: true`, or `ending === "picked_up"` and `typedStrokes` is a whole number of 1 or more.

- [ ] **Step 1: Write the failing tests:**

```ts
test("hole states", () => {
  assert.equal(holeGpsState(undefined), "none");
  assert.equal(holeGpsState(holeOf([])), "none");
  assert.equal(holeGpsState(holeOf([{ end: at(250, 0), lie: "fairway" }])), "in_progress");
  assert.equal(holeGpsState({ ...holeOf([{ end: PIN, lie: "green", holed: true }]), ending: "holed" }), "complete");
  assert.equal(holeGpsState({ ...holeOf([]), ending: "picked_up", typedStrokes: 6 }), "complete");
  assert.equal(holeGpsState({ ...holeOf([]), ending: "picked_up" }), "in_progress"); // no typed score yet
  assert.equal(holeGpsState({ ...holeOf([{ end: at(250, 0), lie: "fairway" }]), ending: "holed" }), "in_progress"); // says holed, last shot is not
});
test("holes still needing shots, for 18 and for 9", () => {
  const done = { ...holeOf([{ end: PIN, lie: "green", holed: true }]), ending: "holed" as const };
  const round = Array.from({ length: 18 }, (_, i) => ([1, 6, 10].includes(i) ? undefined : { ...done, hole: i + 1 }));
  assert.deepEqual(holesNeedingShots(round, 18), [2, 7, 11]);
  assert.deepEqual(holesNeedingShots(round, 9), [2, 7]);
  assert.deepEqual(holesNeedingShots([], 18), Array.from({ length: 18 }, (_, i) => i + 1));
});
test("typed score against the dots", () => {
  const six = { ...holeOf([...Array(5).fill({ end: at(100, 0), lie: "rough" }), { end: PIN, lie: "green", holed: true }]), ending: "holed" as const };
  assert.equal(scoreMismatch(5, six), true);
  assert.equal(scoreMismatch(6, six), false);
  assert.equal(scoreMismatch(null, six), false);
  assert.equal(scoreMismatch(5, { ...holeOf([]), ending: "picked_up", typedStrokes: 7 }), false);
  assert.equal(scoreMismatch(5, holeOf([{ end: at(250, 0), lie: "fairway" }])), false);
});
test("the holes-left line", () => {
  assert.equal(holesNeededLabel([2, 7, 11]), "Holes 2, 7, 11 need shots");
  assert.equal(holesNeededLabel([4]), "Hole 4 needs shots");
  assert.equal(holesNeededLabel([]), "");
});
```

- [ ] **Step 2: Run** `npx tsx --test lib/platform/golfGps/shots/complete.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `complete.ts`** with the exports above.
- [ ] **Step 4: Run** the file (expected: PASS, 4 tests), then `npm test` for the whole repo. Expected: the same pass/fail picture as before this plan plus the new passing files; report any failure that is not from these files without fixing it.
- [ ] **Step 5: Stage** the two files. Commit message: `GPS scoring: hole and round completeness`.
