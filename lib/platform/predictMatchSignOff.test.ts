import assert from "node:assert/strict";
import test from "node:test";
import { applyTrade, type Book } from "./predictBook";
import type { Market } from "./predictBets";
import { priceTrip } from "./predictBets";
import { matchesSignedOff, savedTripMatchesByName, startedRounds, tripSetupFromSaved } from "./predictFromSaved";
import { tripSetupFromPreview } from "./predictFromPreview";
import { dueItems, matchPickVoid, rateOf, resultOfPick, type Pools } from "./predictPicks";
import { isMatchKey, matchStamp, poolsFor } from "./predictPools";
import { trustedTrade } from "./predictTrust";
import { savedTripPresentation } from "./savedTripPresentation";

/**
 * Owner 2026-12-31 (project_specs.md "Predict waits for the organizer's sign-off on matches"): Predict takes a round's
 * matches only once the organizer has confirmed them; if they are opened up again, the picks taken on them are void.
 * Found by the full-trip rehearsal: rounds with no pairings were borrowing the current round's.
 */
const member = (id: string, name: string, role = "member") => ({ id: `m-${id}`, profileId: id, displayName: name, email: null, role, invitationStatus: "accepted" });
const rounds = [{ roundNumber: 1, dayNumber: 1, playDate: "2027-04-22", courseName: "Dunes" }, { roundNumber: 2, dayNumber: 2, playDate: "2027-04-23", courseName: "Pines" }];
const savedTrip = { trip: { id: "t1", name: "Myrtle", start_date: "2027-04-22", end_date: "2027-04-23" },
  members: [member("pA", "Ace", "organizer"), member("pB", "Bo"), member("pC", "Cy"), member("pD", "Di")], rounds } as never;
const comp = (format: string) => ({ players: 4, pointsPerMatch: 1, matchType: "Match Play", nassau: false, scoring: "Gross", format });
// Places: 0 Ace, 1 Bo (team 0); 2 Cy, 3 Di (team 1). Round 1 Singles, Round 2 Fourball; both have pairings saved.
const values = { dayCount: 2, teamNames: ["Maroon", "Gold"], submittedTeams: [[0, 1], [2, 3]],
  compFormats: { "0-0": comp("Singles"), "1-0": comp("Fourball") },
  teeMatches: { "0-0": { 0: { a: [0], b: [2] }, 1: { a: [1], b: [3] } }, "1-0": { 0: { a: [0, 1], b: [2, 3] } } } };
const basis = { startDate: "2027-04-22", endDate: "2027-04-23", rounds } as never;
const members = (savedTrip as { members: never }).members;

test("a round's matches reach Predict only once the organizer has confirmed them", () => {
  assert.equal(matchesSignedOff(values, "0-0", 1), false);
  assert.equal(matchesSignedOff({ ...values, completedMatchDrafts: ["0-0"] }, "0-0", 1), true);
  // Nothing confirmed: no real match in either round, everyone is left for the model to pair at random.
  const none = savedTripMatchesByName(values, basis, members);
  assert.deepEqual(none[1].map((m) => [m.left, m.right, m.open ?? 0]), [[["Ace", "Bo"], ["Cy", "Di"], 1]]);
  assert.deepEqual(none[2].map((m) => [m.left, m.right, m.open ?? 0]), [[["Ace", "Bo"], ["Cy", "Di"], 2]]);
  // Round 1 confirmed: its two matches are listed; Round 2 still is not.
  const one = savedTripMatchesByName({ ...values, completedMatchDrafts: ["0-0"] }, basis, members);
  assert.deepEqual(one[1].map((m) => [m.left, m.right, m.open ?? 0]), [[["Ace"], ["Cy"], 0], [["Bo"], ["Di"], 0]]);
  assert.deepEqual(one[2].map((m) => m.open ?? 0), [2]);
});

test("a round that is being played counts as signed off (play sets its matches in stone)", () => {
  assert.equal(matchesSignedOff(values, "0-0", 1, new Set([1])), true);
  assert.deepEqual([...startedRounds([{ ...rounds[0], turnedOnAt: "2027-04-22T12:00:00Z" }, { ...rounds[1], turnedOnAt: null }] as never)], [1]);
  const playing = savedTripMatchesByName(values, basis, members, new Set([1]));
  assert.deepEqual(playing[1].map((m) => [m.left, m.right]), [[["Ace"], ["Cy"]], [["Bo"], ["Di"]]]);
  assert.deepEqual(playing[2].map((m) => m.open ?? 0), [2], "Round 2 has not started and is not confirmed");
  // The trip card's odds read the same rule.
  const card = tripSetupFromSaved({ savedTrip, setupSnapshot: { values, basis, revision: 1, available: true } as never, scoring: {} })!;
  assert.deepEqual(card.rounds.map((r) => [r.matches.length, r.fill?.open ?? 0]), [[0, 1], [0, 2]]);
  const confirmed = tripSetupFromSaved({ savedTrip, setupSnapshot: { values: { ...values, completedMatchDrafts: ["0-0", "1-0"] }, basis, revision: 1, available: true } as never, scoring: {} })!;
  assert.deepEqual(confirmed.rounds.map((r) => r.matches.length), [2, 1]);
});

test("a round with no signed-off matches never borrows another round's (the rehearsal's finding)", () => {
  // The trip page carries Round 1's matches once results show. Round 2 is not confirmed.
  const byName = savedTripMatchesByName({ ...values, completedMatchDrafts: ["0-0"] }, basis, members);
  const golfer = (name: string) => ({ name, hcp: 0, score: "E", thru: "-", points: 0 });
  const preview = { ...savedTripPresentation(savedTrip, null, "2027-04-22"), round: 1, roundCount: 2,
    matches: [{ id: "x1", round: 1, left: golfer("Ace"), right: golfer("Cy") }, { id: "x2", round: 1, left: golfer("Bo"), right: golfer("Di") }] } as never;
  const setup = tripSetupFromPreview(preview, { individual: true, team: true }, {}, null, byName);
  assert.deepEqual(setup.rounds.map((r) => [r.matches.length, r.fill?.open ?? 0]), [[2, 0], [0, 2]], "Round 2 has no matches of its own; the model pairs it at random");
  const matches = priceTrip(setup, 200, 1).filter((m) => m.kind === "matches");
  assert.deepEqual(matches.map((m) => m.kind === "matches" && m.round), [0], "only the confirmed round has match picks");
});

// ---- Picks on a match that was opened up again ----------------------------------------------------------------------
const matchMarket = (left: string, right: string, extra: Record<string, unknown> = {}): Market =>
  ({ bet: "todayMatches", kind: "matches", round: 1, matches: [{ left, right, chances: [0.5, 0.1, 0.4], margins: [{ spread: -1.5, chanceA: 0.4 }], ...extra }] }) as never;
const teamWinner: Market = { bet: "teamWinner", kind: "outcomes", outcomes: [{ id: "team0", label: "Maroon", chance: 0.5 }, { id: "team1", label: "Gold", chance: 0.4 }, { id: "tie", label: "Tie", chance: 0.1 }] } as never;
const poolsOf = (...markets: Market[]): Pools => new Map(markets.flatMap(poolsFor).map((p) => [p.key, p]));
const odds = (pools: Pools) => ({ pools, h2h: null });

test("every pool of a match carries the match's stamp, and the server stamps it on the pick", () => {
  const pools = poolsOf(matchMarket("Ace & Bo", "Cy & Di"), teamWinner);
  const stamp = matchStamp("Ace & Bo", "Cy & Di");
  assert.notEqual(stamp, matchStamp("Ace & Cy", "Bo & Di"));
  assert.equal(pools.get("todayMatches:1:0")?.match, stamp);
  assert.equal(pools.get("todayMatches:1:0:m-1.5")?.match, stamp, "the margin line too");
  assert.equal(pools.get("teamWinner")?.match, undefined);
  assert.ok(isMatchKey("todayMatches:1:0") && isMatchKey("todayMatches:1:0:m-1.5") && !isMatchKey("teamWinner") && !isMatchKey("todayMatches"));
  // The phone sends no pick (older builds never do): the server adds it.
  const checked = trustedTrade({ kind: "buy", key: "todayMatches:1:0", outcome: 0, chance: 0.5, spend: 50 }, { balance: 1000, positions: [] }, odds(pools));
  assert.ok(checked.ok && checked.trade.kind === "buy" && checked.trade.pick === stamp);
});

test("a pick is void (the coins come back) when its match is opened up again", () => {
  const before = poolsOf(matchMarket("Ace & Bo", "Cy & Di"), teamWinner), stamp = matchStamp("Ace & Bo", "Cy & Di");
  const bought = applyTrade({ balance: 1000, positions: [] }, { kind: "buy", key: "todayMatches:1:0", outcome: 0, pick: stamp, chance: 0.5, chances: [0.5, 0.1, 0.4], spend: 50 });
  assert.ok(bought.ok);
  const book: Book = bought.book, pick = book.positions[0];
  assert.equal(book.balance, 950);
  // Same match still there: open, not void.
  assert.equal(matchPickVoid(pick, before), false);
  assert.equal(resultOfPick(pick, before), null);
  // A different match now sits in the slot (the organizer changed the pairings): void.
  const changed = poolsOf(matchMarket("Ace & Cy", "Bo & Di"), teamWinner);
  assert.equal(matchPickVoid(pick, changed), true);
  assert.equal(resultOfPick(pick, changed), "push");
  assert.ok(Math.abs(rateOf(pick, changed)! * pick.shares - 50) < 1e-9, "exactly the 50 coins paid");
  // The round's matches are not signed off any more (no match picks at all): void.
  const gone = poolsOf(teamWinner);
  assert.equal(resultOfPick(pick, gone), "push");
  // Paying it: the coins come back once, and never twice.
  const paid = applyTrade(book, { kind: "settle", items: dueItems(book, gone) });
  assert.ok(paid.ok && Math.abs(paid.book.balance - 1000) < 1e-9);
  assert.ok(paid.ok && paid.book.positions[0].settled && Math.abs(paid.book.positions[0].settled.pays - 50) < 1e-9);
  assert.deepEqual(paid.ok ? dueItems(paid.book, gone) : null, []);
});

test("nothing is void by mistake", () => {
  const stamp = matchStamp("Ace & Bo", "Cy & Di");
  const pick = { key: "todayMatches:1:0", outcome: 0, pick: stamp };
  assert.equal(matchPickVoid(pick, new Map()), false, "no odds loaded yet: nothing is decided from that");
  // A pick taken before picks were stamped keeps following its slot, as it always did.
  assert.equal(matchPickVoid({ key: "todayMatches:1:0", outcome: 0 }, poolsOf(matchMarket("Ace & Cy", "Bo & Di"))), false);
  // Picks that are not about one match are never touched.
  assert.equal(matchPickVoid({ key: "teamWinner", outcome: 0, pick: "team0" }, poolsOf(matchMarket("Ace & Cy", "Bo & Di"))), false);
  // A match that was played and decided pays as it always did, with the same players.
  const done = poolsOf({ ...matchMarket("Ace & Bo", "Cy & Di", { chances: [1, 0, 0], decided: true, complete: true }), done: true } as never);
  assert.equal(resultOfPick(pick, done), "won");
  assert.equal(resultOfPick({ ...pick, outcome: 2 }, done), "lost");
});
