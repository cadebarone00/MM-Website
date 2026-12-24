# Records Side by Side With Their Opposites Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every Records box shows each record next to its opposite (good left, bad right), with 62 new "opposite" records filling the gaps.

**Architecture:** Each new record is its own `rank(...)` call in `lib/platform/tripRecords/records.ts`, reusing the partner's helper with the sort flipped (or counting the bad thing), and is worked out again on its own in `scripts/records/audit.py`. `groups.ts` turns from lists of ids into lists of lines (one id, or a pair). The app draws a line as two equal halves.

**Tech Stack:** TypeScript (Next.js lib shared with Expo), React Native (Expo, `mobile/`), Python 3 checker, `npx tsx --test`.

**Spec:** `docs/superpowers/specs/2026-12-23-records-opposites-design.md` (approved 2026-12-24). The earlier steps: `2026-12-23-records-grouped-boxes-design.md`, `2026-12-23-records-maroon-mod-design.md`.

## Global Constraints

- Side: App (mobile/) + shared record math + the checker. No SQL, no new server route.
- A new record uses the same cards, the same minimums and the same proof as its partner, sorted the other way, unless the table below says otherwise.
- Good one on the left, its opposite on the right.
- 4 or more holders = "# Tied", no names. Up to 3 holders, one per line: name left, year right (All Time only); NEW in gold instead of the year for the live trip.
- Nobody holds it: "Unclaimed" in the number spot.
- Both halves of a line are the same height. No layout shift.
- Owner UI rules: Spectral font, 16px gutter, never "·", never "crew", "E" for even par.
- Every new record must exist in records.ts AND audit.py; the audit must still report `0 differences`.
- Do not `git stash` (another session edits the same tree). Commit only when the owner asks.

## Review Focus

1. **One side of a pair missing** (Net on trips with no handicaps, Missed Left/Right on trips that never tracked the side): if both are missing, the line is gone. If only one exists, it shows full width and never as an empty half. Pinned in Task 4.
2. **Huge ties on a new "worst" record** (Fewest Birdies = 0 for half the field): the half must say "# Tied" and stay the same height. Pinned in Task 4 (`holderLines`).
3. **The same person tied with themselves** (one player holds the record twice, in 2023 and 2025): one name line with "2023, 2025", not two lines. Pinned in Task 4.
4. **A long name in a half-width box** ("Christopher Barone-Whitfield"): the name shrinks a little, then ends in "…", and the year never wraps. Checked visually in Task 5.
5. **Year tab, not All Time**: the holder lines show no years at all, and NEW still shows for the live trip. Pinned in Task 4.

---

## The new records (used by Tasks 1–3)

`way` = rank direction. "as X" = the same row builder as record X.

| id | name | way | how |
|---|---|---|---|
| round.toParHigh | Highest To Par | high | as round.toPar |
| round.netHigh | Highest Net Round | high | as round.net, inside the same `handicap` check |
| round.frontHigh | Highest Front Nine | high | as round.front |
| round.backHigh | Highest Back Nine | high | as round.back |
| round.nineHoleHigh | Highest 9-Hole Round | high | as round.nineHole |
| round.fewestBirdies | Fewest Birdies | low | as round.birdies |
| round.fewestPars | Fewest Pars | low | as round.pars |
| round.startWorst | Worst Start, First 3 Holes | high | as round.start |
| round.finishWorst | Worst Finish, Last 3 Holes | high | as round.finish |
| round.stretch3Worst / stretch6Worst | Worst 3-Hole / 6-Hole Stretch | high | `highRun(size)`: like `lowRun`, keeping the stretch with the highest `over` (first one wins a tie) |
| round.par3sWorst / par4sWorst / par5sWorst | Worst on Par 3s / 4s / 5s | high | as round.parNs (2+ of that par) |
| hole.high3 / high4 / high5 | Highest Score on a Par 3 / 4 / 5 | high | as hole.lowN |
| hole.bestToPar | Best Score To Par on a Hole | low | holes with `d(h) < 0`, value `d(h)`, text `toParText` |
| hole.ownedWorst | Worst Average on One Hole | high | as hole.owned (2+ times, sub = times played) |
| streak.doubles(+Trip) | Doubles or Worse in a Row, Round/Trip | high | streak test `on_((v) => v >= 2)` |
| streak.noBirdie(+Trip) | Holes Without a Birdie, Round/Trip | high | `on_((v) => v >= 0)` |
| streak.threePutts(+Trip) | 3-Putts or Worse in a Row, Round/Trip | high | `putts === null ? null : putts >= 3` |
| streak.fairwaysMissed(+Trip) | Fairways Missed in a Row, Round/Trip | high | par 3 `"skip"`; `fairway === null ? null : fairway !== "center"` |
| streak.greensMissed(+Trip) | Greens Missed in a Row, Round/Trip | high | `gir === null ? null : !gir` |
| streak.winless | Matches Without a Win in a Row | high | match streak with ok = `"lh"` |
| streak.teamYearsLost | Years in a Row on the Losing Team | high | as teamYears with `lostTeam(t, who)`: winner is 0 or 1, `sideOf[who]` is 0 or 1, and it differs from the winner |
| tee.fairwayPctTripWorst / fairwayPctWorst | Worst Fairway %, Trip / Career | low | as partners |
| tee.greenPctTripWorst / greenPctWorst | Worst Greens %, Trip / Career | low | as partners |
| tee.scramblePctWorst | Worst Scrambling %, Career | low | as tee.scramblePct |
| putt.avgTripWorst / avgWorst / onGreensWorst | Worst Putting Average, Trip / Career; Worst Putting on Greens Hit, Career | high | as partners |
| trip.toParHigh | Highest Trip To Par | high | as trip.toPar (finishers) |
| trip.fewestBirdies / fewestPars | Fewest Birdies / Fewest Pars | low | finishers only (`runs`): count over `r.cards`, 0 allowed, cards = `r.cards` |
| trip.unsteady | Least Consistent | high | as trip.steady (3+ full 18s, sub = rounds) |
| trip.fewestMatchPoints | Fewest Match Points | low | as trip.matchPoints, 3+ matches that trip |
| trip.matchRecordWorst | Worst Match Record | low | as trip.matchRecord, **sub = losses** |
| career.averageWorst / toParWorst | Worst Scoring Average / Worst Average To Par | high | as partners |
| career.par3Worst / par4Worst / par5Worst | Worst Par 3 / 4 / 5 Average | high | as partners |
| career.doubleRate | Doubles or Worse per Round | high | as career.birdieRate counting `double` |
| career.declined | Biggest Decline Trip to Trip | high | as career.improved when `avg > previous` |
| match.pctWorst | Worst Win % | low | as match.pct (5+), **sub = losses** |
| match.lostOn18 | Most Matches Lost on 18 | high | as match.on18 with `losersOf` |
| match.singlesWorst / fourballWorst / altShotWorst | Worst Singles / Fourball / Alternate Shot Record | low | as partners (2+), **sub = losses** |
| match.blownLead | Biggest Blown Lead in a Match | high | the same matches and `deficit(m)` as match.comeback; who = `losersOf(m)`; text `${n} Up` |
| team.bestBallHigh | Highest Best Ball | high | as team.bestBall |
| team.altShotHigh | Highest Alternate Shot Round | high | as team.altShot |
| course.ownedWorst | Worst Average at One Course | high | as course.owned (2+ rounds) |
| field.doubles | Most Doubles or Worse by the Group | high | as field.birdies counting `double` |

The text for each new record = its partner's text. Two cases differ: a new record's own count, and `career.declined`, whose text is `"${gap.toFixed(1)} Shots"` and whose parts are like `career.improved`.

---

### Task 1: The new Round, Holes, Streaks, Tee and Putting records

**Files:**
- Modify: `lib/platform/tripRecords/records.ts` (Round, Holes, Streaks, Tee and Greens, Putting blocks)
- Modify: `scripts/records/audit.py` (the matching `compute` lines)
- Test: `lib/platform/tripRecords/tripRecords.test.ts`

**Interfaces:**
- Produces: every id in the table above for the Round, Holes, Streaks, Tee and Greens and Putting sections, each as a `TripRecord` in that section.

- [ ] **Step 1: Write the failing tests** (hand-worked; uses the file's `card`, `trip`, `short`, `rec`, `flat`, `at`, `match`)

```ts
test("round opposites: worst first", () => {
  const t = trip({ cards: [card("a", 1, flat()), card("b", 1, at(0, { 1: 1, 18: -1 })), card("c", 1, flat(1)),
    card("d", 2, flat().slice(0, 9), { size: 9 }), card("d", 3, flat(1).slice(0, 9), { size: 9 })] });
  assert.deepEqual(short(t, "round.toParHigh"), ["c +18", "a E", "b E"]);
  assert.deepEqual(short(t, "round.frontHigh"), ["c 45", "b 37", "a 36"]);
  assert.deepEqual(short(t, "round.backHigh"), ["c 45", "a 36", "b 35"]);
  assert.deepEqual(short(t, "round.nineHoleHigh"), ["d 45 (+9)", "d 36 (E)"]);
  assert.deepEqual(short(t, "round.fewestBirdies"), ["a 0", "c 0", "b 1"]);
  assert.deepEqual(short(t, "round.fewestPars"), ["c 0", "b 16", "a 18"]);
  assert.deepEqual(short(t, "round.startWorst"), ["c +3", "b +1", "a E"]);
  assert.deepEqual(short(t, "round.finishWorst"), ["c +3", "a E", "b -1"]);
  assert.deepEqual(rec(t, "round.stretch3Worst").rows.map((r) => [r.who[0], r.text, r.holes]), [["c", "+3", [1, 2, 3]], ["b", "+1", [1, 2, 3]], ["a", "E", [1, 2, 3]]]);
  assert.deepEqual(short(t, "round.par3sWorst"), ["c +4", "a E", "b E"]);
});

test("hole opposites", () => {
  const t = trip({ cards: [card("a", 1, at(0, { 1: -2, 4: 2 })), card("a", 2, at(0, { 1: -2 })), card("b", 1, flat()), card("b", 2, flat())] });
  assert.equal(short(t, "hole.high3")[0], "a 5");
  assert.deepEqual(short(t, "hole.bestToPar"), ["a -2", "a -2"]);
  assert.deepEqual([rec(t, "hole.ownedWorst").rows[0].who, rec(t, "hole.ownedWorst").rows[0].text, rec(t, "hole.ownedWorst").rows[0].holes], [["a"], "+1.00", [4]]);
});
```
For `hole.ownedWorst`, a plays hole 4 twice, at +2 and E, so the average is +1.00.
```ts
test("streak opposites stop where their partners stop", () => {
  const c = card("c", 1, flat());
  c.holes.forEach((h, i) => { h.fairway = i < 5 ? "left" : "center"; h.gir = i < 15; });
  const t = trip({ cards: [card("a", 1, at(0, { 3: 2, 4: 2, 5: 2 })), card("b", 1, flat(), { putts: 3 }), c] });
  assert.deepEqual(rec(t, "streak.doubles").rows[0].holes, [3, 4, 5]);
  assert.equal(rec(t, "streak.doublesTrip").rows[0].value, 3);
  assert.equal(rec(t, "streak.noBirdie").rows[0].value, 18);
  assert.deepEqual(short(t, "streak.threePutts"), ["b 18"]);
  assert.deepEqual(rec(t, "streak.fairwaysMissed").rows[0].holes, [1, 2, 3, 5]); // the par 3 4th is skipped
  assert.deepEqual(rec(t, "streak.greensMissed").rows[0].holes, [16, 17, 18]);
});

test("tee and putting opposites keep their partners' minimums", () => {
  const t = trip({ cards: [1, 2, 3].flatMap((r) => [card("a", r, flat(), { putts: 2 }), card("b", r, flat(), { putts: 1 })]) });
  assert.deepEqual(short(t, "putt.avgTripWorst"), ["a 36.0", "b 18.0"]);
  assert.deepEqual(short(t, "putt.avgWorst"), ["a 36.0", "b 18.0"]);
  assert.deepEqual(rec(trip({ cards: [card("a", 1, flat(), { putts: 2 })] }), "putt.avgWorst").rows, []); // under 3 rounds
});
```
For Tee, also give player `a` three cards with `fairway`/`gir` set on every hole: 7 of 14 fairways and 9 of 18 greens on each card. Then assert `short(t, "tee.fairwayPctTripWorst")` and `tee.greenPctTripWorst` lead with `"a 50%"`, and assert that the career versions are `[]`, because that is under 40 drives and 54 greens.

- [ ] **Step 2: Run the tests and see them fail**

Run: `npx tsx --test lib/platform/tripRecords/tripRecords.test.ts`
Expected: the new tests FAIL, each with `AssertionError` naming the missing id (from `rec`'s `assert.ok(r, id)`). The old tests still pass.

- [ ] **Step 3: Add the records in records.ts**, one `rank(...)` line beside each partner, using the table.

The streak opposites go into the `streaks` array, so the `, Round` and `, Trip` versions both come from the existing loop. `streak.winless` joins the `won/unbeaten/lost` tuple list. Add `streak.teamYearsLost` with a `lostTeam` helper. Add `highRun(size)` next to `lowRun`. In `mobile/src/components/trips/TripRecords.tsx` `cardKind`, add `threePutts` to the putts pattern. `fairwaysMissed` and `greensMissed` already match the `fairways|greens` prefix.

- [ ] **Step 4: Run the tests and see them pass**

Run: `npx tsx --test lib/platform/tripRecords/*.test.ts`
Expected: all pass. groups.test's "never in More" will now FAIL, because the new records aren't listed yet. Task 4 fixes that, so it is expected here.

- [ ] **Step 5: Add the same records to audit.py, worked out its own way**

Add each record as its own `put(...)` next to its partner:
- `round.toParHigh`, `round.frontHigh`, `round.backHigh`, `round.nineHoleHigh`: the partner's list with way `1`.
- `round.fewestBirdies` and `round.fewestPars`: put them in the `cnt` tuple list with way `-1`.
- `round.startWorst` and `round.finishWorst`: the same sums with way `1`.
- `round.stretch{k}Worst`: `max(...)` with way `1`.
- `round.par{p}sWorst`: way `1`.
- `hole.high{p}`, `hole.bestToPar` (`h["o"] < 0`, way `-1`), `hole.ownedWorst` (way `1`).
- Add 5 entries to the `tests` dict:
  - `doubles=yn(o > 1)`
  - `noBirdie=yn(o >= 0)`
  - `threePutts=yn(pu is not None and pu > 2)`
  - `fairwaysMissed=("" if par 3 else yn(fw is False))`
  - `greensMissed=yn(gir is False)`
- The SPANS loop picks the tests up by itself.
- `winless` = `"lh"` in the match streak tuple.
- `streak.teamYearsLost` = `run` over `yn(t["win"] is not None and w in t["team"] and t["team"][w] != t["win"])`.
- The `Worst` Tee and Putting records: the partner's list with the way flipped.

There is no `round.netHigh` in the audit: imported trips carry no handicaps, which is the same as `round.net` today.

- [ ] **Step 6: Run the checker against the real trips (read only)**

Run: `npx tsx scripts/records/dump.mts && npx tsx scripts/records/build.mts && python scripts/records/audit.py`
Expected: the last line ends `0 differences`, and the number of records checked goes up by the new ids. If `.env` lacks `SUPABASE_SERVICE_ROLE_KEY`, stop and report; don't guess.

### Task 2: The new One Trip, Career and Matches records

**Files:** the same three files as Task 1 (the One Trip, Career and Matches blocks).

**Interfaces:**
- Produces: every One Trip, Career and Matches id in the table.

- [ ] **Step 1: Write the failing tests**

```ts
test("one-trip opposites: finishers only", () => {
  const t = trip({ rounds: [1, 2, 3].map((number) => ({ number, date: null, course: "Home", courseKey: "home", format: "Stroke Play", size: 18, own: true })),
    cards: [1, 2, 3].flatMap((r) => [card("a", r, at(0, { 1: -1 })), card("b", r, r === 3 ? flat(3) : flat())]) });
  assert.deepEqual(short(t, "trip.toParHigh"), ["b +54", "a -3"]);
  assert.deepEqual(short(t, "trip.fewestBirdies"), ["b 0", "a 3"]);
  assert.deepEqual(short(t, "trip.unsteady"), ["b E to +54", "a -1 to -1"]);
  assert.equal(rec(trip({ ...t, over: false }), "trip.fewestBirdies").total, 0);
});
```
In this test, b's third round is +54, so b's whole trip is E + E + 54 = +54, and the gap between b's best and worst round is 54. The trip has 3 rounds, so all three cards count.
```ts
test("match opposites: worst first, more losses break a tie", () => {
  const m = (r: number, w: 0 | 1 | "halved", margin: RecMatch["margin"]) => match(r, ["a"], ["c"], w, margin);
  const t = trip({ rounds: [1, 2, 3].map((number) => ({ number, date: null, course: "Home", courseKey: "home", format: "Singles", size: 18, own: true })),
    matches: [m(1, "halved", null), { ...m(2, 1, { up: 1, left: 0 }), holes: [1, 1, -1, -1, -1, -1].map((won, i) => ({ n: i + 1, won: won as -1 | 1 })) }, m(3, 0, { up: 1, left: 0 })] });
  assert.deepEqual(short(t, "streak.winless"), ["a 2"]);
  assert.deepEqual(short(t, "match.lostOn18"), ["a 1", "c 1"]);
  assert.deepEqual(short(t, "match.blownLead"), ["a 2 Up"]);
  assert.deepEqual(short(t, "trip.fewestMatchPoints"), ["a 1.5", "c 1.5"]);
  assert.deepEqual(short(t, "trip.matchRecordWorst"), ["a 1-1-1", "c 1-1-1"]);
  assert.deepEqual(short(t, "match.singlesWorst"), ["a 1-1-1", "c 1-1-1"]);
});
```
For `match.blownLead`, a went 2 up and lost. For Career, add a test where `a` averages +1 on trip t1 and +3 on trip t2 (3 full 18s each). Assert:
- `career.declined` = `["a 2.0 Shots"]`
- `career.averageWorst` leads with the player with the higher average
- `career.doubleRate` leads with the player with more doubles per round

- [ ] **Step 2: Run and see them fail.** Run: `npx tsx --test lib/platform/tripRecords/tripRecords.test.ts`. Expected: the new tests FAIL on the missing ids.

- [ ] **Step 3: Add the records in records.ts** from the table. `trip.fewestBirdies` and `trip.fewestPars` read `runs` (not `cards`), so a player who missed a round is not counted.

- [ ] **Step 4: Run and see them pass.** Run: `npx tsx --test lib/platform/tripRecords/*.test.ts`. Expected: every test passes except groups.test's "never in More", which Task 4 fixes.

- [ ] **Step 5: audit.py.** Add the following:
- `trip.toParHigh`, from the `fin` sums with way 1.
- `trip.fewestBirdies` and `trip.fewestPars`, using `[(sum(cnt(t["cards"][(n, w)], f) for n in t["own"]), 0, (w,), t["y"], None) for t in T for w in fin[t["y"]]]` with way -1.
- `trip.unsteady`, with way 1.
- `trip.fewestMatchPoints`, from `TR` filtered to `sum(r) > 2` with way -1.
- `trip.matchRecordWorst`, `(pc(r), r[1], …)` with way -1.
- `career.*Worst` and `career.par{p}Worst`, with way 1.
- `career.doubleRate`, `av(lambda c: cnt(c, lambda o: o > 1))`.
- `career.declined`, the `ta` pairs where `b[1] > a[1]`.
- `match.pctWorst` and `match.{format}Worst`, `(pc(r), r[1], …)` with way -1.
- `match.lostOn18`, using `S(m, False)`.
- `match.blownLead`, `MR(m, dn(m), S(m, False))`.

- [ ] **Step 6: Run the checker.** Same command as Task 1, Step 6. Expected: `0 differences`.

### Task 3: The new Teams, Courses and Field records

**Files:** the same three files.

- [ ] **Step 1: Write the failing test**

Write a test with two Fourball matches, the second side's cards +1 on every hole. Assert:
- `team.bestBallHigh` leads with the +18 side, text `"90 (+18)"`.
- `field.doubles`: 4 cards in one round, with 1, 2, 0 and 0 doubles, gives `["3"]` (its `short` text has no name, so compare `rec(...).rows.map((r) => r.text)`).
- `course.ownedWorst`: a plays the course twice at +2 and +4, and b plays it twice at E. That gives `[["a", "+3.00"], ["b", "E"]]`.

- [ ] **Step 2: Run and see it fail.** Same command. Expected: FAIL on the missing ids.
- [ ] **Step 3: Add `team.bestBallHigh`, `team.altShotHigh`, `course.ownedWorst` and `field.doubles` in records.ts.**
- [ ] **Step 4: Run and see them pass.** Expected: everything passes except groups.test's "never in More".
- [ ] **Step 5: audit.py.** Add the following:
- `team.bestBallHigh` and `team.altShotHigh`: `sh(...)` with way 1.
- `course.ownedWorst`: the `course.owned` list with way 1.
- `field.doubles`: `fr(lambda l: sum(cnt(c, lambda o: o > 1) for c in l))` with way 1.
- [ ] **Step 6: Run the checker.** Expected: `0 differences`.

### Task 4: Lines and pairs in groups.ts, and the holder lines

**Files:**
- Modify: `lib/platform/tripRecords/groups.ts`
- Modify: `lib/platform/tripRecords/groups.test.ts`

**Interfaces:**
- Produces, for Task 5:
  ```ts
  export type Line = string | [string, string];
  export const RECORD_GROUPS: Record<string, { title: string; lines: Line[]; /** Milestones: two to a line, in order. */ twoUp?: true }[]>;
  export interface ShownLine { left: TripRecord; right: TripRecord | null }
  export function groupRecords(section: string, records: TripRecord[]): { title: string; lines: ShownLine[] }[];
  export interface HolderLine { name: string; when: string | null; isNew: boolean }
  export function holderLines(held: { name: string; year: number | null; live: boolean }[], o: { tied: number; shown: number; allTime: boolean }): HolderLine[];
  ```
- `groupRecords` rules:
  - A pair with both records present = `{left, right}`.
  - With one present = `{left: that one, right: null}`.
  - With neither present = no line.
  - In a `twoUp` group, the records present are chunked two at a time in order.
  - An unlisted record goes into the last "More" box as singles.
  - Empty boxes are dropped.
- `holderLines` rules, with `held` in rank order:
  - Group by `name`, keeping first-seen order.
  - If there are more than 3 names, or `tied > shown`, return one line: `{ name: "${max(names, tied)} Tied", when: null, isNew: false }`.
  - Otherwise return one line per name. `when` = that name's unique years, sorted and joined with ", ", only when `allTime` and there are any. `isNew` = any of that name's rows is `live`, and then `when` = null.
- The lines are exactly the spec's "The pairs, tab by tab" section. The box titles are from the spec, so Holes box 1 is now "Par by Par". The Milestones groups keep their ids, with `twoUp: true`.

- [ ] **Step 1: Rewrite groups.test.ts and add tests**

The existing three tests now read ids from `lines.flat()`. Add these:
```ts
test("a pair needs both halves; one missing shows full width; both missing shows nothing", () => {
  const got = groupRecords("Tee and Greens", [fake("tee.fairways", "Tee and Greens"), fake("tee.fewestFairways", "Tee and Greens"), fake("tee.greens", "Tee and Greens")]);
  assert.deepEqual(got[0].lines.map((l) => [l.left.id, l.right?.id ?? null]), [["tee.fairways", "tee.fewestFairways"], ["tee.greens", null]]);
});
test("milestones two to a line", () => {
  const ids = ["feat.ace", "feat.ace4", "feat.albatross"];
  assert.deepEqual(groupRecords("Milestones", ids.map((id) => fake(id, "Milestones")))[0].lines.map((l) => [l.left.id, l.right?.id ?? null]), [["feat.ace", "feat.ace4"], ["feat.albatross", null]]);
});
test("holder lines: one line per person, years joined, 4+ tied, no years off All Time, NEW wins", () => {
  const h = (name: string, year: number, live = false) => ({ name, year, live });
  assert.deepEqual(holderLines([h("Al", 2025), h("Al", 2023), h("Bo", 2024)], { tied: 3, shown: 3, allTime: true }), [{ name: "Al", when: "2023, 2025", isNew: false }, { name: "Bo", when: "2024", isNew: false }]);
  assert.deepEqual(holderLines(["A", "B", "C", "D"].map((n) => h(n, 2024)), { tied: 4, shown: 4, allTime: true }), [{ name: "4 Tied", when: null, isNew: false }]);
  assert.deepEqual(holderLines([h("Al", 2025)], { tied: 30, shown: 25, allTime: true }), [{ name: "30 Tied", when: null, isNew: false }]);
  assert.deepEqual(holderLines([h("Al", 2025, true), h("Bo", 2024)], { tied: 2, shown: 2, allTime: false }), [{ name: "Al", when: null, isNew: true }, { name: "Bo", when: null, isNew: false }]);
});
```
- [ ] **Step 2: Run and see them fail.** Run: `npx tsx --test lib/platform/tripRecords/groups.test.ts`. Expected: FAIL (`holderLines` is not exported, and `lines` is undefined).
- [ ] **Step 3: Rewrite groups.ts** to the interfaces above, with every pair from the spec.
- [ ] **Step 4: Run all the records tests.** Run: `npx tsx --test lib/platform/tripRecords/*.test.ts`. Expected: all pass, including "every record today sits in a named box" and "listed once".

### Task 5: Draw the halves in the app

**Files:**
- Modify: `mobile/src/components/trips/TripRecords.tsx` (the list render, `RecordLine`, the styles; `PlayerDetail` uses the new half full width)

**Interfaces:**
- Consumes: `groupRecords(...).lines: ShownLine[]` and `holderLines(...)` from Task 4.

- [ ] **Step 1: Replace `RecordLine` with `RecordHalf({ view, record, allTime, onPress })`** and add `PairLine({ line, last, ... })`.
  - `PairLine` is a row (`flexDirection: "row"`, default `alignItems: "stretch"`, so both halves take the taller height). Each half is `flex: 1`, with a hairline vertical divider between them (`StyleSheet.hairlineWidth`, the gold outline color the box already uses). A single record fills the row. There is a hairline under every line but the last.
  - **The half's top line** is a row: the record name (`flex: 1`, at most 2 lines, `rowName` style) and then the value on the right. The value is gold, bold, 20, and `"Unclaimed"` uses the `unclaimed` style.
  - **The values** stay as today:
    - `each`: `${total}`
    - feat with more than 1: `${total} Times`
    - otherwise: `first.text`
  - **The holder lines**:
    - feat with more than 1: one line, `First: <name>`, with the first one's year.
    - `each`: no lines.
    - Otherwise use `holderLines(held.map((r) => ({ name: rowName(view, record, r), year: tripOf(view, r.trip)?.year ?? null, live: !!tripOf(view, r.trip)?.live })), { tied: record.tied, shown: record.rows.length, allTime })`.
    - Each line is a row: the name on the left (`numberOfLines={1}`, `adjustsFontSizeToFit`, `minimumFontScale={0.85}`, `flexShrink: 1`), then the year (`rowMeta`, no shrink) or gold NEW on the right.
  - Remove the now-unused styles (`rowLine`, `bigValue`, `holderBox`). Keep `rowRight`, which RecordDetail uses.
- [ ] **Step 2: Typecheck.** Run: `cd mobile && npx tsc --noEmit -p .`. Expected: no errors.
- [ ] **Step 3: The app-first check.** Run: `node scripts/check-app-first.mjs`. Expected: it passes.
- [ ] **Step 4: Look at it.** If the Expo dev sim runs, open the Records page on Round, Streaks and Milestones in green and in Maroon Masters, and check:
  - A long name ends in "…".
  - Two halves with a different number of names are the same height.
  - Nothing moves when you switch tabs.
  If the phone can't be checked here, say so plainly: it needs the next TestFlight build.
- [ ] **Step 5: Update the docs.**
  - Add a "Records side by side with their opposites" section to `project_specs.md` (it must start with a `**Side:**` line).
  - Mark the spec BUILT.
  - Update the memory file `records-redesign.md` (step 3 built, uncommitted, not phone-checked).
  - Don't commit unless the owner asks.
