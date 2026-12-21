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
  // Owner 2026-12-16: Manual waits for the organizer's Start like every other type.
  const view = boxResponse({ session: s, members: [], rosters, captains, teamNames: ["A", "B"], state: null, viewer: capB, now: T0 });
  assert.equal(view.started, false);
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

// ── Hardening (owner 2026-12-09) ──────────────────────────────────────────────

test("Co-captains: a team's captain and co-captain see each other's pending picks; the other team and organizer don't", () => {
  const s = session("Ranks");
  let state = run(s, null, org, { action: "start" });
  state = run(s, state, capA, { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a2" });
  const coCapA: SelectionViewer = { profileId: "a3", isOrganizer: false, captainOf: 0, team: 0 };
  const teammate: SelectionViewer = { profileId: "a4", isOrganizer: false, captainOf: null, team: 0 };
  const seen = (viewer: SelectionViewer) => boxResponse({ session: s, members: [], rosters, captains, teamNames: ["A", "B"], state, viewer, now: T0 }).spots[0];
  assert.equal(seen(coCapA).profileId, "a2");
  assert.equal(seen(coCapA).hidden, false);
  assert.equal(seen(capB).hidden, true);
  assert.equal(seen(capB).profileId, null);
  assert.equal(seen(org).hidden, true);
  assert.equal(seen(teammate).hidden, true);
});

test("Randomized needs no captains; Response and Ranks still do", () => {
  const noCaptains: [null, null] = [null, null];
  const drawn = applyBox(session("Randomized"), rosters, null, org, { action: "randomize" }, T0, () => 0.3, noCaptains);
  assert.equal(drawn.error, null);
  assert.ok(drawn.state?.completedAt);
  assert.match(applyBox(session("Response"), rosters, null, org, { action: "start" }, T0, () => 0.3, noCaptains).error ?? "", /captain/);
  assert.match(applyBox(session("Ranks"), rosters, null, org, { action: "start" }, T0, () => 0.3, noCaptains).error ?? "", /captain/);
});

test("Teams changed mid-selection: a placed player off their team stops everything but Reset", () => {
  const s = session("Ranks");
  let state = run(s, null, org, { action: "start" });
  state = run(s, state, capA, { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a2" });
  // a2 moved to Team B (or left the trip): Team A no longer has them.
  const changed: SelectionRosters = [["a1", "a3", "a4", "a5"], ["b1", "b2", "b3", "a2"]];
  const problem = boxResponse({ session: s, members: [], rosters: changed, captains, teamNames: ["A", "B"], state, viewer: capA, now: T0 }).problem;
  assert.match(problem ?? "", /teams changed/);
  assert.match(applyBox(s, changed, state, capA, { action: "place", round: "0-0", match: 1, team: 0, slot: 0, player: "a3" }, T0, () => 0.3, captains).error ?? "", /teams changed/);
  // The timer doesn't fill anything while the teams are wrong.
  assert.equal(catchUpBox(s, changed, state, T0 + 60 * 60000).state, state);
  // Reset still works.
  assert.equal(applyBox(s, changed, state, org, { action: "reset" }, T0, () => 0.3, captains).error, null);
  // With the original teams, nothing is wrong.
  assert.equal(boxResponse({ session: s, members: [], rosters, captains, teamNames: ["A", "B"], state, viewer: capA, now: T0 }).problem, null);
});

test("Teams changed: a team now too small for a round never leaves the timer re-running the same turn", () => {
  const s = session("Response");
  const state = run(s, null, org, { action: "start" });
  const tooSmall: SelectionRosters = [["a1"], rosters[1]];
  const caught = catchUpBox(s, tooSmall, state, T0 + 24 * 60 * 60000);
  assert.equal(caught.state, state);
  assert.deepEqual(caught.events, []);
});

test("Confirm is refused when a placed player left their team after the board was finished", () => {
  const s = session("Randomized");
  const state = run(s, null, org, { action: "randomize" });
  const placed = state.spots.find(spot => spot.team === 0)!.profileId;
  const changed: SelectionRosters = [rosters[0].filter(id => id !== placed).concat("a9"), rosters[1]];
  assert.match(applyBox(s, changed, state, org, { action: "confirm" }, T0, () => 0.3, captains).error ?? "", /teams changed/);
  assert.equal(applyBox(s, rosters, state, org, { action: "confirm" }, T0, () => 0.3, captains).error, null);
});

test("No timer, Response: no clock, a day later nothing is filled at random, turns wait for the team", () => {
  const s = session("Response", { timer: false });
  let state = run(s, null, org, { action: "start" });
  assert.equal(state.deadline, null);
  const later = catchUpBox(s, rosters, state, T0 + 24 * 60 * 60000);
  assert.equal(later.state, state);
  assert.deepEqual(later.events, []);
  state = run(s, state, capA, { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a1" });
  state = run(s, state, capA, { action: "submit" });
  assert.equal(state.deadline, null);
  assert.deepEqual(boxTurn(s, state.spots), { round: "0-0", match: 0, team: 1, opening: false });
});

test("No timer, Ranks: nothing revealed until both teams lock in", () => {
  const s = session("Ranks", { timer: false });
  let state = run(s, null, org, { action: "start" });
  assert.equal(state.deadline, null);
  for (const team of [0, 1] as const) {
    for (const round of s.rounds) for (let match = 0; match < round.matches; match++)
      state = run(s, state, cap(team), { action: "place", round: round.key, match, team, slot: 0, player: rosters[team][match] });
  }
  assert.equal(catchUpBox(s, rosters, state, T0 + 24 * 60 * 60000).state, state);
  state = run(s, state, capA, { action: "lock", team: 0 });
  assert.equal(state.completedAt, null);
  state = run(s, state, capB, { action: "lock", team: 1 });
  assert.ok(state.completedAt);
});

test("Timer switched off mid-selection: the running clock is dropped instead of filling at random", () => {
  const on = session("Response");
  const state = run(on, null, org, { action: "start" });
  assert.ok(state.deadline);
  const off = catchUpBox({ ...on, timer: false }, rosters, state, T0 + 60 * 60000);
  assert.equal(off.state.deadline, null);
  assert.equal(off.state.spots.length, 0);
  // Timer on (the default): a missed turn is still filled at random.
  assert.equal(catchUpBox(on, rosters, state, T0 + 60 * 60000).state.spots.filter(spot => spot.submitted).length > 0, true);
});

test("only the organizer starts match selection; captains and players can't (owner 2026-12-16)", () => {
  const s = session("Response");
  assert.ok(run(s, null, org, { action: "start" })?.startedAt);
  assert.match(applyBox(s, rosters, null, capB, { action: "start" }, T0, Math.random, captains).error ?? "", /Only the organizer/);
  const player: SelectionViewer = { profileId: "a2", isOrganizer: false, captainOf: null, team: 0 };
  assert.match(applyBox(s, rosters, null, player, { action: "start" }, T0, Math.random, captains).error ?? "", /Only the organizer/);
});

test("Standings: Start fills every group with each team's leaders going out last (owner 2026-12-16)", () => {
  const s: BoxSession = { ...session("Standings"), rounds: [{ ...round("0-0", 1, 2, 2), type: "Standings" }] };
  const state = applyBox(s, rosters, null, org, { action: "start" }, T0, () => 0.3, captains, ["a1", "b1", "a2", "b2", "a3", "b3", "a4", "b4"]).state!;
  assert.ok(state.completedAt);
  const group = (match: number) => state.spots.filter(spot => spot.match === match).map(spot => spot.profileId).sort();
  assert.deepEqual(group(1), ["a1", "a2", "b1", "b2"]);
  assert.deepEqual(group(0), ["a3", "a4", "b3", "b4"]);
});

test("Players: each player puts only themselves in an open spot on their own team; full = complete", () => {
  const s: BoxSession = { ...session("Players"), rounds: [{ ...round("0-0", 1, 1, 2), type: "Players" }] };
  let state = run(s, null, org, { action: "start" });
  const me = (id: string, team: 0 | 1): SelectionViewer => ({ profileId: id, isOrganizer: false, captainOf: null, team });
  assert.match(applyBox(s, rosters, state, me("a2", 0), { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a3" }, T0).error ?? "", /own spot/);
  assert.match(applyBox(s, rosters, state, me("a2", 0), { action: "place", round: "0-0", match: 0, team: 1, slot: 0, player: "a2" }, T0).error ?? "", /not on/);
  state = run(s, state, me("a2", 0), { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a2" });
  assert.match(applyBox(s, rosters, state, me("a3", 0), { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a3" }, T0).error ?? "", /taken/);
  for (const [id, team, slot] of [["a3", 0, 1], ["b1", 1, 0], ["b2", 1, 1]] as const) state = run(s, state, me(id, team), { action: "place", round: "0-0", match: 0, team, slot, player: id });
  assert.ok(state.completedAt);
});

test("Response: a team's last group with exactly that many players left fills and submits itself (owner 2026-12-20)", () => {
  const small: SelectionRosters = [["a1", "a2"], ["b1", "b2"]];
  const s = session("Response", { rounds: [round("0-0", 1, 2)] });
  const go = (state: BoxState | null, viewer: SelectionViewer, input: BoxAction) => { const r = applyBox(s, small, state, viewer, input, T0, () => 0.3, captains); assert.equal(r.error, null); return r.state!; };
  let state = go(null, org, { action: "start" });
  state = go(state, capA, { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a2" });
  state = go(state, capA, { action: "submit" });
  state = go(state, capB, { action: "place", round: "0-0", match: 0, team: 1, slot: 0, player: "b1" });
  state = go(state, capB, { action: "submit" });
  // Match 2: both teams have one player left for one spot — no choice, so it's done.
  assert.ok(state.completedAt);
  assert.deepEqual(state.spots.filter(spot => spot.match === 1).map(spot => [spot.team, spot.profileId, spot.submitted]).sort(), [[0, "a1", true], [1, "b2", true]]);
  // With a spare player there's still a choice: nothing is filled.
  const spare: SelectionRosters = [["a1", "a2", "a3"], ["b1", "b2"]];
  let other = applyBox(s, spare, null, org, { action: "start" }, T0, () => 0.3, captains).state!;
  other = applyBox(s, spare, other, capA, { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a2" }, T0, () => 0.3, captains).state!;
  other = applyBox(s, spare, other, capA, { action: "submit" }, T0, () => 0.3, captains).state!;
  other = applyBox(s, spare, other, capB, { action: "place", round: "0-0", match: 0, team: 1, slot: 0, player: "b1" }, T0, () => 0.3, captains).state!;
  other = applyBox(s, spare, other, capB, { action: "submit" }, T0, () => 0.3, captains).state!;
  assert.equal(other.completedAt, null);
  assert.deepEqual(boxTurn(s, other.spots), { round: "0-0", match: 1, team: 0, opening: false });
  assert.ok(other.spots.some(spot => spot.match === 1 && spot.team === 1 && spot.profileId === "b2" && spot.submitted));
});
