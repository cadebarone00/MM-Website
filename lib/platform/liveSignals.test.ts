import { test } from "node:test";
import assert from "node:assert/strict";
import { checkEveryMs, liveEventSignal, liveRoundSignal, LIVE_SAFETY_MS, liveTalkChannel, playRoundChannel, SIGNAL_EVENTS } from "./liveSignals.ts";
import { tripChannel } from "./tripLive.ts";

test("a Play round is announced on its own channel", () => {
  assert.deepEqual(liveRoundSignal({ kind: "play", sourceId: "r1" }), { channel: playRoundChannel("r1"), event: "round" });
});

test("a trip round is announced on the trip's existing channel (sourceId = trip:round)", () => {
  assert.deepEqual(liveRoundSignal({ kind: "trip", sourceId: "t9:3" }), { channel: tripChannel("t9"), event: "round" });
  assert.deepEqual(liveEventSignal({ kind: "trip", id: "t9" }), { channel: tripChannel("t9"), event: "round" });
});

test("tourneys and leagues don't send signals yet, so they keep their old timer", () => {
  assert.equal(liveRoundSignal({ kind: "tourney", sourceId: "x:1" }), null);
  assert.equal(liveRoundSignal({ kind: "league", sourceId: "x" }), null);
  assert.equal(liveEventSignal({ kind: "league", id: "x" }), null);
  assert.equal(liveRoundSignal({ kind: "play", sourceId: "" }), null);
});

test("checks slowly only when a signal covers the screen", () => {
  assert.equal(checkEveryMs(true, 4000), LIVE_SAFETY_MS);
  assert.equal(checkEveryMs(false, 4000), 4000);
});

test("channel names carry only ids", () => {
  assert.equal(liveTalkChannel("p1"), "live-talk:p1");
});

test("phones listen for every trip signal, including the phase 2 ones", () => {
  for (const e of ["round", "odds", "market", "trip", "draft", "selection", "games", "corrections", "talk"]) assert.ok((SIGNAL_EVENTS as readonly string[]).includes(e), e);
});
