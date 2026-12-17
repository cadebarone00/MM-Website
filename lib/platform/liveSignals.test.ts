import { test } from "node:test";
import assert from "node:assert/strict";
import { checkEveryMs, leagueChannel, liveEventSignal, liveRoundSignal, LIVE_SAFETY_MS, liveTalkChannel, playRoundChannel, SIGNAL_EVENTS, tourneyChannel } from "./liveSignals.ts";
import { tripChannel } from "./tripLive.ts";

test("a Play round is announced on its own channel", () => {
  assert.deepEqual(liveRoundSignal({ kind: "play", sourceId: "r1" }), { channel: playRoundChannel("r1"), event: "round" });
});

test("a trip round is announced on the trip's existing channel (sourceId = trip:round)", () => {
  assert.deepEqual(liveRoundSignal({ kind: "trip", sourceId: "t9:3" }), { channel: tripChannel("t9"), event: "round" });
  assert.deepEqual(liveEventSignal({ kind: "trip", id: "t9" }), { channel: tripChannel("t9"), event: "round" });
});

test("tourney and league rounds are announced on their event's channel (phase 4)", () => {
  assert.deepEqual(liveRoundSignal({ kind: "tourney", sourceId: "x:1" }), { channel: tourneyChannel("x"), event: "tourney" });
  assert.deepEqual(liveRoundSignal({ kind: "league", sourceId: "y" }), { channel: leagueChannel("y"), event: "league" });
  assert.deepEqual(liveEventSignal({ kind: "league", id: "y" }), { channel: leagueChannel("y"), event: "league" });
  assert.equal(liveRoundSignal({ kind: "play", sourceId: "" }), null);
  assert.equal(liveEventSignal({ kind: "tourney", id: "" }), null);
});

test("checks slowly only when a signal covers the screen", () => {
  assert.equal(checkEveryMs(true, 4000), LIVE_SAFETY_MS);
  assert.equal(checkEveryMs(false, 4000), 4000);
});

test("channel names carry only ids", () => {
  assert.equal(liveTalkChannel("p1"), "live-talk:p1");
});

test("phones listen for every trip signal, including the phase 2 ones", () => {
  for (const e of ["round", "odds", "market", "trip", "draft", "selection", "games", "corrections", "talk", "dm", "invites", "tourney", "league"]) assert.ok((SIGNAL_EVENTS as readonly string[]).includes(e), e);
});
