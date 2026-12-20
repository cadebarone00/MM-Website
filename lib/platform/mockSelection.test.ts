import { test } from "node:test";
import assert from "node:assert/strict";
import type { BoxResponse, BoxState } from "./matchSelectionBox.ts";
import type { MatchSelectionResponse, SelectionRound } from "./matchSelection.ts";
import { MOCK_PILLS, mockAct, mockBaseFromBox, mockBaseFromRound, mockResponse, mockSession, mockTick, type MockType } from "./mockSelection.ts";

const T0 = Date.parse("2027-04-20T18:00:00Z");
const round = (key: string, number: number, extra: Partial<SelectionRound> = {}): SelectionRound => ({
  key, number, course: "Pebble", format: "Singles", type: "Response", matches: 2, perSide: 1, rankMinutes: 5, putForwardMinutes: 3, responseMinutes: 2, ...extra,
});
const A = ["a1", "a2", "a3", "a4"], B = ["b1", "b2", "b3", "b4"];
const fixture = (extra: Partial<BoxResponse> = {}): BoxResponse => ({
  box: { id: "box1", type: "Response", firstTeam: 0 }, rounds: [round("0-0", 1), round("1-0", 2)],
  members: [...A, ...B].map(profileId => ({ profileId, name: profileId })), rosters: [A, B], captains: ["a1", "b1"], teamNames: ["Maroon", "White"],
  started: false, completed: false, confirmed: false, deadline: null, locked: [false, false], spots: [], turn: null,
  viewer: { profileId: "a3", isOrganizer: false, captainOf: null, team: 0 }, startError: null, now: new Date(T0).toISOString(), ...extra,
});

/** Run actions in order, failing the test on the first refusal. */
function run(type: MockType, state: BoxState | null, actions: Parameters<typeof mockAct>[3][], base = mockBaseFromBox(fixture())) {
  let s = state;
  for (const action of actions) {
    const out = mockAct(base, type, s, action, T0, () => 0.3);
    assert.equal(out.error, null, `${action.action}: ${out.error}`);
    s = out.state;
  }
  return s;
}

test("pills are Manual, Response, Ranks, Random", () => {
  assert.deepEqual(MOCK_PILLS.map(p => p.label), ["Manual", "Response", "Ranks", "Random"]);
  assert.equal(MOCK_PILLS.find(p => p.label === "Random")?.type, "Randomized");
});

test("the mock starts on the organizer's type", () => {
  assert.equal(mockBaseFromBox(fixture()).organizerType, "Response");
  assert.equal(mockBaseFromBox(fixture({ box: { id: "box1", type: "Manual", firstTeam: 0 } })).organizerType, "Manual");
});

test("missing organizer minutes default to 10", () => {
  const base = mockBaseFromBox(fixture({ rounds: [round("0-0", 1, { putForwardMinutes: 0, responseMinutes: 0, rankMinutes: 0 })] }));
  const session = mockSession(base, "Response");
  assert.equal(session.putForwardMinutes, 10);
  assert.equal(session.responseMinutes, 10);
  assert.equal(session.rankMinutes, 10);
  assert.ok(session.rounds.every(r => r.type === "Response"));
});

test("Response mock: each pick hands the turn over, no Submit", () => {
  const base = mockBaseFromBox(fixture());
  let s = run("Response", null, [{ action: "start" }, { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a2" }], base);
  assert.equal(mockResponse(base, "Response", s, T0).turn?.team, 1);
  s = run("Response", s, [{ action: "place", round: "0-0", match: 0, team: 1, slot: 0, player: "b3" }], base);
  assert.deepEqual(mockResponse(base, "Response", s, T0).turn, { round: "0-0", match: 1, team: 1, opening: true });
});

test("Response mock in pairs: the turn waits for the second player, and the last pick finishes it", () => {
  const base = mockBaseFromBox(fixture({ rounds: [round("0-0", 1, { matches: 1, perSide: 2 })] }));
  const place = (team: 0 | 1, slot: number, player: string) => ({ action: "place" as const, round: "0-0", match: 0, team, slot, player });
  let s = run("Response", null, [{ action: "start" }, place(0, 0, "a1")], base);
  assert.equal(mockResponse(base, "Response", s, T0).turn?.team, 0);
  s = run("Response", s, [place(0, 1, "a2")], base);
  assert.equal(mockResponse(base, "Response", s, T0).turn?.team, 1);
  s = run("Response", s, [place(1, 0, "b1"), place(1, 1, "b2")], base);
  assert.equal(mockResponse(base, "Response", s, T0).completed, true);
});

test("Ranks mock: both teams lock in, then confirm", () => {
  const places = (team: 0 | 1, ids: string[]) => ["0-0", "1-0"].flatMap(r => [0, 1].map(match => ({ action: "place" as const, round: r, match, team, slot: 0, player: ids[match] })));
  const s = run("Ranks", null, [{ action: "start" }, ...places(0, A), { action: "lock", team: 0 }, ...places(1, B), { action: "lock", team: 1 }, { action: "confirm" }]);
  assert.ok(s?.completedAt);
  assert.ok(s?.confirmedAt);
});

test("Randomized mock fills everything", () => {
  const base = mockBaseFromBox(fixture());
  const s = run("Randomized", null, [{ action: "randomize" }], base);
  assert.equal(mockResponse(base, "Randomized", s, T0).completed, true);
});

test("Manual mock places without Start", () => {
  const s = run("Manual", null, [{ action: "place", round: "0-0", match: 0, team: 1, slot: 0, player: "b2" }]);
  assert.equal(s?.spots.length, 1);
});

test("every pick is visible in the mock, even unsubmitted ones", () => {
  const base = mockBaseFromBox(fixture());
  const s = run("Response", null, [{ action: "start" }, { action: "place", round: "0-0", match: 0, team: 0, slot: 0, player: "a2" }], base);
  const spots = mockResponse(base, "Response", s, T0).spots;
  assert.equal(spots.length, 1);
  assert.ok(spots.every(spot => !spot.hidden && spot.profileId === "a2"));
});

test("timer expiry auto-finishes the turn, like the server", () => {
  const base = mockBaseFromBox(fixture());
  const s = run("Response", null, [{ action: "start" }], base)!;
  assert.equal(mockTick(base, "Response", s, T0 + 1000), s, "nothing changes before the deadline");
  const later = mockTick(base, "Response", s, T0 + 3 * 60_000 + 1000, () => 0.3);
  assert.notEqual(later, s);
  assert.equal(later!.spots.filter(spot => spot.team === 0 && spot.submitted).length, 1);
});

test("too few players gives a start error, not a crash", () => {
  const base = mockBaseFromBox(fixture({ rosters: [["a1"], ["b1"]] }));
  assert.ok(mockResponse(base, "Response", null, T0).startError);
  assert.ok(mockAct(base, "Response", null, { action: "start" }, T0).error);
});

test("a round with no box mocks as a box of one", () => {
  const box = fixture();
  const single: MatchSelectionResponse = { ...box, round: round("0-0", 1, { type: "Ranks" }), spots: [], turn: null };
  const base = mockBaseFromRound(single);
  assert.equal(base.organizerType, "Ranks");
  assert.deepEqual(base.session.rounds.map(r => r.key), ["0-0"]);
  assert.equal(base.session.id, "0-0");
});
