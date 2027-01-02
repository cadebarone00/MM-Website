import { test } from "node:test";
import assert from "node:assert/strict";
import { holeTable, stretchTable } from "./tables.ts";
import type { StatCard, StatHole } from "./types.ts";

const PARS = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const hole = (n: number, strokes: number | null): StatHole => ({ n, par: PARS[n - 1], strokes, putts: null, fairway: null, gir: null });
const level = (change: Record<number, number | null> = {}) => PARS.map((par, i) => hole(i + 1, i + 1 in change ? change[i + 1] : par));
const card = (id: string, holes: StatHole[], extra: Partial<StatCard> = {}): StatCard => ({ id, who: id, source: "trip", trip: "t", round: 1, date: null, size: 18, submitted: true, course: "Pines", holes, ...extra });

test("hole table: every hole of a course with plays, average to par, birdies and bogeys", () => {
  const rows = holeTable([card("a", level({ 1: 5 })), card("b", level({ 1: 3 }))]);
  const one = rows.find((r) => r.course === "Pines" && r.hole === 1)!;
  assert.deepEqual(one, { course: "Pines", hole: 1, par: 4, plays: 2, avgToPar: 0, birdies: 1, bogeys: 1 });
  assert.equal(rows.length, 18);
});

test("hole table: cards in progress only when asked; cards with no course are left out", () => {
  const open = card("a", level({ 1: 6 }), { submitted: false });
  assert.equal(holeTable([open]).length, 0);
  assert.equal(holeTable([open], { includeInProgress: true }).find((r) => r.hole === 1)!.avgToPar, 2);
  assert.equal(holeTable([card("b", level(), { course: undefined })]).length, 0);
});

test("stretch table: three holes in a row on one card, averaged over cards", () => {
  const rows = stretchTable([card("a", level()), card("b", level())]);
  const first = rows.find((r) => r.from === 1)!;
  assert.deepEqual(first, { course: "Pines", from: 1, to: 3, plays: 2, avgToPar: 0 });
  const gap = stretchTable([card("c", level({ 2: null }))]);
  assert.equal(gap.some((r) => r.from === 1 || r.from === 2), false);
  assert.equal(gap.some((r) => r.from === 3), true);
});
