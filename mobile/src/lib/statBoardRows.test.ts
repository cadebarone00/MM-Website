/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import type { BoardStat, HoleStat } from "@/lib/platform/tripInsights";
import { boardPlaces, holeRows, playerRows, roundRows, statValue } from "./statBoardRows.ts";

const hole = (n: number, avgToPar: number, extra: Partial<HoleStat> = {}): HoleStat => ({ course: "Pines", hole: n, par: 4, plays: 2, avgToPar, birdies: 0, bogeys: 0, ...extra });
const stat = (values: number[], live: boolean[] = []): BoardStat => ({ id: "parsTotal", label: "Pars", detail: "", unit: "count", group: "Totals", higher: true,
  ranking: values.map((value, i) => ({ profileId: `p${i}`, name: `P${i}`, value, live: live[i] ?? false })) });

test("hole rows: hardest first, with par, plays and a 2-decimal to par", () => {
  const rows = holeRows([hole(7, 0.5), hole(3, 0), hole(1, -0.5)], "hard");
  assert.deepEqual(rows.map((r) => r.title), ["Pines #7", "Pines #3", "Pines #1"]);
  assert.equal(rows[0].sub, "Par 4  2 played");
  assert.equal(rows[0].value, "+0.50");
  assert.equal(rows[1].value, "E");
  assert.equal(rows[2].value, "−0.50");
  assert.deepEqual(holeRows([hole(7, 0.5), hole(1, -0.5)], "easy").map((r) => r.title), ["Pines #1", "Pines #7"]);
  assert.deepEqual(rows[0].open, { kind: "holes", title: "Hardest hole", course: "Pines", from: 7, to: 7 });
});

test("birdie rows rank by rate and read 'n of plays'", () => {
  const rows = holeRows([hole(1, 0, { birdies: 1, plays: 4 }), hole(2, 0, { birdies: 2, plays: 2 })], "birdies");
  assert.deepEqual(rows.map((r) => [r.title, r.value]), [["Pines #2", "2 of 2"], ["Pines #1", "1 of 4"]]);
});

test("an all-tied stat gives T1 for everyone; a live player row is live", () => {
  const rows = playerRows(stat([0, 0, 0], [false, true, false]));
  assert.deepEqual(boardPlaces(rows), ["T1", "T1", "T1"]);
  assert.equal(rows[1].live, true);
  assert.deepEqual(boardPlaces(playerRows(stat([18, 16, 16, 12]))), ["1", "T2", "T2", "4"]);
});

test("empty stat gives no rows; values read like the Stats tab", () => {
  assert.deepEqual(playerRows(stat([])), []);
  assert.equal(statValue("pct", 42), "42%");
  assert.equal(statValue("toPar", 3), "+3");
  assert.equal(statValue("toPar", -1.25), "−1.25");
  assert.equal(statValue("strokes", 72), "72");
  assert.equal(statValue("num", 31.25), "31.3");
});

test("round rows: each player's card, best or worst first", () => {
  const list = [{ name: "Ann", course: "Pines", total: 71, toPar: -1, index: 0, live: false, roundNumber: 3 }, { name: "Ben", course: "Pines", total: 80, toPar: 8, index: 1, live: true }];
  const best = roundRows(list, "best");
  assert.deepEqual(best.map((r) => [r.title, r.sub, r.value]), [["Ann", "Pines  Round 3", "71 (−1)"], ["Ben", "Pines", "80 (+8)"]]);
  assert.equal(roundRows(list, "worst")[0].title, "Ben");
  assert.equal(best[1].live, true);
});

test("places follow the number shown: two +3.3s tie", () => {
  const s: BoardStat = { ...stat([]), unit: "toPar", higher: false, ranking: [{ profileId: "a", name: "A", value: 3.26, live: false }, { profileId: "b", name: "B", value: 3.34, live: false }] };
  const rows = playerRows(s);
  assert.deepEqual(rows.map((r) => r.value), ["+3.3", "+3.3"]);
  assert.deepEqual(boardPlaces(rows), ["T1", "T1"]);
});
