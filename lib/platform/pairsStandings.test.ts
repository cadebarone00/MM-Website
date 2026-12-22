import assert from "node:assert/strict";
import test from "node:test";
import { matchStanding, pairHoles, pairName, pairsStandings, type PairsRoundInput } from "./pairsStandings";

const par = Array.from({ length: 18 }, () => 4);
const card = (fn: (h: number) => number | null) => Array.from({ length: 18 }, (_, h) => fn(h));
const pairs = [["Ann", "Ben"], ["Cal", "Dee"], ["Eve", "Fay"]];

test("a pair's hole score is its better score (net strokes off first)", () => {
  const round: PairsRoundInput = { number: 1, par, matches: [], holes: { Ann: card(() => 5), Ben: card((h) => h === 0 ? 3 : 6) }, received: { Ann: card(() => 1) as number[] } };
  const holes = pairHoles(["Ann", "Ben"], round);
  assert.equal(holes[0], 3, "Ben's 3");
  assert.equal(holes[1], 4, "Ann's net 4");
});

test("match standing: live, closed out early, halved", () => {
  const live = matchStanding(card((h) => h < 5 ? 4 : null), card((h) => h < 5 ? (h < 2 ? 5 : 4) : null));
  assert.deepEqual([live.lead, live.final, live.status], [2, false, "2 UP thru 5"]);
  const closed = matchStanding(card((h) => h < 15 ? 3 : null), card((h) => h < 15 ? 4 : null));
  assert.deepEqual([closed.final, closed.status], [true, "15&3"]);
  assert.equal(matchStanding(card(() => 4), card(() => 4)).status, "Halved");
});

test("match play (owner 2026-12-08): win 1, halve ½, ranked by points; a pair without a match sits that round out", () => {
  const r1: PairsRoundInput = { number: 1, par, matches: [[0, 1]], holes: { Ann: card(() => 3), Ben: card(() => 5), Cal: card(() => 4), Dee: card(() => 5), Eve: card(() => 4), Fay: card(() => 4) } };
  const r2: PairsRoundInput = { number: 2, par, matches: [[1, 2]], holes: { Cal: card(() => 4), Dee: card(() => 4), Eve: card(() => 4), Fay: card(() => 5) } };
  const rows = pairsStandings({ pairs, rounds: [r1, r2], mode: "match" });
  assert.deepEqual(rows.map((r) => [pairName(r.names), r.points, r.place]), [["Ann & Ben", 1, 1], ["Cal & Dee", 0.5, 2], ["Eve & Fay", 0.5, 2]]);
  const cal = rows.find((r) => r.pair === 1)!;
  assert.deepEqual([cal.won, cal.lost, cal.halved], [0, 1, 1]);
  assert.equal(rows.find((r) => r.pair === 0)!.rounds[1].vs, null, "no match in round 2");
});

test("score mode: each pair's best-ball score to par over the trip, lowest first; today = latest round", () => {
  const r1: PairsRoundInput = { number: 1, par, matches: [], holes: { Ann: card(() => 4), Cal: card(() => 5), Eve: card((h) => h < 9 ? 3 : null) } };
  const rows = pairsStandings({ pairs, rounds: [r1], mode: "score" });
  assert.deepEqual(rows.map((r) => [r.pair, r.toPar, r.thru, r.place]), [[2, -9, 9, 1], [0, 0, 18, 2], [1, 18, 18, 3]]);
});

test("how a Pairs trip competes follows Settings → Scoring; older trips keep pairsMode (owner 2026-12-21)", async () => {
  const { pairsModeOf } = await import("./pairsStandings.ts");
  assert.equal(pairsModeOf({ teamWinBy: "points" }), "match");
  assert.equal(pairsModeOf({ teamWinBy: "strokes", pairsMode: "match" }), "score", "the Scoring pick wins");
  assert.equal(pairsModeOf({ teamWinBy: "counting" }), "score");
  assert.equal(pairsModeOf({ pairsMode: "score" }), "score", "saved before the switch");
  assert.equal(pairsModeOf({}), "match");
  assert.equal(pairsModeOf(null), "match");
});
