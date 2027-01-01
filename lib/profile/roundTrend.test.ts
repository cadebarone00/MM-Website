import { test } from "node:test";
import assert from "node:assert/strict";
import { pnlTotal, roundValue, trendPoints, type TrendRound } from "./roundTrend.ts";

const hole = (number: number, par: number, strokes: number, extra: Partial<TrendRound["holes"][number]> = {}) =>
  ({ number, par, strokes, putts: null, fairway: null, green: null, ...extra });
const round = (id: string, date: string, holes: TrendRound["holes"]): TrendRound => ({ id, datePlayed: date, course: { name: "Eagle Pointe" }, holes, total: holes.reduce((s, h) => s + h.strokes, 0), holesPlayed: 18 });

test("round values: to par, fairways (no par 3s), GIR, putts for a full 18 only, scrambling, par averages", () => {
  const r = round("a", "2026-11-01", [
    hole(1, 4, 4, { fairway: "center", green: "center", putts: 2 }),
    hole(2, 3, 4, { fairway: "left", green: "down", putts: 2 }),
    hole(3, 5, 5, { fairway: "right", green: "left", putts: 1 }),
  ]);
  assert.equal(roundValue(r, "score"), 1);
  assert.equal(roundValue(r, "fairways"), 50, "par 3 skipped: 1 of 2");
  assert.equal(roundValue(r, "gir"), 33);
  assert.equal(roundValue(r, "putts"), null, "three holes are not a round: putts are never scaled up to 18 (owner 2026-12-14)");
  const full = round("f", "2026-11-03", Array.from({ length: 18 }, (_, i) => hole(i + 1, 4, 4, { putts: i < 6 ? 1 : 2 })));
  assert.equal(roundValue(full, "putts"), 30, "a full 18 with every putt in: its own 30 putts");
  assert.equal(roundValue(r, "scrambling"), 50, "missed 2 greens, saved par on the 5");
  assert.equal(roundValue(r, "par3"), 4);
  assert.equal(roundValue(round("b", "2026-11-02", [hole(1, 4, 5)]), "putts"), null, "no putts recorded");
});

test("trend points: oldest first, last N rounds; P&L is a running total", () => {
  const rounds = ["2026-11-03", "2026-11-01", "2026-11-02"].map((d, i) => round(`personal:me:r${i}`, d, [hole(1, 4, 4 + i)]));
  assert.deepEqual(trendPoints(rounds, [], "score", null).map((p) => p.value), [1, 2, 0]);
  assert.deepEqual(trendPoints(rounds, [], "score", 2).map((p) => p.date), ["2026-11-02", "2026-11-03"]);
  const money = [{ roundKey: "r1", datePlayed: "2026-11-01", money: 10 }, { roundKey: "r0", datePlayed: "2026-11-03", money: -4 }];
  assert.deepEqual(trendPoints(rounds, money, "pnl", null).map((p) => [p.value, p.course]), [[10, "Eagle Pointe"], [6, "Eagle Pointe"]]);
  assert.equal(pnlTotal(money, null), 6);
  assert.equal(pnlTotal(money, 1), -4);
});

test("trendBestWorst / trendAxis (owner 2026-12-02): lower wins for score, higher for GIR; P&L by round", async () => {
  const { trendBestWorst, trendAxis } = await import("./roundTrend.ts");
  const pts = (values: number[]) => values.map((value, i) => ({ id: String(i), date: "2026-01-01", course: "", value }));
  assert.deepEqual(trendBestWorst(pts([5, -1, 9]), "score"), { best: -1, worst: 9 });
  assert.deepEqual(trendBestWorst(pts([40, 61, 22]), "gir"), { best: 61, worst: 22 });
  assert.deepEqual(trendBestWorst(pts([10, 4, 24]), "pnl"), { best: 20, worst: -6 }, "rounds: +10, −6, +20");
  assert.equal(trendBestWorst([], "score"), null);
  assert.deepEqual(trendAxis(pts([5, -1, 9]), "score"), [9, 4, -1]);
  assert.deepEqual(trendAxis(pts([3, 3]), "score"), [3]);
  assert.deepEqual(trendAxis(pts([10, -1]), "score"), [10, 5, -1], "no decimals: 4.5 → 5");
  assert.deepEqual(trendAxis(pts([33.5, 31]), "putts"), [34, 32, 31]);
  assert.deepEqual(trendAxis(pts([4.25, 3.5]), "par4"), [4.3, 3.9, 3.5], "par averages keep one decimal");
});
