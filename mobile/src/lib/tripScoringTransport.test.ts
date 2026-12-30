import test from "node:test";
import assert from "node:assert/strict";
import type { QueuedOp } from "../../../lib/platform/scoringQueue.ts";
import { tripScoringTransport } from "./tripScoringTransport.ts";

const op: QueuedOp = { profileId: "p", tripId: "t", roundNumber: 1, key: "key", opId: "op", groupId: "g", scoredProfileId: "p", kind: "own", entry: { hole: 1, strokes: 4 }, baseVersion: 0, supersedes: [], clientUpdatedAt: "2026-11-24T00:00:00Z", status: "pending" };
const batch = { groupId: "g", scoredProfileId: "p", ops: [op] };
test("sends scoped operations and accepts an acknowledged score", async () => {
  let sent: unknown;
  const send = tripScoringTransport("t", "p", async (_path, init) => { sent = init.body; return { status: 200, body: { ok: true, results: [{ opId: "op", status: "applied", version: 1 }], scoring: null } }; });
  assert.equal((await send(batch)).ok, true);
  assert.equal((sent as { expectedProfileId: string }).expectedProfileId, "p");
});
test("never sends another account's queue or accepts an incomplete response", async () => {
  let calls = 0;
  const send = tripScoringTransport("t", "other", async () => { calls++; return { status: 200, body: {} }; });
  assert.deepEqual(await send(batch), { ok: false, reason: "wrong-account" }); assert.equal(calls, 0);
  const incomplete = tripScoringTransport("t", "p", async () => ({ status: 200, body: { ok: true, results: [] } }));
  assert.deepEqual(await incomplete(batch), { ok: false, reason: "error" });
});
test("preserves pending work on offline and account failures", async () => {
  for (const [status, body, reason] of [[0, null, "offline"], [401, null, "signed-out"], [409, { reason: "wrong-account" }, "wrong-account"], [403, { reason: "locked" }, "locked"]] as const) {
    const send = tripScoringTransport("t", "p", async () => ({ status, body }));
    assert.deepEqual(await send(batch), { ok: false, reason });
  }
});

test("a scorekeeper's score for another player goes to the scorekeeping route; a refusal there is kept, never resent", async () => {
  const kept: QueuedOp = { ...op, opId: "k", scoredProfileId: "cam", kind: "keeper" };
  let path = "", sent: unknown;
  const send = tripScoringTransport("t", "p", async (to, init) => { path = to; sent = init.body; return { status: 200, body: { ok: true, results: [{ opId: "k", status: "applied", version: 1 }], scoring: null } }; });
  assert.equal((await send({ groupId: "g", scoredProfileId: "cam", ops: [kept] })).ok, true);
  assert.equal(path, "/api/app/golf-trips/t/scorekeeping");
  assert.deepEqual([(sent as { action: string }).action, (sent as { scoredProfileId: string }).scoredProfileId, (sent as { expectedProfileId: string }).expectedProfileId], ["scores", "cam", "p"]);
  // My own card still goes the usual way.
  await send(batch);
  assert.equal(path, "/api/golf-trips/t/scoring");
  // The organizer handed the scorecard to someone else: the server says no; the score stays on the phone, not resent.
  const refused = tripScoringTransport("t", "p", async () => ({ status: 403, body: { ok: false, reason: "locked", error: "Only your group's scorekeeper can enter scores." } }));
  assert.deepEqual(await refused({ groupId: "g", scoredProfileId: "cam", ops: [kept] }), { ok: false, reason: "locked" });
  // A refusal that can pass later ("Start the round first") keeps the score waiting, to be sent again.
  const later = tripScoringTransport("t", "p", async () => ({ status: 403, body: { ok: false, error: "Start the round first." } }));
  assert.deepEqual(await later({ groupId: "g", scoredProfileId: "cam", ops: [kept] }), { ok: false, reason: "error" });
});
