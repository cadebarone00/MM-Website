import assert from "node:assert/strict";
import test from "node:test";
import type { ProfileHistoryRound } from "./playerRoundsRows";
import type { GolfMatchPreview } from "./golfTripPreviewFixture";
import { priceTrip, type Market, type TripSetup } from "./predictBets";
import { tripSetupFromPreview } from "./predictFromPreview";
import { predictPlayers, predictProfilesFromJson } from "./predictProfiles";

const PAR = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const course = { par: PAR, rating: 72, slope: 113 };
const rounds = (totalOver: number, count = 10): ProfileHistoryRound[] => Array.from({ length: count }, (_, n) => {
  // Spread `totalOver` strokes over the 18 holes (a bit different each round).
  const holes = PAR.map((par, i) => ({ number: i + 1, par, strokes: par + Math.floor((totalOver + ((i + n) % 18)) / 18), putts: null, fairway: null, green: null }));
  return { id: `r${n}`, holesPlayed: 18, holes, total: holes.reduce((a, h) => a + h.strokes, 0) } as unknown as ProfileHistoryRound;
});
const outcomes = (m: Market[], bet: string) => (m.find((x) => x.bet === bet) as Extract<Market, { kind: "outcomes" }>).outcomes;
const chanceOf = (m: Market[], bet: string, id: string) => outcomes(m, bet).find((o) => o.id === id)!.chance;
const solo = (players: TripSetup["players"]): TripSetup => ({ players, teamNames: ["A", "B"], teamEvent: false, rounds: [{ course, matches: [] }, { course, matches: [] }] });

test("a lower handicap = better odds to shoot the low score (gross); net odds even out handicaps", () => {
  const m = priceTrip(solo([
    { id: "low", name: "Low", team: null, rounds: [], handicapIndex: 6 },
    { id: "high", name: "High", team: null, rounds: [], handicapIndex: 18 },
  ]), 4000);
  assert.ok(chanceOf(m, "lowTotal", "low") > 0.9, "the 6 almost always shoots the lower gross total");
  const net = chanceOf(m, "individualWinner", "low");
  assert.ok(net > 0.3 && net < 0.7, `net winner is close to even (${net})`);
});

test("a player with no rounds and no handicap is never the favorite over players with real rounds", () => {
  const m = priceTrip(solo([
    { id: "real1", name: "Real 1", team: null, rounds: rounds(14), handicapIndex: 12 },
    { id: "real2", name: "Real 2", team: null, rounds: rounds(16), handicapIndex: 14 },
    { id: "ghost", name: "Ghost", team: null, rounds: [], handicapIndex: null },
  ]), 4000);
  for (const bet of ["lowTotal", "individualWinner"]) {
    assert.notEqual(outcomes(m, bet)[0].id, "ghost", `${bet}: no data isn't the favorite`);
  }
});

test("lines sit near what the group really shoots: a group of 18s doesn't get an even-money 78 low round", () => {
  const group = ["A", "B", "C", "D"].map((id) => ({ id, name: id, team: null, rounds: rounds(20), handicapIndex: 18 }));
  const m = priceTrip(solo(group), 4000);
  const ladder = (m.find((x) => x.bet === "lowRound") as Extract<Market, { kind: "ladder" }>).lines;
  const under78 = ladder.find((l) => l.line === 78)?.chance ?? 0;
  assert.ok(under78 < 0.2, `under 78 is a long shot for 18s who average ~92 (${under78})`);
});

test("the phone's Predict uses the server's profiles: real handicap, the course rating and every round's holes", () => {
  const players = predictPlayers([{ name: "Cam", rounds: rounds(8), handicapIndex: 5.2 }, { name: "Drew", rounds: [], handicapIndex: null }]);
  const holes = PAR.map((p) => p + 1);
  const profiles = predictProfilesFromJson(JSON.parse(JSON.stringify({ players, rounds: [{ par: PAR, rating: 70.1, slope: 125, holes: { Cam: holes } }, { par: null, rating: null, slope: null, holes: {} }] })))!;
  assert.ok(profiles.players.Cam && profiles.players.Drew);
  const golfer = (name: string) => ({ name, hcp: 0, thru: "", score: "", teeTime: "", course: "" });
  const match = { round: 2, roundCount: 2, course: "X", roundDate: "", format: "Stroke Play", handicap: false, par: PAR, matches: [],
    sides: [], leaderboard: ["Cam", "Drew"].map((n) => ({ position: "", golfer: golfer(n), total: "—", thru: "", today: "—", netTotal: "", netToday: "", holes: Array(18).fill(null) })) } as unknown as GolfMatchPreview;
  const setup = tripSetupFromPreview(match, { team: false } as never, {}, profiles);
  const cam = setup.players.find((p) => p.name === "Cam")!;
  assert.equal(cam.handicapIndex, 5.2, "the profile's handicap, not the page's 0");
  assert.ok(cam.model, "the server's profile");
  assert.deepEqual(setup.rounds[0].course, { par: PAR, rating: 70.1, slope: 125 });
  assert.deepEqual(setup.live?.holes?.Cam?.[0], holes, "round 1's real holes count");
  assert.equal(setup.live?.roundTotals?.Cam, undefined, "no made-up totals when the holes are known");
});

test("a malformed reply is dropped, not trusted", () => {
  assert.equal(predictProfilesFromJson(null), null);
  const bad = predictProfilesFromJson({ players: { X: { handicapIndex: 3, model: { byPar: { 3: [2] } }, rates: {} } }, rounds: [{ par: [1], holes: { X: [99] } }] })!;
  assert.deepEqual(bad.players, {});
  assert.deepEqual(bad.rounds, [{ par: null, rating: null, slope: null, holes: {} }]);
});
