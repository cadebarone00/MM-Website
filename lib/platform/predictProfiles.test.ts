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
  const m = priceTrip({ ...solo([
    { id: "low", name: "Low", team: null, rounds: [], handicapIndex: 6 },
    { id: "high", name: "High", team: null, rounds: [], handicapIndex: 18 },
  ]), net: true }, 4000);
  assert.ok(chanceOf(m, "lowTotal", "low") > 0.9, "the 6 almost always shoots the lower gross total");
  const net = chanceOf(m, "individualWinner", "low");
  assert.ok(net > 0.3 && net < 0.7, `net winner is close to even (${net})`);
});

test("a player with no rounds and no handicap is never the favorite over players with real rounds", () => {
  const m = priceTrip({ ...solo([
    { id: "real1", name: "Real 1", team: null, rounds: rounds(14), handicapIndex: 12 },
    { id: "real2", name: "Real 2", team: null, rounds: rounds(16), handicapIndex: 14 },
    { id: "ghost", name: "Ghost", team: null, rounds: [], handicapIndex: null },
  ]), net: true }, 4000);
  for (const bet of ["lowTotal", "individualWinner"]) {
    assert.notEqual([...outcomes(m, bet)].sort((a, b) => b.chance - a.chance)[0].id, "ghost", `${bet}: no data isn't the favorite`);
  }
});

test("lines sit near what the group really shoots: a group of 18s doesn't get an even-money 78 low round", () => {
  const group = ["A", "B", "C", "D"].map((id) => ({ id, name: id, team: null, rounds: rounds(20), handicapIndex: 18 }));
  const m = priceTrip(solo(group), 4000);
  const ladder = (m.find((x) => x.bet === "lowRound") as Extract<Market, { kind: "ladder" }>).lines;
  const under78 = ladder.find((l) => l.line === 77.5)?.chance ?? 0;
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
  assert.deepEqual(setup.rounds[0].course, { par: PAR, rating: 70.1, slope: 125, strokeIndex: undefined });
  assert.deepEqual(setup.live?.holes?.Cam?.[0], holes, "round 1's real holes count");
  assert.equal(setup.live?.roundTotals?.Cam, undefined, "no made-up totals when the holes are known");
});

test("a malformed reply is dropped, not trusted", () => {
  assert.equal(predictProfilesFromJson(null), null);
  const bad = predictProfilesFromJson({ players: { X: { handicapIndex: 3, model: { byPar: { 3: [2] } }, rates: {} } }, rounds: [{ par: [1], holes: { X: [99] } }] })!;
  assert.deepEqual(bad.players, {});
  assert.deepEqual(bad.rounds, [{ par: null, rating: null, slope: null, strokeIndex: null, holes: {} }]);
});

test("net trip: scoring bets also come net, with their own pools; a gross trip doesn't get them", async () => {
  const { poolsFor } = await import("./predictPools");
  const players = [
    { id: "low", name: "Low", team: null, rounds: [], handicapIndex: 4 },
    { id: "high", name: "High", team: null, rounds: [], handicapIndex: 20 },
  ];
  const gross = priceTrip(solo(players), 2000);
  assert.ok(!gross.some((m) => m.variant), "gross trip: one version of each bet");
  const net = priceTrip({ ...solo(players), net: true }, 2000);
  // One net Player Score per round now (owner 2026-12-07: a Round tab for every round).
  const variants = [...new Set(net.filter((m) => m.variant).map((m) => `${m.bet}@${m.variant}`))].sort();
  assert.deepEqual(variants, ["highRound@net", "highTotal@net", "highTotalPlayer@net", "individualWinner@gross", "lowRound@net", "lowTotal@net", "lowTotalLine@net", "roundScore@net", "tripScore@net"]);
  const keys = net.flatMap(poolsFor).map((p) => p.key);
  assert.equal(new Set(keys).size, keys.length, "every pool has its own key");
  // Net evens out the 4 vs the 20: Lowest Total gross is the 4's, net is close.
  const lowGross = (net.find((m) => m.bet === "lowTotal" && !m.variant) as Extract<Market, { kind: "outcomes" }>).outcomes.find((o) => o.id === "low")!.chance;
  const lowNet = (net.find((m) => m.bet === "lowTotal" && m.variant === "net") as Extract<Market, { kind: "outcomes" }>).outcomes.find((o) => o.id === "low")!.chance;
  assert.ok(lowGross > 0.9 && lowNet < 0.75, `gross ${lowGross}, net ${lowNet}`); // 0.9: a slice is kept for upsets (UPSET_SHARE)
  const tripNet = net.find((m) => m.bet === "tripScore" && m.variant === "net") as Extract<Market, { kind: "playerLines" }>;
  const tripGross = net.find((m) => m.bet === "tripScore" && !m.variant) as Extract<Market, { kind: "playerLines" }>;
  assert.ok(tripNet.rows[1].line < tripGross.rows[1].line - 20, "the 20's net line is well under the gross one");
});

test("gross trip (owner 2026-12-02): Individual Winner is gross, so a better handicap is the favorite", () => {
  const m = priceTrip(solo([
    { id: "me", name: "Me", team: null, rounds: [], handicapIndex: 8 },
    { id: "them", name: "Them", team: null, rounds: [], handicapIndex: 11 },
  ]), 4000);
  assert.equal(outcomes(m, "individualWinner")[0].id, "me");
  assert.ok(!m.some((x) => x.variant), "no net versions on a gross trip");
});

test("each trip round gets its own profile only when the player has played that course (owner 2026-12-17)", async () => {
  const { predictPlayers, predictProfilesFromJson } = await import("./predictProfiles");
  const round = (course: string) => ({ id: course, datePlayed: "2026-12-01", source: "app", holesPlayed: 18, total: 90, tee: null,
    course: { ref: null, name: course, place: "" }, holes: Array.from({ length: 18 }, (_, h) => ({ number: h + 1, par: 4, strokes: course === "X" ? 6 : 4 })) }) as never;
  const players = predictPlayers([{ name: "Cam", rounds: [round("X"), round("Y"), round("Y")], handicapIndex: 8 }], Date.parse("2026-12-02T12:00:00Z"),
    [{ ref: null, name: "X" }, { ref: null, name: "Z" }]);
  const cam = players.Cam;
  assert.ok(cam.atRound?.[0], "played X");
  assert.equal(cam.atRound?.[1], null, "never played Z");
  const back = predictProfilesFromJson(JSON.parse(JSON.stringify({ players, rounds: [] })));
  assert.ok(back?.players.Cam.atRound?.[0]?.model.byPar[4], "survives the trip to the phone");
  assert.equal(back?.players.Cam.atRound?.[1], null);
});

test("a player with no rounds plays like the trip's average player, not an 18 (owner 2026-12-20)", () => {
  const players = predictPlayers([{ name: "A", rounds: [], handicapIndex: 0 }, { name: "B", rounds: [], handicapIndex: 4 }, { name: "New", rounds: [], handicapIndex: null }]);
  assert.equal(players.New.model.handicapIndex, 2);
  assert.equal(players.New.handicapIndex, null, "still unknown: no handicap strokes from a guess");
  assert.deepEqual(players.New.rates, predictPlayers([{ name: "New", rounds: [], handicapIndex: 2 }]).New.rates);
  assert.equal(predictPlayers([{ name: "New", rounds: [], handicapIndex: null }]).New.model.handicapIndex, 18, "nobody known: as before");
  const own = predictPlayers([{ name: "A", rounds: [], handicapIndex: 0 }, { name: "Own", rounds: rounds(8), handicapIndex: null }]);
  assert.notEqual(own.Own.model.handicapIndex, 0, "their own rounds decide it once they have some");
});
