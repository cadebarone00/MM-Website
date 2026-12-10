import { test } from "node:test";
import assert from "node:assert/strict";
import { boxSessionFrom, runBoxRequest, type BoxRunInput } from "./matchSelectionBoxRun.ts";
import type { MatchDraftRound } from "./matchDraft.ts";

const draft = (key: string, number: number, box: string, type = "Response"): MatchDraftRound => ({ key, number, course: "Course", format: "Singles", matches: 2, perSide: 1, type, when: "", box, firstTeam: 1, putForwardMinutes: 4 });
const memberIds = ["a1", "a2", "b1", "b2"];
const base = (extra: Partial<BoxRunInput>): BoxRunInput => ({
  session: boxSessionFrom([draft("1-0", 2, "b1"), draft("0-0", 1, "b1"), draft("2-0", 3, "b2")], "b1")!, savedRounds: null,
  rosters: [["a1", "a2"], ["b1", "b2"]], captains: ["a1", "b1"], teamNames: ["A", "B"], members: [], memberIds,
  viewer: { profileId: "org", isOrganizer: true, captainOf: null, team: null }, state: null, teeMatches: {}, action: null, now: Date.parse("2027-04-21T18:00:00Z"), random: () => 0.4, ...extra,
});

test("boxSessionFrom: the box's rounds in round order with its settings", () => {
  const session = boxSessionFrom([draft("1-0", 2, "b1"), draft("0-0", 1, "b1"), draft("2-0", 3, "b2")], "b1")!;
  assert.deepEqual(session.rounds.map(round => round.key), ["0-0", "1-0"]);
  assert.equal(session.firstTeam, 1);
  assert.equal(session.putForwardMinutes, 4);
  assert.equal(boxSessionFrom([draft("0-0", 1, "b1", "Not selected")], "b1"), null);
  assert.equal(boxSessionFrom([], "b1"), null);
});

test("runBoxRequest: looking changes nothing; start saves; changed rounds after start are refused except Reset", () => {
  const look = runBoxRequest(base({}));
  assert.equal(look.status, 200);
  assert.ok("changed" in look && !look.changed && look.body.started === false && look.body.turn === null);
  const started = runBoxRequest(base({ action: { action: "start" } }));
  assert.ok("state" in started && started.changed && started.state);
  assert.deepEqual(started.status === 200 && started.body.turn, { round: "0-0", match: 0, team: 1, opening: true });
  const state = started.status === 200 ? started.state : null;
  const moved = runBoxRequest(base({ state, savedRounds: ["0-0"], action: { action: "submit" } }));
  assert.equal(moved.status, 409);
  const reset = runBoxRequest(base({ state, savedRounds: ["0-0"], action: { action: "reset" } }));
  assert.ok(reset.status === 200 && reset.state === null);
  assert.equal(runBoxRequest(base({ action: { action: "dance" } as never })).status, 400);
});

test("runBoxRequest: confirming gives every round's matches as member positions", () => {
  const randomized = base({ session: { ...base({}).session, type: "Randomized" } });
  const drawn = runBoxRequest({ ...randomized, action: { action: "randomize" } });
  assert.ok(drawn.status === 200);
  const confirmed = runBoxRequest({ ...randomized, state: drawn.state, action: { action: "confirm" } });
  assert.ok(confirmed.status === 200 && confirmed.results);
  assert.deepEqual(Object.keys(confirmed.results!), ["0-0", "1-0"]);
  for (const matches of Object.values(confirmed.results!)) for (const match of matches) { assert.equal(match.a.length, 1); assert.ok(match.a[0] <= 1 && match.b[0] >= 2); }
});

test("runBoxRequest: a Manual box shows the matches already entered until the organizer changes something", () => {
  const manual = base({ session: { ...base({}).session, type: "Manual" }, teeMatches: { "0-0": { "0": { a: [0], b: [2] } } } });
  const look = runBoxRequest(manual);
  assert.ok(look.status === 200 && !look.changed && look.state === null);
  assert.equal(look.status === 200 && look.body.spots.length, 2);
  const placed = runBoxRequest({ ...manual, action: { action: "place", round: "0-0", match: 1, team: 0, slot: 0, player: "a2" } });
  assert.ok(placed.status === 200 && placed.state!.spots.length === 3);
  const captain = runBoxRequest({ ...manual, viewer: { profileId: "a1", isOrganizer: false, captainOf: 0, team: 0 }, action: { action: "place", round: "0-0", match: 1, team: 0, slot: 0, player: "a2" } });
  assert.equal(captain.status, 403);
});

test("runBoxRequest: a pick type changed after start is refused except Reset (2026-12-09)", () => {
  const started = runBoxRequest(base({ action: { action: "start" } as never }));
  assert.ok(started.status === 200);
  const state = started.state;
  const ranks = { ...base({}).session, type: "Ranks" as const };
  assert.equal(runBoxRequest(base({ session: ranks, state, savedRounds: ["0-0", "1-0"], savedType: "Response" })).status, 409);
  assert.equal(runBoxRequest(base({ session: ranks, state, savedRounds: ["0-0", "1-0"], savedType: "Response", action: { action: "reset" } as never })).status, 200);
  assert.equal(runBoxRequest(base({ state, savedRounds: ["0-0", "1-0"], savedType: "Response" })).status, 200);
});
