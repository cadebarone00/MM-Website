import { test } from "node:test";
import assert from "node:assert/strict";
import type { GolfMatchPairing } from "./golfTripPreviewFixture.ts";
import { matchBoxSummary, matchBoxView } from "./matchBoxView.ts";

const golfer = (name: string, thru = "") => ({ name, hcp: 0, thru, score: "", teeTime: "1:30 PM", course: "North" });
const pairing = (over: Partial<GolfMatchPairing> = {}, thru = "", lefts = ["Cade Barone"], rights = ["Nate Poe"]): GolfMatchPairing => ({
  round: 2, left: { golfers: lefts.map((n) => golfer(n, thru)), thru }, right: { golfers: rights.map((n) => golfer(n, thru)), thru }, gross: null, net: null, ...over });
const opts = { net: false, roundStarted: false, predictOn: false, showStats: false };

test("a match going: THRU holes, the leader's '2 UP' on their side only, the leader named", () => {
  const view = matchBoxView(pairing({ gross: { leader: "left", up: 2 } }, "Thru 11"), opts);
  assert.deepEqual([view.status.kind, view.leader, view.left.score, view.right.score], ["thru", "left", "2 UP", ""]);
  assert.equal(view.status.kind === "thru" ? view.status.holes : -1, 11);
  assert.deepEqual([view.left.names, view.right.names], [["Cade Barone"], ["Nate Poe"]]);
});

test("a finished match: the result shows on the winner's side; a halved one 'AS' on both", () => {
  const won = matchBoxView(pairing({ gross: { leader: "right", up: 3 }, result: "3&2" }, "F"), opts);
  assert.deepEqual([won.status.kind, won.leader, won.left.score, won.right.score], ["final", "right", "", "3&2"]);
  const halved = matchBoxView(pairing({ gross: { leader: null, up: 0 }, result: "AS" }, "F"), opts);
  assert.deepEqual([halved.leader, halved.left.score, halved.right.score], [null, "AS", "AS"]);
});

test("not started: the tee time, no leader, no scores", () => {
  const view = matchBoxView(pairing({ gross: { leader: "left", up: 1 } }), opts);
  assert.deepEqual([view.status.kind, view.leader, view.left.score, view.right.score], ["tee", null, "", ""]);
  assert.equal(view.status.kind === "tee" ? view.status.time : "", "1:30 PM");
});

test("a round that has teed off shows under way even before its first hole", () => {
  assert.equal(matchBoxView(pairing(), { ...opts, roundStarted: true }).status.kind, "thru");
});

test("net uses the net standing (falling back to gross when there is none yet)", () => {
  const p = pairing({ gross: { leader: "right", up: 1 }, net: { leader: "left", up: 2 } }, "Thru 9");
  assert.equal(matchBoxView(p, { ...opts, net: true }).left.score, "2 UP");
  assert.equal(matchBoxView(pairing({ gross: { leader: "right", up: 1 } }, "Thru 9"), { ...opts, net: true }).right.score, "1 UP");
});

test("win chance only with Predict on; stats only with Player Stats on", () => {
  const p = pairing({ gross: { leader: "left", up: 2 } }, "Thru 11");
  assert.equal(matchBoxView(p, opts).winPct, null);
  const on = matchBoxView(p, { ...opts, predictOn: true, showStats: true });
  assert.ok(on.winPct !== null && on.winPct > 50 && on.winPct <= 97, `a 2 UP lead is favoured: ${on.winPct}`);
  assert.deepEqual(on.stats, [undefined, undefined]);
  assert.equal(matchBoxView(p, opts).stats, null);
});

test("a match's own side scores (imported trips: points) replace the computed ones, as on the Golf tab", () => {
  const view = matchBoxView({ ...pairing({ gross: { leader: "left", up: 2 } }, "Thru 11"), sideScores: ["2 PTS", "1 PTS"] }, opts);
  assert.deepEqual([view.left.score, view.right.score], ["2 PTS", "1 PTS"]);
});

test("a one-line summary for a screen reader: who is ahead, thru, the result, or the tee time", () => {
  const going = matchBoxView(pairing({ gross: { leader: "left", up: 2 } }, "Thru 11"), opts);
  assert.equal(matchBoxSummary(going, 3), "Match 3: Cade Barone against Nate Poe. Cade Barone 2 UP thru 11");
  const level = matchBoxView(pairing({ gross: { leader: null, up: 0 } }, "Thru 5"), opts);
  assert.equal(matchBoxSummary(level, 3), "Match 3: Cade Barone against Nate Poe. All square thru 5");
  const won = matchBoxView(pairing({ gross: { leader: "right", up: 3 }, result: "3&2" }, "F"), opts);
  assert.equal(matchBoxSummary(won, 3), "Match 3: Cade Barone against Nate Poe. Nate Poe won 3&2");
  const halved = matchBoxView(pairing({ gross: { leader: null, up: 0 }, result: "AS" }, "F"), opts);
  assert.equal(matchBoxSummary(halved, 3), "Match 3: Cade Barone against Nate Poe. Halved");
  assert.equal(matchBoxSummary(matchBoxView(pairing(), opts), 3), "Match 3: Cade Barone against Nate Poe. Tees off 1:30 PM");
  const pair = matchBoxView(pairing({ gross: { leader: "left", up: 1 } }, "Thru 9", ["Cade Barone", "Cam Latto"], ["Nate Poe", "Sam Roe"]), opts);
  assert.equal(matchBoxSummary(pair, 1), "Match 1: Cade Barone and Cam Latto against Nate Poe and Sam Roe. Cade Barone and Cam Latto 1 UP thru 9");
});

test("a pair's names and a missing right side (a bye)", () => {
  const pair = matchBoxView(pairing({}, "", ["Cade Barone", "Cam Latto"], ["Nate Poe", "Sam Roe"]), opts);
  assert.deepEqual([pair.left.names, pair.right.names], [["Cade Barone", "Cam Latto"], ["Nate Poe", "Sam Roe"]]);
  const bye = matchBoxView({ ...pairing(), right: undefined }, opts);
  assert.deepEqual([bye.right.names, bye.right.fallback], [[], "—"]);
});

test("a Net round on a real trip has only a net standing: a box asked for gross shows it, never no leader", () => {
  const view = matchBoxView(pairing({ gross: null, net: { leader: "right", up: 1 } }, "Thru 6"), opts);
  assert.deepEqual([view.status.kind, view.leader, view.left.score, view.right.score], ["thru", "right", "", "1 UP"]);
  // A Gross round is unchanged: gross wins whenever there is one.
  const gross = matchBoxView(pairing({ gross: { leader: "left", up: 2 }, net: { leader: "right", up: 1 } }, "Thru 6"), opts);
  assert.equal(gross.leader, "left");
});
