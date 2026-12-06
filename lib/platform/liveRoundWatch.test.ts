import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLiveRound } from "./liveRounds.ts";
import { canWatch, eventExtraAllowed, stripEventExtra, type WatchFacts } from "./liveRoundWatch.ts";

const facts = (over: Partial<WatchFacts>): WatchFacts => ({ viewerId: "v", playerId: "p", visibility: "private", friends: false, blocked: false, ...over });

test("canWatch: the player always sees their own round", () => {
  assert.equal(canWatch(facts({ viewerId: "p", playerId: "p", visibility: "private" })), true);
});

test("canWatch: a block either way stops everything", () => {
  assert.equal(canWatch(facts({ visibility: "public", friends: true, blocked: true })), false);
});

test("canWatch: public profile = anyone", () => {
  assert.equal(canWatch(facts({ visibility: "public" })), true);
});

test("canWatch: private profile = friends only", () => {
  assert.equal(canWatch(facts({ visibility: "private" })), false);
  assert.equal(canWatch(facts({ visibility: "private", friends: true })), true);
});

test("eventExtraAllowed: public events, or members; Link only is not public", () => {
  assert.equal(eventExtraAllowed({ liveVisibility: "public", member: false }), true);
  assert.equal(eventExtraAllowed({ liveVisibility: "link", member: false }), false);
  assert.equal(eventExtraAllowed({ liveVisibility: "private", member: true }), true);
  assert.equal(eventExtraAllowed({ liveVisibility: null, member: false }), false);
});

test("stripEventExtra keeps the event name only", () => {
  const round = buildLiveRound({
    kind: "trip", sourceId: "t", player: { profileId: "p", name: "P", username: null, photoUrl: null }, course: "C", tee: null,
    order: [1], par: [4], yards: null, scores: [], tracked: { putts: false, fairways: false, greens: false }, startedAt: "2026-12-06T15:00:00Z",
    finishedAt: null, event: { name: "Myrtle", extra: { kind: "trip", match: "P vs Q", team: "Red" } },
  });
  assert.deepEqual(stripEventExtra(round, false).event, { name: "Myrtle", extra: null });
  assert.deepEqual(stripEventExtra(round, true).event, round.event);
});
