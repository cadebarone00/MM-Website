import assert from "node:assert/strict";
import test from "node:test";
import { afterQuietReload, mergePlayed, pinnedToRound, roundChangedMessage, tripChannel, withFreshRound, type LiveTripData } from "./tripLive.ts";
import type { TripRoundScoring } from "./tripScoring.ts";

const r = (roundNumber: number, tag = "old") => ({ roundId: `${tag}-${roundNumber}`, roundNumber, groups: [], entries: [] }) as TripRoundScoring;
const live = (round: TripRoundScoring) => ({ scoring: round });
const ids = (data: LiveTripData) => data.played?.map((x) => x.roundId);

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

test("quiet reload keeps what is on screen now, so a merge that landed mid-reload survives", () => {
  const onScreen = { scoring: live(r(3)), played: mergePlayed([r(1), r(2)], r(2, "new")) };
  const out = afterQuietReload(onScreen, { scoring: live(r(3, "srv")), played: [] });
  assert.deepEqual(ids(out), ["old-1", "new-2"]);
  assert.equal(out.scoring?.scoring.roundId, "srv-3");
});

test("quiet reload: the live round moved on overnight → yesterday's live round joins played (never drops off)", () => {
  // Day 1: R1 live, nothing played. Day 2 morning (app resumed): server says live = R2, played = [] (skip).
  const out = afterQuietReload({ scoring: live(r(1, "day1")), played: [] }, { scoring: live(r(2, "srv")), played: [] });
  assert.deepEqual(ids(out), ["day1-1"]);
  // The trip is over (no live round at all): the last live round stays too.
  const after = afterQuietReload({ scoring: live(r(3, "last")), played: [r(1), r(2)] }, { scoring: null, played: [] });
  assert.deepEqual(ids(after), ["old-1", "old-2", "last-3"]);
});

test("quiet reload: today's other rounds from the server replace the copies on screen; the live round is never in played", () => {
  const out = afterQuietReload({ scoring: live(r(2)), played: [r(1), r(3)] }, { scoring: live(r(2, "srv")), played: [r(3, "srv"), r(2, "srv")] });
  assert.deepEqual(ids(out), ["old-1", "srv-3"]);
});

test("quiet reload: net inputs keep every round on screen, the server's rounds win", () => {
  const out = afterQuietReload({ netInputs: { 1: "r1-old", 2: "r2-old" } }, { netInputs: { 2: "r2-new" } });
  assert.deepEqual(out.netInputs, { 1: "r1-old", 2: "r2-new" });
  assert.deepEqual(afterQuietReload({ netInputs: { 1: "a" } }, {}).netInputs, { 1: "a" });
});

test("a round's fresh scores: the live round is swapped in place, keeping the tee times on its groups", () => {
  const group = (teeAt?: string) => ({ id: "g1", groupNumber: 1, lockedAt: null, players: [], ...(teeAt ? { teeIndex: 0, teeAt } : {}) });
  const onScreen = { scoring: { tripId: "t", scoring: { ...r(2), groups: [group("2026-06-02T08:00")] } }, played: [r(1)] };
  const fresh = { ...r(2, "fresh"), groups: [{ ...group(), lockedAt: "now" }] };
  const out = withFreshRound(onScreen, fresh);
  assert.equal(out.scoring.scoring.roundId, "fresh-2");
  assert.equal(out.scoring.tripId, "t");
  assert.deepEqual([out.scoring.scoring.groups[0].teeAt, out.scoring.scoring.groups[0].lockedAt], ["2026-06-02T08:00", "now"]);
  assert.deepEqual(ids(out), ["old-1"]);
});

test("a round's fresh scores: any other round (or no live round) goes into played", () => {
  assert.deepEqual(ids(withFreshRound({ scoring: live(r(2)), played: [r(1)] }, r(1, "edit"))), ["edit-1"]);
  assert.deepEqual(ids(withFreshRound({ scoring: null, played: [r(1), r(2)] }, r(2, "edit"))), ["old-1", "edit-2"]);
});

test("pinned to a played round: it becomes the live round and the round that was live joins played", () => {
  const data = { scoring: { scoring: r(2), profileId: "me" }, played: [r(1)] };
  const out = pinnedToRound(data, "old-1");
  assert.equal(out.scoring.scoring.roundNumber, 1);
  assert.equal(out.scoring.profileId, "me");
  assert.deepEqual(ids(out), ["old-2"]);
});

test("pinned to the live round, or to a round not on the page: unchanged", () => {
  const data = { scoring: live(r(2)), played: [r(1)] };
  assert.equal(pinnedToRound(data, "old-2"), data);
  assert.equal(pinnedToRound(data, "old-9"), data);
  const none = { scoring: null, played: [r(1)] };
  assert.equal(pinnedToRound(none, "old-1"), none);
});
