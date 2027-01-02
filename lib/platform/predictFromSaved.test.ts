import assert from "node:assert/strict";
import test from "node:test";
import { savedTripMatchesByName, tripSetupFromSaved, unpairedOf, type SavedTripPredictInput } from "./predictFromSaved";
import { tripSetupFromPreview } from "./predictFromPreview";
import { savedTripPresentation } from "./savedTripPresentation";
import { priceTrip } from "./predictBets";
import { tripCardFromSaved, cardForViewer, predictMatchChances, withPredictOdds } from "./tripCard";
import type { TripRoundScoring } from "./tripScoring";

const member = (id: string, name: string, role = "member", status = "accepted") => ({ id: `m-${id}`, profileId: id, displayName: name, email: null, role, invitationStatus: status });
const savedTrip = {
  trip: { id: "t1", name: "Myrtle", start_date: "2027-04-22", end_date: "2027-04-23" },
  members: [member("pA", "Ace", "organizer"), member("pB", "Bo"), member("pX", "Xan", "member", "invited"), member("pC", "Cy"), member("pD", "Di")],
  rounds: [{ roundNumber: 1, dayNumber: 1, playDate: "2027-04-22", courseName: "Dunes" }, { roundNumber: 2, dayNumber: 2, playDate: "2027-04-23", courseName: "Pines" }],
} as never;
const comp = (format: string, extra = {}) => ({ players: 4, pointsPerMatch: 1, matchType: "Match Play", nassau: false, scoring: "Gross", format, ...extra });
// Places (join order): 0 Ace, 1 Bo, 2 Xan (invited: empty place), 3 Cy, 4 Di.
const values = {
  dayCount: 2, teamNames: ["Maroon", "Gold"], submittedTeams: [[0, 1], [3, 4]],
  compFormats: { "0-0": comp("Singles"), "1-0": comp("Fourball", { pointsPerMatch: 2, nassau: true, scoring: "Net" }) },
  teeMatches: { "0-0": { 0: { a: [0], b: [3] }, 1: { a: [1], b: [4] } }, "1-0": { 0: { a: [0, 1], b: [3, 4] } } },
  // The organizer confirmed both rounds' matches (owner 2026-12-31: Predict only takes signed-off matches).
  completedMatchDrafts: ["0-0", "1-0"],
};
const setupSnapshot = { values, revision: 1, available: true, basis: { startDate: "2027-04-22", endDate: "2027-04-23", rounds: (savedTrip as { rounds: unknown[] }).rounds } } as never;
const entry = (who: string, hole: number, strokes: number, by = who) => ({ scoredProfileId: who, enteredByProfileId: by, hole, strokes, putts: null, fairway: null, green: null, penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: "", version: 1 });
const input = (scoring: Record<number, TripRoundScoring> = {}, extra: Record<string, unknown> = {}): SavedTripPredictInput =>
  ({ savedTrip, setupSnapshot: { ...(setupSnapshot as object), values: { ...values, ...extra } } as never, scoring });

test("teams, matches, points, Nassau and net come from the saved trip", () => {
  const setup = tripSetupFromSaved(input())!;
  assert.deepEqual(setup.teamNames, ["Maroon", "Gold"]);
  assert.deepEqual(setup.players.map((p) => [p.id, p.team]), [["pA", 0], ["pB", 0], ["pC", 1], ["pD", 1]], "the invited golfer isn't a player");
  assert.deepEqual(setup.rounds[0].matches, [{ left: ["pA"], right: ["pC"], points: 1, nassau: false, net: false }, { left: ["pB"], right: ["pD"], points: 1, nassau: false, net: false }]);
  assert.deepEqual(setup.rounds[1].matches, [{ left: ["pA", "pB"], right: ["pC", "pD"], points: 2, nassau: true, net: true }]);
  assert.equal(setup.currentRound, 0);
});

test("real scores: each golfer's own entries, in the right round; current round follows play", () => {
  const scoring = { 1: { roundId: "r1", roundNumber: 1, groups: [], entries: [entry("pA", 1, 4), entry("pC", 1, 6), entry("pC", 2, 3, "pA")] } } as Record<number, TripRoundScoring>;
  const setup = tripSetupFromSaved(input(scoring))!;
  assert.equal(setup.live!.holes!.pA[0][0], 4);
  assert.equal(setup.live!.holes!.pC[0][0], 6);
  assert.equal(setup.live!.holes!.pC[0][1], null, "an attester's entry isn't the golfer's own score");
  assert.equal(setup.currentRound, 0);
});

test("no two teams → no setup; Predict off → no card", () => {
  assert.equal(tripSetupFromSaved(input({}, { submittedTeams: undefined })), null);
  assert.equal(tripSetupFromSaved(input({}, { teeMatches: {}, compFormats: { "0-0": comp("Singles", { matchType: "Stroke Play" }), "1-0": comp("Fourball", { matchType: "Stroke Play" }) } })), null, "stroke play only: no matches");
  assert.equal(tripCardFromSaved(input({}, { predictSettings: { on: false, off: [] } })), null);
});

test("the saved card: team odds add up, matches named, my next match from my side", () => {
  const built = tripCardFromSaved(input())!;
  const [a, tie, b] = built.card.team;
  assert.ok(Math.abs(a + tie + b - 1) < 1e-9);
  assert.deepEqual(built.card.matches.map((m) => [m.round, m.course, m.left, m.right]),
    [[1, "Dunes", ["Ace"], ["Cy"]], [1, "Dunes", ["Bo"], ["Di"]], [2, "Pines", ["Ace", "Bo"], ["Cy", "Di"]]]);
  const cy = cardForViewer(built.card, "pC");
  assert.equal(cy.myTeam, 1);
  assert.deepEqual(cy.next?.mine, ["Cy"]);
  assert.deepEqual(cy.next?.theirs, ["Ace"]);
  assert.equal(cy.next?.format, "Singles");
  assert.deepEqual(built.card.matches.map((m) => m.worth), [1, 1, 4], "18-hole Nassau = 2 × 2 points (front ½, back ½, overall 1)");
  assert.deepEqual(cy.points, [0, 0], "nothing finished yet");
});

test("the phone's Predict: a real trip's matches by round, as names, with format → match bets every round", () => {
  const byName = savedTripMatchesByName(values, (setupSnapshot as { basis: never }).basis, (savedTrip as { members: never }).members);
  assert.deepEqual(byName[1].map((m) => [m.left, m.right, m.format]), [[["Ace"], ["Cy"], "Singles"], [["Bo"], ["Di"], "Singles"]]);
  assert.deepEqual(byName[2].map((m) => [m.left, m.right, m.format, m.net]), [[["Ace", "Bo"], ["Cy", "Di"], "Fourball", true]]);
  const preview = savedTripPresentation(savedTrip, null, "2027-04-22");
  assert.equal(preview.matches.length, 0, "the trip page's match data has no pairings");
  const setup = tripSetupFromPreview(preview, { individual: true, team: true }, {}, null, byName);
  assert.deepEqual(setup.rounds.map((r) => r.matches.length), [2, 1]);
  assert.deepEqual(setup.players.filter((p) => p.team !== null).map((p) => [p.name, p.team]), [["Ace", 0], ["Bo", 0], ["Cy", 1], ["Di", 1]]);
  const bets = priceTrip(setup, 300, 1).filter((m) => m.kind === "matches");
  assert.deepEqual(bets.map((m) => m.kind === "matches" && [m.round, m.matches.length]), [[0, 2], [1, 1]]);
});

test("no pairings yet (owner 2026-12-08): every team player is paired at random, team bets show, no Matches card", () => {
  const setup = tripSetupFromSaved(input({}, { teeMatches: {} }))!;
  assert.deepEqual(setup.rounds.map((r) => r.matches.length), [0, 0]);
  assert.deepEqual(setup.rounds.map((r) => r.fill && [r.fill.left, r.fill.right, r.fill.open]), [[["pA", "pB"], ["pC", "pD"], 1], [["pA", "pB"], ["pC", "pD"], 2]]);
  const bets = priceTrip(setup, 400, 1);
  const team = bets.find((m) => m.bet === "teamWinner");
  assert.ok(team && team.kind === "outcomes" && Math.abs(team.outcomes.reduce((a, o) => a + o.chance, 0) - 1) < 1e-9);
  assert.ok(bets.some((m) => m.bet === "topPointEarner") && bets.some((m) => m.bet === "matchMargin"));
  assert.equal(bets.filter((m) => m.kind === "matches").length, 0, "nobody can bet on a match with unknown players");
  const points = bets.find((m) => m.bet === "topPointEarner");
  assert.ok(points && points.kind === "outcomes" && points.outcomes.every((o) => o.chance > 0), "everyone plays some runs");
  assert.deepEqual(JSON.stringify(priceTrip(setup, 400, 1)), JSON.stringify(bets), "same odds every time (phone = server)");
});

test("some pairings set: those stay, the rest are paired at random", () => {
  const setup = tripSetupFromSaved(input({}, { teeMatches: { "0-0": { 0: { a: [0], b: [3] } } } }))!;
  assert.deepEqual(setup.rounds[0].matches.map((m) => [m.left, m.right]), [[["pA"], ["pC"]]]);
  assert.deepEqual(setup.rounds[0].fill && [setup.rounds[0].fill.left, setup.rounds[0].fill.right], [["pB"], ["pD"]]);
  assert.equal(tripSetupFromSaved(input())!.rounds.some((r) => r.fill), false, "all paired: nothing random");
  assert.equal(priceTrip(setup, 300, 1).filter((m) => m.kind === "matches").length, 1, "only the set match has a card");
});

test("unpaired: uneven teams and two-a-side rounds; stroke play has none", () => {
  const rosters: [string[], string[]] = [["a", "b", "c"], ["x", "y"]];
  assert.deepEqual(unpairedOf(comp("Singles") as never, rosters, []), { left: ["a", "b", "c"], right: ["x", "y"], open: 1 });
  assert.deepEqual(unpairedOf(comp("Fourball") as never, rosters, []), { left: ["a", "b", "c"], right: ["x", "y"], open: 2 });
  assert.equal(unpairedOf(comp("Fourball") as never, rosters, [["a"], ["x"]]), null, "one a side left: not enough for 2 v 2");
  assert.equal(unpairedOf(comp("Singles", { matchType: "Stroke Play" }) as never, rosters, []), null);
});

test("the phone's Predict without pairings: unpaired players reach the model, not the Matches card", () => {
  const byName = savedTripMatchesByName({ ...values, teeMatches: { "0-0": { 0: { a: [0], b: [3] } } } }, (setupSnapshot as { basis: never }).basis, (savedTrip as { members: never }).members);
  assert.deepEqual(byName[1].map((m) => [m.left, m.right, m.open ?? 0]), [[["Ace"], ["Cy"], 0], [["Bo"], ["Di"], 1]]);
  assert.deepEqual(byName[2].map((m) => [m.left, m.right, m.open]), [[["Ace", "Bo"], ["Cy", "Di"], 2]]);
  const setup = tripSetupFromPreview(savedTripPresentation(savedTrip, null, "2027-04-22"), { individual: true, team: true }, {}, null, byName);
  assert.deepEqual(setup.rounds.map((r) => [r.matches.length, r.fill?.open ?? 0]), [[1, 1], [0, 2]]);
  const bets = priceTrip(setup, 300, 1);
  assert.ok(bets.some((m) => m.bet === "teamWinner"));
  assert.deepEqual(bets.filter((m) => m.kind === "matches").map((m) => m.kind === "matches" && [m.round, m.matches.length]), [[0, 1]]);
});

test("a Counting Scores round (owner 2026-12-08): both teams play it, the model counts it for the team bets, no Matches card", () => {
  const extra = { compFormats: { "0-0": comp("Singles"), "1-0": comp("Counting Scores", { matchType: "Stroke Play", count: 1, pointsPerMatch: 3 }) } };
  const setup = tripSetupFromSaved(input({}, extra))!;
  assert.deepEqual(setup.rounds[1].matches, []);
  assert.equal(setup.rounds[1].fill, undefined, "no random pairings for a counting round");
  assert.deepEqual(setup.rounds[1].counting && [setup.rounds[1].counting.left, setup.rounds[1].counting.right, setup.rounds[1].counting.counting, setup.rounds[1].counting.points], [["pA", "pB"], ["pC", "pD"], 1, 1], "Counting Scores is always 1 point");
  const byName = savedTripMatchesByName({ ...values, ...extra }, (setupSnapshot as { basis: never }).basis, (savedTrip as { members: never }).members);
  assert.deepEqual(byName[2].map((m) => [m.left, m.right, m.counting]), [[["Ace", "Bo"], ["Cy", "Di"], 1]]);
  const phone = tripSetupFromPreview(savedTripPresentation(savedTrip, null, "2027-04-22"), { individual: true, team: true }, {}, null, byName);
  assert.equal(phone.rounds[1].counting?.counting, 1);
  const bets = priceTrip(phone, 300, 1);
  assert.deepEqual(bets.filter((m) => m.kind === "matches").map((m) => m.kind === "matches" && m.round), [0], "only the Singles round has a Matches card");
  // 3 points on the counting round + 2 singles: the team winner's spread reaches past the singles alone.
  const spread = bets.find((m) => m.bet === "teamSpread");
  assert.ok(spread && spread.kind === "spread" && spread.lines.some((l) => Math.abs(l.spread) > 2));
});

test("Pairs: no team bets from pair-vs-pair matchups (owner 2026-12-08)", () => {
  const byName = savedTripMatchesByName({ ...values, localCompetitionType: { individual: null, team: "Pairs" } }, (setupSnapshot as { basis: never }).basis, (savedTrip as { members: never }).members);
  assert.deepEqual(byName, {});
});

test("the card shows Predict's own numbers, exactly: the team bar and my next match (owner 2026-12-29)", () => {
  const card = tripCardFromSaved(input())!.card;
  const byName = savedTripMatchesByName(values, (setupSnapshot as { basis: never }).basis, (savedTrip as { members: never }).members);
  const markets = priceTrip(tripSetupFromPreview(savedTripPresentation(savedTrip, null, "2027-04-22"), { individual: true, team: true }, {}, null, byName), 300, 1);
  const shown = withPredictOdds(card, { chances: [0.61, 0.09, 0.3], matches: JSON.parse(JSON.stringify(predictMatchChances(markets))) });
  const predict = markets.flatMap((m) => m.kind === "matches" ? m.matches.map((x) => x.chances) : []);
  assert.equal(predict.length, 3);
  assert.deepEqual(shown.matches.map((m) => m.chances), predict, "every match, in round order");
  const ace = cardForViewer(shown, "pA"), cy = cardForViewer(shown, "pC");
  assert.deepEqual([ace.team, ace.next?.chances], [[0.61, 0.09, 0.3], predict[0]]);
  assert.deepEqual(cy.next?.chances, [...predict[0]].reverse(), "the other side sees it flipped");
  // A finished match keeps its result, and a match Predict hasn't priced keeps the card's own.
  const done = { ...card, matches: card.matches.map((m, i) => (i ? m : { ...m, done: true, chances: [1, 0, 0] as [number, number, number] })) };
  assert.deepEqual(withPredictOdds(done, { chances: [1, 0, 0], matches: predictMatchChances(markets) }).matches[0].chances, [1, 0, 0]);
  assert.deepEqual(withPredictOdds(card, { chances: [1, 0, 0] }).matches, card.matches);
  assert.equal(withPredictOdds(card, null), card);
});

test("a withdrawal (owner 2027-01-02): Forfeit fixes that match for the other side, Nullify takes it out", () => {
  const basis = (setupSnapshot as { basis: never }).basis, members = (savedTrip as { members: never }).members;
  // Di withdraws in Round 1, mid-match against Bo.
  const forfeit = savedTripMatchesByName(values, basis, members, new Set(), [{ profileId: "pD", round: 1, match: "forfeit" }]);
  assert.deepEqual(forfeit[1].map((m) => [m.left, m.right, m.fixed ?? null]), [[["Ace"], ["Cy"], null], [["Bo"], ["Di"], "left"]], "Bo's side wins it");
  const nullify = savedTripMatchesByName(values, basis, members, new Set(), [{ profileId: "pD", round: 1, match: "nullify" }]);
  assert.deepEqual(nullify[1].map((m) => [m.left, m.right]), [[["Ace"], ["Cy"]]], "the match is gone");
  // Between rounds (no match choice): Round 1 is as it was.
  const between = savedTripMatchesByName(values, basis, members, new Set(), [{ profileId: "pD", round: 2, match: null }]);
  assert.deepEqual(between[1].map((m) => m.fixed ?? null), [null, null]);
});
