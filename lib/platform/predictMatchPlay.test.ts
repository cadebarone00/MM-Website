import assert from "node:assert/strict";
import test from "node:test";
import { priceTrip, type Market, type TripSetup } from "./predictBets";
import { matchHoles, matchMove, matchShifts, openShare, PAST_POINTS, pointsEdge, pointsSwing } from "./predictMatchPlay";
import { predictPlayers, predictProfilesFromJson } from "./predictProfiles";
import { buildPlayerModel, seeded, simulateTrip } from "./predictModel";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5], course = { par: PAR, rating: 72, slope: 113 };
const near = (a: number, b: number, by: number, what: string) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} is about ${b}`);
const trip = (edge?: number, live?: TripSetup["live"]): TripSetup => ({
  players: [["Ace", 0, 5], ["Bo", 0, 10], ["Cy", 1, 10], ["Di", 1, 10]].map(([id, team, hcp]) => ({ id: String(id), name: String(id), team: team as 0 | 1, rounds: [], handicapIndex: Number(hcp), ...(id === "Bo" && edge ? { pointsEdge: edge } : {}) })),
  teamNames: ["A", "B"], teamEvent: true, ...(live ? { live } : {}),
  rounds: [{ course, matches: [{ left: ["Ace"], right: ["Cy"], points: 1, nassau: false }, { left: ["Bo"], right: ["Di"], points: 1, nassau: false }] }],
});
const chances = (m: Market[], bet: string) => Object.fromEntries((m.find((x) => x.bet === bet) as Extract<Market, { kind: "outcomes" }>).outcomes.map((o) => [o.id, o.chance]));

const before: number[] = [], after: number[] = [];
test("in a match half the skill gap counts; holes already played never change", () => {
  assert.deepEqual(matchShifts([0.2, 0.6]).map((x) => Math.round(x * 100) / 100), [0.1, -0.1]);
  const model = buildPlayerModel("x", "x", [], 10), move = matchMove(model, 0.1), rand = seeded(3), real = simulateTrip([model], [{ par: PAR, rating: null, slope: null }], 4000, 5, (_s, _r, [holes]) => {
    const now = matchHoles(holes, PAR, move, undefined, rand);
    before.push(...holes.map((x, h) => x - PAR[h])); after.push(...now.map((x, h) => x - PAR[h]));
    assert.ok(now.every((x, h) => x >= holes[h] && x >= 1), "a shift for the worse never helps a hole");
  });
  const mean = (l: number[]) => l.reduce((a, x) => a + x, 0) / l.length, spread = (l: number[]) => { const m = mean(l); return Math.sqrt(mean(l.map((x) => (x - m) ** 2))); };
  assert.ok(real); near(mean(after) - mean(before), 0.1, 0.015, "a tenth of a stroke a hole"); near(spread(after), spread(before), 0.05, "the same swing");
  const holes = Array(18).fill(5);
  assert.deepEqual(matchHoles(holes, PAR, move, holes, rand), holes, "all played");
  assert.deepEqual(matchHoles(holes, PAR, move, [5, 5], rand).slice(0, 2), [5, 5], "holes played stay");
});

test("past points move Points Earned only: every other bet stays exactly the same", () => {
  const without = priceTrip(trip(), 6000), given = priceTrip(trip(0.1), 6000), points = ["topPointEarner", "bottomPointEarner"];
  assert.ok(chances(given, points[0]).Bo > chances(without, points[0]).Bo + 0.03, "more points = more often the top earner");
  assert.ok(chances(given, points[1]).Bo < chances(without, points[1]).Bo - 0.03, "and less often the lowest");
  const others = (m: Market[]) => m.filter((x) => ![...points, "playerPoints"].includes(x.bet));
  assert.deepEqual(others(given), others(without));
});

test("a decided match never moves, even with holes left blank", () => {
  // Di wins the first 10 holes: 10&8. Bo's past points can't bring any of it back.
  const live = { holes: { Bo: [PAR.slice(0, 10).map((p) => p + 2)], Di: [PAR.slice(0, 10).map((p) => p - 1)] } };
  const without = priceTrip(trip(undefined, live), 3000), given = priceTrip(trip(0.4, live), 3000);
  assert.deepEqual(chances(given, "topPointEarner"), chances(without, "topPointEarner"));
  const holes = { 0: Array(18).fill(4), 1: Array(18).fill(4) };
  assert.equal(openShare(holes, [0], [1], [Array(9).fill(4), Array(9).fill(4)], 0, 18, null), 0.5, "all square after 9");
  assert.equal(openShare(holes, [0], [1], [holes[0], holes[1]], 0, 18, null), 0);
});

test("the edge: few matches count little, no past matches = none, and it reaches the phone's odds", () => {
  const cam = PAST_POINTS["cam-latto"];
  assert.equal(pointsEdge("cam-latto"), 0, "off for now (owner 2026-12-29)");
  near(pointsEdge("cam-latto", true), (cam.won - cam.expected) / (cam.matches + 30), 1e-9, "edge");
  for (const x of Object.keys(PAST_POINTS)) assert.ok(Math.abs(pointsEdge(x, true)) < 0.1, `${x} is a small nudge`);
  assert.deepEqual([pointsEdge("new-player", true), pointsEdge(null, true), pointsEdge("constructor", true)], [0, 0, 0]);
  assert.deepEqual([pointsSwing(0.1, 1, 0.19), pointsSwing(-0.1, 1, 0.19), pointsSwing(0.1, 1, 0.21), pointsSwing(0.1, 0, 0)], [1, 0, null, null]);
  const players = predictPlayers([{ name: "Cam", rounds: [], handicapIndex: 5, pointsEdge: 0.06 }, { name: "New", rounds: [], handicapIndex: 5, pointsEdge: 0 }]);
  const read = predictProfilesFromJson(JSON.parse(JSON.stringify({ players, rounds: [] })))!.players;
  assert.deepEqual([read.Cam.pointsEdge, read.New.pointsEdge], [0.06, undefined]);
});
