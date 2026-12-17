import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { SAMPLE_TRIP_ID } from "@/lib/dev/sampleTripPage";
import { sampleMatchSelection } from "./sampleMatchSelection.ts";
import { mockReply, startMockTrip, stopMockTrip } from "./mockTripServer.ts";
import { tripHomeView } from "@/lib/platform/tripHome";

afterEach(stopMockTrip);
test("simulated match selections are interactive and isolated by round", () => {
  const { page, rounds } = sampleMatchSelection(12, "Singles", "Response", "2026-12-02", "2026-12-02T12:00:00Z");
  assert.equal(rounds.length, 6); // the 6-round simulator trip; stroke-play head-to-head rounds have one too (owner 2026-12-16)
  assert.equal(rounds[0].matches, 6);
  startMockTrip(page);
  const route = `/api/golf-trips/${SAMPLE_TRIP_ID}/match-selection`;
  const call = (method: string, body: unknown, query = "") => {
    const reply = mockReply(route + query, method, body)!;
    return { status: reply.status, data: JSON.parse(reply.text) };
  };
  const key = rounds[0].key;
  assert.equal(call("POST", { round: key, action: "start" }).status, 200);
  const member = page.savedTrip.members[0].profileId;
  const placed = call("POST", { round: key, action: "place", match: 0, team: 0, slot: 0, player: member });
  assert.equal(placed.data.spots[0].profileId, member);
  assert.equal(call("GET", null, `?round=${rounds[1].key}`).data.started, false);
  assert.equal(call("GET", null, `?round=${key}`).data.spots.length, 1);
  assert.equal(call("POST", { round: key, action: "place", match: 0, team: 1, slot: 0, player: member }).status, 403);
  startMockTrip(page);
  assert.equal(call("GET", null, `?round=${key}`).data.started, false);
});

test("formats and randomized selections use the shared match rules", () => {
  const { page, rounds } = sampleMatchSelection(12, "Fourball", "Randomized", "2026-12-02", "2026-12-02T12:00:00Z");
  assert.equal(rounds[0].matches, 3);
  startMockTrip(page);
  const route = `/api/golf-trips/${SAMPLE_TRIP_ID}/match-selection`;
  const reply = mockReply(route, "POST", { round: rounds[0].key, action: "randomize" })!;
  const data = JSON.parse(reply.text);
  assert.equal(reply.status, 200);
  assert.equal(data.spots.length, 12);
  assert.equal(data.completed, true);
  assert.equal(mockReply(route, "POST", { round: rounds[0].key, action: "confirm" })!.status, 200);
});

test("captains are required before a simulated selection can start and appear on their Home teams", () => {
  const { page, rounds } = sampleMatchSelection(12, "Singles", "Response", "2026-12-02", "2026-12-02T12:00:00Z");
  const home = tripHomeView(page, "2026-12-02T12:00", []);
  assert.equal(home.roster.slots?.[0].players.find(player => player.captain)?.name, page.savedTrip.members[0].displayName);
  assert.equal(home.roster.slots?.[1].players.find(player => player.captain)?.name, page.savedTrip.members[1].displayName);
  page.setupSnapshot.values.draftCaptains = { "0": page.savedTrip.members[0].profileId };
  startMockTrip(page);
  const route = `/api/golf-trips/${SAMPLE_TRIP_ID}/match-selection`;
  const get = mockReply(`${route}?round=${rounds[0].key}`, "GET", null)!;
  assert.match(JSON.parse(get.text).startError, /captain on each team/);
  assert.equal(mockReply(route, "POST", { round: rounds[0].key, action: "start" })!.status, 400);
});

test("Home shows joined unassigned players separately until they join a team", () => {
  const { page } = sampleMatchSelection(4, "Singles", "Response", "2026-12-02", "2026-12-02T12:00:00Z");
  page.setupSnapshot.values.submittedTeams = [[0], [1, 3]];
  const home = tripHomeView(page, "2026-12-02T12:00", []);
  assert.deepEqual(home.roster.unassigned.map(player => player.name), [page.savedTrip.members[2].displayName]);
  assert.equal(home.roster.slots?.[0].open, 1);
  page.setupSnapshot.values.submittedTeams = [[0, 2], [1, 3]];
  assert.deepEqual(tripHomeView(page, "2026-12-02T12:00", []).roster.unassigned, []);
});

test("boxes: all rounds in one box share one selection; a player goes once per round; confirming sets every round", () => {
  const { page, rounds } = sampleMatchSelection(4, "Singles", "Randomized", "2026-12-02", "2026-12-02T12:00:00Z", true);
  assert.ok(rounds.length >= 2 && rounds.every((r) => r.box === "b1"));
  startMockTrip(page);
  const route = `/api/golf-trips/${SAMPLE_TRIP_ID}/match-selection`;
  const call = (method: string, body: unknown, query = "") => { const reply = mockReply(route + query, method, body)!; return { status: reply.status, data: JSON.parse(reply.text) }; };
  // The old single-round route refuses rounds that belong to a box.
  assert.equal(call("GET", null, `?round=${rounds[0].key}`).status, 409);
  const box = (method: string, body: unknown, query = "") => { const reply = mockReply(`${route}/box${query}`, method, body)!; return { status: reply.status, data: JSON.parse(reply.text) }; };
  assert.equal(box("GET", null, "?box=b1").data.rounds.length, rounds.length);
  const drawn = box("POST", { box: "b1", action: "randomize" });
  assert.equal(drawn.status, 200);
  for (const r of rounds) {
    const ids = drawn.data.spots.filter((s: { round: string }) => s.round === r.key).map((s: { profileId: string }) => s.profileId);
    assert.equal(new Set(ids).size, ids.length);
  }
  assert.equal(box("POST", { box: "b1", action: "confirm" }).data.confirmed, true);
  const reloaded = JSON.parse(mockReply(`/api/golf-trips/${SAMPLE_TRIP_ID}/setup`, "GET", null)!.text);
  assert.deepEqual([...reloaded.values.completedMatchDrafts].sort(), rounds.map((r) => r.key).sort());
});
