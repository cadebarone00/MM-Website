import assert from "node:assert/strict";
import { test } from "node:test";
import { groupRecords, holderLines, placeLabels, RECORD_GROUPS } from "./groups.ts";
import { SECTIONS, tripRecords, type TripRecord } from "./records.ts";

const fake = (id: string, section: string): TripRecord => ({ id, section, name: id, rows: [], total: 0, tied: 0 });
/** Shown only when the trips tracked them (handicaps, which side a drive missed). */
const SOMETIMES = ["round.net", "round.netHigh", "tee.missleft", "tee.missright"];
const ids = (got: ReturnType<typeof groupRecords>[number]) => got.lines.map((l) => [l.left.id, l.right?.id ?? null]);

test("every record today sits in a named box, never in More", () => {
  const all = tripRecords([]);
  for (const s of SECTIONS) assert.ok(!groupRecords(s, all).some((g) => g.title === "More"), s);
});

test("every id on the lists is a real record, listed once", () => {
  const real = new Set([...tripRecords([]).map((r) => r.id), ...SOMETIMES]), seen = new Set<string>();
  for (const [section, groups] of Object.entries(RECORD_GROUPS)) for (const g of groups) for (const id of g.lines.flat()) {
    assert.ok(real.has(id), `${section}: ${id} is not a record`);
    assert.ok(!seen.has(id), `${id} listed twice`);
    seen.add(id);
  }
  assert.deepEqual(Object.keys(RECORD_GROUPS).sort(), [...SECTIONS].sort());
});

test("boxes keep the list order, skip empty boxes, and catch unlisted records in More", () => {
  const got = groupRecords("Round", [fake("round.toPar", "Round"), fake("round.low", "Round"), fake("round.high", "Round"), fake("round.new", "Round"), fake("hole.high", "Holes")]);
  assert.deepEqual(got.map((g) => [g.title, ids(g)]), [["Low Scores", [["round.low", "round.high"], ["round.toPar", null]]], ["More", [["round.new", null]]]]);
});

test("a pair needs both halves; one missing shows full width; both missing shows nothing", () => {
  const got = groupRecords("Tee and Greens", [fake("tee.fairways", "Tee and Greens"), fake("tee.fewestFairways", "Tee and Greens"), fake("tee.greens", "Tee and Greens")]);
  assert.deepEqual(ids(got[0]), [["tee.fairways", "tee.fewestFairways"], ["tee.greens", null]]); // no Missed Left/Right line at all
});

test("milestones two to a line, in order", () => {
  const got = groupRecords("Milestones", ["feat.ace", "feat.ace4", "feat.albatross"].map((id) => fake(id, "Milestones")));
  assert.deepEqual(ids(got[0]), [["feat.ace", "feat.ace4"], ["feat.albatross", null]]);
});

test("holder lines: one line per person, years joined, 4+ tied, no years off All Time, NEW wins", () => {
  const h = (name: string, year: number, live = false) => ({ name, year, live });
  assert.deepEqual(holderLines([h("Al", 2025), h("Al", 2023), h("Bo", 2024)], { tied: 3, shown: 3, allTime: true }), [{ name: "Al", when: "2023, 2025", isNew: false }, { name: "Bo", when: "2024", isNew: false }]);
  assert.deepEqual(holderLines(["A", "B", "C"].map((n) => h(n, 2024)), { tied: 3, shown: 3, allTime: true }).map((l) => l.name), ["A", "B", "C"]);
  assert.deepEqual(holderLines(["A", "B", "C", "D"].map((n) => h(n, 2024)), { tied: 4, shown: 4, allTime: true }), [{ name: "4 Tied", when: null, isNew: false }]);
  // People, not rounds: one player tied with themselves 30 times (only 25 rows kept) is one name, years left off as incomplete.
  assert.deepEqual(holderLines([h("Al", 2025), h("Al", 2024)], { tied: 30, shown: 25, allTime: true }), [{ name: "Al", when: null, isNew: false }]);
  assert.deepEqual(holderLines(["A", "B", "C", "D", "E", "A"].map((n) => h(n, 2024)), { tied: 12, shown: 6, allTime: true })[0].name, "5 Tied");
  // Many years never crowd the name out.
  assert.deepEqual(holderLines([2019, 2020, 2021].map((y) => h("Al", y)), { tied: 3, shown: 3, allTime: true }), [{ name: "Al", when: "3 Years", isNew: false }]);
  assert.deepEqual(holderLines([h("Al", 2025, true), h("Bo", 2024)], { tied: 2, shown: 2, allTime: false }), [{ name: "Al", when: null, isNew: true }, { name: "Bo", when: null, isNew: false }]);
});

test("a record's places read like a golf leaderboard: ties share it as T2, the next place skips", () => {
  const r = (value: number, sub = 0) => ({ value, sub });
  assert.deepEqual(placeLabels([r(66), r(68), r(68), r(70)]), ["1", "T2", "T2", "4"]);
  assert.deepEqual(placeLabels([r(1), r(1)]), ["T1", "T1"]);
  assert.deepEqual(placeLabels([r(0.5, 3), r(0.5, 2)]), ["1", "2"]); // the tie-break number splits them
  assert.deepEqual(placeLabels([]), []);
});
