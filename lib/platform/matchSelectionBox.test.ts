import { test } from "node:test";
import assert from "node:assert/strict";
import { applyBox, boxResults, boxResponse, boxRoundView, boxStateFromJson, boxTurn, catchUpBox, manualPrefill, type BoxAction, type BoxSession, type BoxState, type BoxType } from "./matchSelectionBox.ts";
import type { SelectionRosters, SelectionRound, SelectionViewer } from "./matchSelection.ts";

const rosters: SelectionRosters = [["a1", "a2", "a3", "a4"], ["b1", "b2", "b3", "b4"]];
const captains: [string, string] = ["a1", "b1"];
const round = (key: string, number: number, matches: number, perSide = 1): SelectionRound => ({ key, number, course: "Course", format: perSide === 2 ? "Fourball" : "Singles", type: "Response", matches, perSide, rankMinutes: 10, putForwardMinutes: 5, responseMinutes: 3 });
const session = (type: BoxType, extra: Partial<BoxSession> = {}): BoxSession => ({ id: "b1", type, firstTeam: 0, rounds: [round("0-0", 1, 2), round("1-0", 2, 2)], rankMinutes: 10, putForwardMinutes: 5, responseMinutes: 3, ...extra });
const org: SelectionViewer = { profileId: "org", isOrganizer: true, captainOf: null, team: null };
const capA: SelectionViewer = { profileId: "a1", isOrganizer: false, captainOf: 0, team: 0 };
const capB: SelectionViewer = { profileId: "b1", isOrganizer: false, captainOf: 1, team: 1 };
const T0 = Date.parse("2027-04-21T18:00:00Z");
const run = (s: BoxSession, state: BoxState | null, viewer: SelectionViewer, input: BoxAction, now = T0) => {
  const result = applyBox(s, rosters, state, viewer, input, now, () => 0.3, captains);
  assert.equal(result.error, null);
  return result.state!;
};
const cap = (team: 0 | 1) => (team ? capB : capA);

test("Response: the opener alternates straight through the rounds, starting with the organizer's choice", () => {
  const s = session("Response", { firstTeam: 1 });
  let state = run(s, null, org, { action: "start" });
  const openers: number[] = [];
  const used: Record<string, Record<number, number>> = {};
  for (let step = 0; step < 8; step++) {
    const turn = boxTurn(s, state.spots)!;
    if (turn.opening) openers.push(turn.team);
    const n = (used[turn.round] ??= {})[turn.team] = (used[turn.round]?.[turn.team] ?? 0) + 1;
    state = run(s, state, cap(turn.team), { action: "place", round: turn.round, match: turn.match, team: turn.team, slot: 0, player: rosters[turn.team][n - 1] });
    state = run(s, state, cap(turn.team), { action: "submit" });
  }
  assert.deepEqual(openers, [1, 0, 1, 0]);
  assert.ok(state.completedAt);
  assert.equal(boxTurn(s, state.spots), null);
});

test("Response: a player can be placed in Round 1 and Round 2, never twice in one round", () => {
  const s = session("Response");
  let state = run(s, null, org, { action: "start" });
  state = run(s, state, capA, { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a2" });
  state = run(s, state, capA, { action: "submit" });
  state = run(s, state, capB, { action: "place", round: "0-0", match: 0, team: 1, slot: 0, player: "b2" });
  state = run(s, state, capB, { action: "submit" });
  // Match 2 of Round 1: Team B opens; b2 is already final in Round 1.
  assert.match(applyBox(s, rosters, state, capB, { action: "place", round: "0-0", match: 1, team: 1, slot: 0, player: "b2" }, T0).error!, /already in a match in this round/);
  assert.match(applyBox(s, rosters, state, capB, { action: "place", round: "1-0", match: 0, team: 1, slot: 0, player: "b2" }, T0).error!, /turn on Round 1 · Match 2/);
  state = run(s, state, capB, { action: "place", round: "0-0", match: 1, team: 1, slot: 0, player: "b3" });
  state = run(s, state, capB, { action: "submit" });
  state = run(s, state, capA, { action: "place", round: "0-0", match: 1, team: 0, slot: 0, player: "a3" });
  state = run(s, state, capA, { action: "submit" });
  // Round 2, Match 1: Team A opens (third match in the box) and may reuse a2.
  assert.deepEqual(boxTurn(s, state.spots), { round: "1-0", match: 0, team: 0, opening: true });
  state = run(s, state, capA, { action: "place", round: "1-0", match: 0, team: 0, slot: 0, player: "a2" });
  assert.equal(state.spots.filter(spot => spot.profileId === "a2").length, 2);
});

test("Response: rounds with different players per side keep their own size, and timeouts fill each group", () => {
  const s = session("Response", { rounds: [round("0-0", 1, 1, 2), round("1-0", 2, 2, 1)] });
  let state = run(s, null, org, { action: "start" });
  const caught = catchUpBox(s, rosters, state, T0 + 60 * 60000, () => 0.5).state;
  assert.ok(caught.completedAt);
  assert.equal(caught.spots.filter(spot => spot.round === "0-0").length, 4);
  assert.equal(caught.spots.filter(spot => spot.round === "1-0").length, 4);
  for (const key of ["0-0", "1-0"]) for (const team of [0, 1]) {
    const ids = caught.spots.filter(spot => spot.round === key && spot.team === team).map(spot => spot.profileId);
    assert.equal(new Set(ids).size, ids.length);
  }
  state = caught;
  assert.deepEqual(Object.keys(boxResults(s, state)), ["0-0", "1-0"]);
  assert.equal(boxResults(s, state)["0-0"][0].a.length, 2);
});

test("Ranks: one lock covers every round; hidden until both lock", () => {
  const s = session("Ranks");
  let state = run(s, null, org, { action: "start" });
  state = run(s, state, capA, { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a1" });
  state = run(s, state, capA, { action: "place", round: "0-0", match: 1, team: 0, slot: 0, player: "a2" });
  assert.match(applyBox(s, rosters, state, capA, { action: "lock", team: 0 }, T0).error!, /Rank every spot first/);
  state = run(s, state, capA, { action: "place", round: "1-0", match: 0, team: 0, slot: 0, player: "a1" });
  state = run(s, state, capA, { action: "place", round: "1-0", match: 1, team: 0, slot: 0, player: "a3" });
  state = run(s, state, capA, { action: "lock", team: 0 });
  assert.match(applyBox(s, rosters, state, capA, { action: "place", round: "1-0", match: 1, team: 0, slot: 0, player: "a4" }, T0).error!, /locked in/);
  // Team B sees Team A's ranks as hidden in every round view.
  const forB = boxResponse({ session: s, members: [], rosters, captains, teamNames: ["A", "B"], state, viewer: capB, now: T0 });
  for (const key of ["0-0", "1-0"]) assert.ok(boxRoundView(forB, key)!.spots.every(spot => spot.hidden && spot.profileId === null));
  for (const [key, match, player] of [["0-0", 0, "b1"], ["0-0", 1, "b2"], ["1-0", 0, "b3"], ["1-0", 1, "b4"]] as const) state = run(s, state, capB, { action: "place", round: key, match, team: 1, slot: 0, player });
  state = run(s, state, capB, { action: "lock", team: 1 });
  assert.ok(state.completedAt);
  assert.ok(state.spots.every(spot => spot.submitted));
});

test("Randomized: each round is drawn on its own", () => {
  const s = session("Randomized");
  const state = run(s, null, org, { action: "randomize" });
  assert.equal(state.spots.length, 8);
  for (const key of ["0-0", "1-0"]) assert.equal(state.spots.filter(spot => spot.round === key).length, 4);
  assert.ok(state.completedAt);
});

test("Manual: only the organizer places, no Start, spots can move until confirmed", () => {
  const s = session("Manual");
  assert.match(applyBox(s, rosters, null, capA, { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a1" }, T0).error!, /Only the organizer/);
  let state = run(s, null, org, { action: "place", round: "1-0", match: 1, team: 1, slot: 0, player: "b4" });
  assert.equal(state.deadline, null);
  state = run(s, state, org, { action: "place", round: "1-0", match: 0, team: 1, slot: 0, player: "b4" });
  assert.equal(state.spots.length, 1);
  assert.match(applyBox(s, rosters, state, org, { action: "confirm" }, T0).error!, /Complete every selection/);
  for (const key of ["0-0", "1-0"]) for (const team of [0, 1] as const) for (const match of [0, 1])
    state = run(s, state, org, { action: "place", round: key, match, team, slot: 0, player: rosters[team][match] });
  assert.ok(state.completedAt);
  state = run(s, state, org, { action: "remove", round: "0-0", match: 0, team: 0, slot: 0 });
  assert.equal(state.completedAt, null);
  state = run(s, state, org, { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a1" });
  state = run(s, state, org, { action: "confirm" });
  assert.ok(state.confirmedAt);
  const view = boxResponse({ session: s, members: [], rosters, captains, teamNames: ["A", "B"], state: null, viewer: capB, now: T0 });
  assert.equal(view.started, true);
});

test("Manual prefill reads existing matches; saved state round-trips", () => {
  const s = session("Manual");
  const memberIds = ["a1", "a2", "a3", "a4", "b1", "b2", "b3", "b4"];
  const pre = manualPrefill(s, { "0-0": { "0": { a: [0], b: [4] } } }, memberIds, rosters, T0)!;
  assert.deepEqual(pre.spots.map(spot => [spot.round, spot.match, spot.team, spot.profileId]), [["0-0", 0, 0, "a1"], ["0-0", 0, 1, "b1"]]);
  assert.equal(manualPrefill(s, {}, memberIds, rosters, T0), null);
  assert.deepEqual(boxStateFromJson(JSON.parse(JSON.stringify(pre))), pre);
  assert.equal(boxStateFromJson({}), null);
});
