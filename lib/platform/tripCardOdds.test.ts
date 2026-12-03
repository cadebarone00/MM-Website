import assert from "node:assert/strict";
import test from "node:test";
import type { ProfileHistoryRound } from "./playerRoundsRows";
import { priceTrip, type Market, type TripSetup } from "./predictBets";
import { buildCardModels, cardOdds, nextMatchFor } from "./tripCardOdds";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const course = { par: PAR, rating: 72, slope: 113 };
function history(over: number[]): ProfileHistoryRound[] {
  return Array.from({ length: 12 }, (_, n) => {
    const holes = PAR.map((par, i) => ({ number: i + 1, par, strokes: par + over[(i + n) % over.length], putts: null, fairway: null, green: null }));
    return { id: `r${n}`, holesPlayed: 18, holes, total: holes.reduce((a, h) => a + h.strokes, 0) } as unknown as ProfileHistoryRound;
  });
}
const players = [
  { id: "a", name: "Ace", team: 0 as const, rounds: history([0, 0, -1, 0, 1, 0]), handicapIndex: 3 },
  { id: "b", name: "Bo", team: 0 as const, rounds: history([1, 0, 1, 2, 0, 1]), handicapIndex: 14 },
  { id: "c", name: "Cy", team: 1 as const, rounds: history([1, 1, 2, 1, 0, 2]), handicapIndex: 20 },
  { id: "d", name: "Di", team: 1 as const, rounds: history([2, 1, 2, 3, 1, 2]), handicapIndex: 28 },
];
const trip: TripSetup = {
  players, teamNames: ["Maroon", "Gold"], teamEvent: true,
  rounds: [
    { course, matches: [{ left: ["a"], right: ["c"], points: 1, nassau: false }, { left: ["b"], right: ["d"], points: 1, nassau: false, net: true }] },
    { course, matches: [{ left: ["a", "b"], right: ["c", "d"], points: 2, nassau: true }] },
  ],
};
const sum = (c: number[]) => c.reduce((a, b) => a + b, 0);
const near = (a: number, b: number, tol: number, what: string) => assert.ok(Math.abs(a - b) <= tol, `${what}: exact ${a.toFixed(3)} vs Predict ${b.toFixed(3)}`);
const predictTeam = (setup: TripSetup) => {
  const m = priceTrip(setup, 20000, 11).find((x) => x.bet === "teamWinner") as Extract<Market, { kind: "outcomes" }>;
  const get = (id: string) => m.outcomes.find((o) => o.id === id)?.chance ?? 0;
  return [get("team0"), get("tie"), get("team1")];
};

test("chances add up to 1 and the better players are favoured", () => {
  const odds = cardOdds(trip);
  assert.ok(odds.team);
  near(sum(odds.team!), 1, 1e-9, "team adds up");
  for (const round of odds.matches) for (const m of round) near(sum(m.chances), 1, 1e-9, "match adds up");
  assert.ok(odds.team![0] > odds.team![2], "Maroon favoured");
  assert.ok(odds.matches[0][0].chances[0] > 0.5, "Ace (3) beats Cy (20) gross more often than not");
});

test("matches the Predict tab's pretend-rounds numbers (before the trip)", () => {
  const exact = cardOdds(trip).team!;
  const sim = predictTeam(trip);
  near(exact[0], sim[0], 0.02, "Maroon wins");
  near(exact[2], sim[2], 0.02, "Gold wins");
});

test("matches Predict mid-round with live scores locked in", () => {
  const live: TripSetup = {
    ...trip, currentRound: 0,
    live: { holes: { a: [[5, 6, 4, 5, 5, 5]], c: [[4, 5, 3, 4, 4, 4]], b: [[5, 5]], d: [[6, 6]] } },
  };
  const exact = cardOdds(live);
  const sim = priceTrip(live, 20000, 5).find((x) => x.bet === "todayMatches") as Extract<Market, { kind: "matches" }>;
  // 0.04: Predict also plays out good / bad days and blow-ups (owner audit 2026-12-03); the card is the quick exact version.
  near(exact.matches[0][0].chances[0], sim.matches[0].chances[0], 0.04, "Ace (6 down) wins");
  near(exact.matches[0][1].chances[0], sim.matches[1].chances[0], 0.04, "Bo wins net");
  const team = predictTeam(live);
  near(exact.team![0], team[0], 0.04, "Maroon wins (live)");
});

test("a decided match is certain and my next match skips it", () => {
  // Cy wins the first 10 holes: 10&8, decided.
  const decided: TripSetup = { ...trip, currentRound: 0, live: { holes: { a: [PAR.slice(0, 10).map((p) => p + 2)], c: [PAR.slice(0, 10).map((p) => p - 1)] } } };
  const odds = cardOdds(decided);
  assert.equal(odds.matches[0][0].done, true);
  near(odds.matches[0][0].chances[2], 1, 1e-9, "Cy certain");
  const next = nextMatchFor(decided, odds, "a");
  assert.deepEqual([next?.round, next?.index, next?.side], [1, 0, "left"]);
  const cy = nextMatchFor(decided, odds, "c");
  assert.equal(cy?.side, "right");
  near(cy!.chances[0], odds.matches[1][0].chances[2], 1e-12, "seen from Cy's side");
  near(sum(cy!.chances), 1, 1e-9, "Cy's next adds up");
  assert.equal(nextMatchFor(decided, odds, "nobody"), null);
});

test("no team matches → no team odds", () => {
  const solo = cardOdds({ ...trip, teamEvent: false });
  assert.equal(solo.team, null);
});

test("fast: a full trip re-works in a few milliseconds once profiles are built", () => {
  const models = buildCardModels(trip);
  const start = performance.now();
  for (let i = 0; i < 50; i++) cardOdds(trip, models);
  const each = (performance.now() - start) / 50;
  assert.ok(each < 100, `took ${each.toFixed(2)} ms per update`);
  console.log(`cardOdds: ${each.toFixed(2)} ms per update`);
});
