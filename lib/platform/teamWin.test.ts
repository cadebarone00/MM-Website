import { test } from "node:test";
import assert from "node:assert/strict";
import { countedPerTeam, teamStrokeRoundsOf, teamStrokeTotals, teamWinOf, toParLabel } from "./teamWin.ts";
import { countingResult } from "./countingScores.ts";
import { validSetup } from "./savedTripSetup.ts";
import { tripBuilderSetupValues } from "./tripBuilderSetup.ts";
import { priceTrip, type Market, type TripSetup } from "./predictBets.ts";
import type { ProfileHistoryRound } from "./playerRoundsRows";

/** Team wins by Points / Total Strokes / Counting Strokes (owner 2026-12-10). */

test("the setting: missing = Points; Counting Strokes keeps its count; bad values fall back", () => {
  assert.deepEqual(teamWinOf({}), { by: "points", count: 4 });
  assert.deepEqual(teamWinOf({ teamWinBy: "counting", teamWinCount: 3 }), { by: "counting", count: 3 });
  assert.deepEqual(teamWinOf({ teamWinBy: "loud", teamWinCount: 99 }), { by: "points", count: 4 });
  assert.equal(validSetup({ teamWinBy: "strokes", teamWinCount: 2 }), true);
  assert.equal(validSetup({ teamWinBy: "most" }), false);
  assert.equal(validSetup({ teamWinCount: 0 }), false);
});

test("scores counted per team: Total Strokes = the smaller team's size; Counting Strokes = the count", () => {
  assert.equal(countedPerTeam({ by: "strokes", count: 4 }, [4, 4]), 4);
  assert.equal(countedPerTeam({ by: "strokes", count: 4 }, [5, 4]), 4);
  assert.equal(countedPerTeam({ by: "counting", count: 3 }, [5, 4]), 3);
});

const PAR = Array.from({ length: 18 }, () => 4);
const card = (over: number, played = 18) => PAR.map((p, h) => (h < played ? p + (h < Math.abs(over) ? Math.sign(over) : 0) : null));

test("Total Strokes: uneven teams drop the bigger team's worst score; totals add across rounds; lower leads", () => {
  // Team A: +1, +2, +5 (3 players); Team B: +3, +4 (2 players) → each counts 2: A = +3, B = +7.
  const holes = { a1: card(1), a2: card(2), a3: card(5), b1: card(3), b2: card(4) };
  const round = countingResult({ teams: [["a1", "a2", "a3"], ["b1", "b2"]], holes, par: PAR, count: 2, points: 0 });
  assert.equal(round.teams[0].toPar, 3);
  assert.equal(round.teams[1].toPar, 7);
  assert.deepEqual(teamStrokeTotals([{ result: round }, { result: round }]), [6, 14]);
  assert.equal(toParLabel(-12), "−12");
  assert.equal(toParLabel(0), "E");
});

test("totals so far: a team with no scores yet shows nothing; a partly played round counts its holes", () => {
  const holes = { a1: card(-2, 9), b1: card(0, 0) };
  const round = countingResult({ teams: [["a1"], ["b1"]], holes, par: PAR, count: 1, points: 0 });
  assert.deepEqual(teamStrokeTotals([{ result: round }]), [-2, null]);
});

const draft = (extra: Record<string, string>) => ({
  tripName: "Bandon 2027", destination: "Bandon, OR", startDate: "2027-10-14", endDate: "2027-10-17", playerCount: "8",
  golfDays: "1", day1Date: "2027-10-14", day1Rounds: "1", ...extra,
});

test("builder: How is it won? saves the individual type and the team win choice", () => {
  const values = tripBuilderSetupValues(draft({ competing: "yes", competeType: "both", teamStructure: "two-teams", individualWinBy: "Stableford", teamWinBy: "counting", teamWinCount: "3" }))!;
  assert.equal(validSetup(values), true);
  assert.deepEqual(values.localCompetitionType, { individual: "Stableford", team: "2 Teams" });
  assert.equal(values.teamWinBy, "counting");
  assert.equal(values.teamWinCount, 3);
  const skipped = tripBuilderSetupValues(draft({ competing: "yes", competeType: "both", teamStructure: "two-teams" }))!;
  assert.equal((skipped.localCompetitionType as { individual: string }).individual, "Stroke Play");
  assert.equal(skipped.teamWinBy, undefined, "Points is the default and isn't saved");
});

// Predict: a strokes trip with no matches still has Team Winner, and the better team is favoured.
function history(over: number): ProfileHistoryRound[] {
  return Array.from({ length: 12 }, (_, n) => {
    const holes = PAR.map((par, i) => ({ number: i + 1, par, strokes: par + (i < over ? 1 : 0), putts: null, fairway: null, green: null }));
    return { id: `r${n}`, holesPlayed: 18, holes, total: holes.reduce((a, h) => a + h.strokes, 0) } as unknown as ProfileHistoryRound;
  });
}
test("Predict: Team Winner by strokes favours the lower-scoring team; no point-earner bets without matches", () => {
  const course = { par: PAR, rating: 72, slope: 113 };
  const setup: TripSetup = {
    teamNames: ["Low", "High"], teamEvent: true,
    players: [
      { id: "a", name: "A", team: 0, rounds: history(2), handicapIndex: 2 }, { id: "b", name: "B", team: 0, rounds: history(4), handicapIndex: 4 },
      { id: "c", name: "C", team: 1, rounds: history(14), handicapIndex: 14 }, { id: "d", name: "D", team: 1, rounds: history(16), handicapIndex: 16 },
    ],
    rounds: [{ course, matches: [] }, { course, matches: [] }],
    teamStrokes: { count: 2, rounds: [{ net: false }, { net: false }] },
  };
  const markets = priceTrip(setup, 2000, 3);
  const winner = markets.find((m) => m.bet === "teamWinner" && !m.span) as Extract<Market, { kind: "outcomes" }>;
  assert.ok(winner, "Team Winner is offered");
  assert.equal(winner.outcomes.find((o) => o.id === "team0")!.chance > 0.8, true, "the low team is a big favourite");
  assert.ok(!markets.some((m) => m.bet === "topPointEarner"), "no points to earn");
  assert.ok(markets.some((m) => m.bet === "teamSpread"));
});

test("per round (round Comp tab, owner 2026-12-16): Counts For Team off leaves a round out; Gross / Net decides net", () => {
  const basis = { startDate: "2027-04-22", endDate: "2027-04-24", rounds: [1, 2, 3].map((n) => ({ roundNumber: n, dayNumber: n, playDate: `2027-04-2${n + 1}`, courseName: "C" })) };
  const values = { dayCount: 3, teamWinBy: "strokes", compRounds: { "1-0": false },
    compFormats: { "0-0": { format: "Singles", matchType: "Stroke Play", scoring: "Gross" }, "2-0": { format: "Singles", matchType: "Stroke Play", scoring: "Net" } } };
  const rounds = teamStrokeRoundsOf(values, basis as never);
  assert.deepEqual([...rounds.entries()], [[1, { net: false }], [3, { net: true }]]);
});

test("Total Strokes end to end: a Gross round and a Net round add up; net takes the strokes off", () => {
  const teams: [string[], string[]] = [["a1", "a2"], ["b1", "b2"]];
  const gross = countingResult({ teams, holes: { a1: card(2), a2: card(0), b1: card(1), b2: card(-1) }, par: PAR, count: 2, points: 0 });
  const received = { a1: PAR.map((_, h) => (h < 3 ? 1 : 0)), a2: PAR.map(() => 0), b1: PAR.map(() => 0), b2: PAR.map(() => 0) };
  const net = countingResult({ teams, holes: { a1: card(3), a2: card(0), b1: card(0), b2: card(0) }, par: PAR, count: 2, points: 0, received });
  assert.deepEqual([gross.teams[0].toPar, gross.teams[1].toPar], [2, 0]);
  assert.deepEqual([net.teams[0].toPar, net.teams[1].toPar], [0, 0]);
  assert.deepEqual(teamStrokeTotals([{ result: gross }, { result: net }]), [2, 0]);
});
