import assert from "node:assert/strict";
import { test } from "node:test";
import { courseLayout, edgeSummary, formInsight, playStyle, rowEdge, sinceText, teamFit, type EdgeRow } from "./matchupInsights.ts";
import type { ProfileHistoryRound } from "./playerRoundsRows.ts";
import { buildPlayerModel } from "./predictModel.ts";
import { headToHeadChances, matchStrokes } from "./tripCardOdds.ts";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const course = { par: PAR, rating: null, slope: null };

test("a better player is favoured gross, and net strokes close the gap", () => {
  const good = buildPlayerModel("a", "A", [], 2), weak = buildPlayerModel("b", "B", [], 18);
  const [win, halve, lose] = headToHeadChances([good], [weak], course, null);
  assert.ok(Math.abs(win + halve + lose - 1) < 1e-9);
  assert.ok(win > 0.8, `gross ${win}`);
  const { strokes, perHole } = matchStrokes([2, 18], course);
  assert.deepEqual(strokes, [0, 16]);
  const net = headToHeadChances([good], [weak], course, perHole)[0];
  assert.ok(net < win && net > 0.2 && net < 0.8, `net ${net}`);
});

test("pairs play best ball: two good players beat one good + one weak", () => {
  const g = (id: string) => buildPlayerModel(id, id, [], 5), w = buildPlayerModel("w", "w", [], 25);
  assert.ok(headToHeadChances([g("a"), g("b")], [g("c"), w], course, null)[0] > 0.5);
});

test("edges: only real gaps count as big, pairs use each side's better player", () => {
  const gir: EdgeRow = { id: "gir", label: "GIR", unit: "pct", higher: true, values: [40, 52] };
  const putts: EdgeRow = { id: "putts", label: "Putts per round", unit: "num", higher: false, values: [31.2, 31.6] };
  assert.deepEqual(rowEdge(gir, [0, 1]).side, 1);
  assert.equal(rowEdge(gir, [0, 1]).real, true);
  assert.equal(rowEdge(putts, [0, 1]).side, 0);
  assert.equal(rowEdge(putts, [0, 1]).real, false);
  const pairs: EdgeRow = { ...gir, values: [30, 60, 50, 50] };
  assert.equal(rowEdge(pairs, [0, 0, 1, 1]).side, 0);
  const sum = edgeSummary([gir, putts, { ...gir, id: "x", values: [null, 50] }], [0, 1]);
  assert.deepEqual(sum.wins, [1, 1]);
  assert.equal(sum.even, 0);
  assert.deepEqual(sum.top, [{ side: 1, label: "GIR", lead: "52%", trail: "40%", gap: "+12%" }]);
});

test("styles, team fit and course layout", () => {
  const stats = (birdies: number, doubles: number) => ({ scoring: { holes: 36, birdies, doubles }, scrambling: null, driving: null }) as never;
  assert.equal(playStyle(stats(2.4, 3)), "Birdie maker");
  assert.equal(playStyle(stats(0.5, 1)), "Steady");
  assert.equal(playStyle(null), null);
  assert.equal(teamFit("Birdie maker", "Steady")?.label, "Best fit");
  assert.equal(teamFit("Steady", "Steady")?.label, "Same style");
  assert.deepEqual(courseLayout(PAR).heavy, []);
  assert.deepEqual(courseLayout([...PAR.slice(0, 17), 3]).heavy, [3]);
});

test("form: last 5 newest first, consistency, blow-ups, best of last 10, time since", () => {
  const card = (doubles: number) => PAR.map((par, i) => ({ number: i + 1, par, strokes: par + (i < doubles ? 2 : 0) }));
  const r = (day: number, total: number, doubles = 0, holesPlayed = 18) =>
    ({ datePlayed: `2026-12-${String(day).padStart(2, "0")}`, total, holesPlayed, holes: card(doubles) }) as unknown as ProfileHistoryRound;
  const steady = formInsight([r(1, 80), r(2, 81, 2), r(3, 79), r(4, 80, 4), r(5, 82), r(6, 40, 0, 9)]);
  assert.deepEqual(steady.lastFive, [82, 80, 79, 81, 80]);
  assert.equal(steady.consistency, "Steady");
  assert.equal(steady.blowUps, 1.2);
  assert.equal(steady.bestRecent, 79);
  assert.equal(steady.lastPlayed, "2026-12-06");
  assert.equal(formInsight([r(1, 70), r(2, 90), r(3, 72), r(4, 88), r(5, 80)]).consistency, "Streaky");
  assert.equal(formInsight([r(1, 80)]).consistency, null);
  assert.deepEqual(formInsight([]), { lastFive: [], consistency: null, blowUps: null, lastPlayed: null, bestRecent: null });
  const today = new Date(2026, 11, 17);
  assert.equal(sinceText("2026-12-17", today), "Today");
  assert.equal(sinceText("2026-12-14", today), "3d");
  assert.equal(sinceText("2026-11-01", today), "7w");
  assert.equal(sinceText("2026-06-17", today), "6mo");
  assert.equal(sinceText(null, today), null);
});
