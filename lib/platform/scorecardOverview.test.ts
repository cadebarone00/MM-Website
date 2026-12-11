import { test } from "node:test";
import assert from "node:assert/strict";
import { scorecardOverview } from "./scorecardOverview";

test("summary reports only entered scores in the selected nine, including a partial round", () => {
  const par = Array(18).fill(4);
  const strokes = Array<number | null>(18).fill(null);
  strokes[0] = 8; strokes[9] = 3; strokes[11] = 5;
  assert.deepEqual(scorecardOverview(strokes, par, [9, 18]), { thru: 2, toPar: 0, total: 8, holes: 9 });
  assert.deepEqual(scorecardOverview(Array(18).fill(null), par, [0, 18]), { thru: 0, toPar: null, total: null, holes: 18 });
});

test("statTotals: the Card's round summary adds up as stats go in", async () => {
  const { statTotals } = await import("./scorecardOverview.ts");
  const par = [4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
  const blank = <T,>() => Array.from({ length: 18 }, () => null as T | null);
  const stats = { putts: blank<number>(), fairways: blank<"center" | "left">(), greens: blank<"center" | "down">(), penalties: blank<{ fairway: boolean; green: boolean }>() };
  assert.deepEqual(statTotals(stats, par, [0, 18]), { putts: null, fairways: { hit: 0, of: 0 }, greens: { hit: 0, of: 0 }, penalties: 0 });
  stats.putts[0] = 2; stats.putts[1] = 1; stats.putts[10] = 3;
  stats.fairways[0] = "center"; stats.fairways[1] = "center"; stats.fairways[2] = "left"; // hole 2 is a par 3: not counted
  stats.greens[0] = "center"; stats.greens[1] = "down";
  stats.penalties[2] = { fairway: true, green: true }; stats.penalties[3] = { fairway: false, green: true };
  assert.deepEqual(statTotals(stats, par, [0, 18]), { putts: 6, fairways: { hit: 1, of: 2 }, greens: { hit: 1, of: 2 }, penalties: 3 });
  // Only the holes being played count (front nine).
  assert.deepEqual(statTotals(stats, par, [0, 9]).putts, 3);
});

test("statPercent: FWY / GIR as a whole-number percent", async () => {
  const { statPercent } = await import("./scorecardOverview.ts");
  assert.equal(statPercent({ hit: 0, of: 0 }), "—");
  assert.equal(statPercent({ hit: 5, of: 8 }), "63%");
  assert.equal(statPercent({ hit: 0, of: 3 }), "0%");
  assert.equal(statPercent({ hit: 14, of: 14 }), "100%");
});
