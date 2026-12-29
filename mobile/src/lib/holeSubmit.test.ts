import { test } from "node:test";
import assert from "node:assert/strict";
import { holeButton, holeStatsOf, holeToSubmit, withHoleStats } from "./holeSubmit.ts";

const blank = <T,>() => Array.from({ length: 18 }, () => null as T | null);
const noStats = () => ({ putts: blank<number>(), fairways: blank<"center">(), greens: blank<"center">(), penalties: blank<{ fairway: boolean; green: boolean }>() });

test("an untouched hole submits par for me and the player I mark", () => {
  const people = [{ key: "me", strokes: blank<number>() }, { key: "them", strokes: blank<number>() }];
  const out = holeToSubmit(people, 2, 4, undefined, noStats());
  assert.deepEqual(out.strokes, { me: 4, them: 4 });
  assert.deepEqual(out.changed, ["me", "them"]);
  assert.equal(out.statsChanged, false);
});

test("my change wins over the saved score, and an unchanged saved score is not sent again", () => {
  const mine = blank<number>(); mine[2] = 5;
  const theirs = blank<number>(); theirs[2] = 3;
  const out = holeToSubmit([{ key: "me", strokes: mine }, { key: "them", strokes: theirs }], 2, 4, { strokes: { me: 6 } }, noStats());
  assert.deepEqual(out.strokes, { me: 6, them: 3 });
  assert.deepEqual(out.changed, ["me"]);
});

test("a saved score that is put back to itself changes nothing", () => {
  const mine = blank<number>(); mine[0] = 4;
  assert.deepEqual(holeToSubmit([{ key: "me", strokes: mine }], 0, 4, { strokes: { me: 4 } }, noStats()).changed, []);
});

test("drafted stats land on that hole only", () => {
  const stats = noStats(); stats.putts[1] = 2;
  const out = holeToSubmit([{ key: "me", strokes: blank<number>() }], 4, 3, { stats: { putts: 1, fairway: null, green: "center", penalties: { fairway: false, green: true } } }, stats);
  assert.equal(out.statsChanged, true);
  assert.equal(out.stats.putts[4], 1);
  assert.equal(out.stats.putts[1], 2);
  assert.equal(out.stats.greens[4], "center");
  assert.deepEqual(out.stats.penalties[4], { fairway: false, green: true });
  assert.equal(stats.putts[4], null, "the saved stats are not changed in place");
  assert.deepEqual(holeStatsOf(out.stats, 4), { putts: 1, fairway: null, green: "center", penalties: { fairway: false, green: true } });
  assert.equal(withHoleStats(out.stats, 4, { putts: null, fairway: null, green: null, penalties: null }).putts[4], null);
});

test("Finish Round only on the last hole of play", () => {
  const from1 = Array.from({ length: 18 }, (_, h) => h);
  const from10 = [...from1.slice(9), ...from1.slice(0, 9)];
  assert.equal(holeButton(from1, 16), "Submit Hole");
  assert.equal(holeButton(from1, 17), "Finish Round");
  assert.equal(holeButton(from10, 17), "Submit Hole");
  assert.equal(holeButton(from10, 8), "Finish Round");
  assert.equal(holeButton(from1.slice(0, 9), 8), "Finish Round");
});
