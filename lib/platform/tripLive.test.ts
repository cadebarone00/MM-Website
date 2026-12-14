import assert from "node:assert/strict";
import test from "node:test";
import { mergePlayed, roundChangedMessage, tripChannel } from "./tripLive.ts";
import type { TripRoundScoring } from "./tripScoring.ts";

const r = (roundNumber: number, tag = "old") => ({ roundId: `${tag}-${roundNumber}`, roundNumber, groups: [], entries: [] }) as TripRoundScoring;

test("the channel is named per trip", () => assert.equal(tripChannel("abc"), "trip-scores:abc"));

test("the message says only which round changed", () => {
  const m = roundChangedMessage(4);
  assert.deepEqual(m, { event: "round", payload: { round: 4 } });
  assert.deepEqual(Object.keys(m.payload), ["round"]);
});

test("mergePlayed replaces a round and keeps the order", () => {
  const out = mergePlayed([r(1), r(2), r(3)], r(2, "new"));
  assert.deepEqual(out.map((x) => x.roundNumber), [1, 2, 3]);
  assert.equal(out[1].roundId, "new-2");
});

test("mergePlayed adds a round that was not there, in round order", () => {
  assert.deepEqual(mergePlayed([r(1), r(3)], r(2)).map((x) => x.roundNumber), [1, 2, 3]);
});
