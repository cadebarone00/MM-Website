import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { SAMPLE_TRIP_ID } from "@/lib/dev/sampleTripPage";
import { sampleMatchSelection } from "./sampleMatchSelection.ts";
import { mockReply, startMockTrip, stopMockTrip } from "./mockTripServer.ts";

afterEach(stopMockTrip);
test("simulated match selections are interactive and isolated by round", () => {
  const { page, rounds } = sampleMatchSelection(12, "Singles", "Response", "2026-12-02", "2026-12-02T12:00:00Z");
  assert.equal(rounds.length, 3);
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
