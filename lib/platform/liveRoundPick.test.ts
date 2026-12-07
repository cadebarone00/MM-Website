import { test } from "node:test";
import assert from "node:assert/strict";
import type { LiveRoundInput } from "./liveRounds.ts";
import { pickCurrent, placeLabel } from "./liveRoundPick.ts";

const now = new Date("2026-12-06T20:00:00Z");
const base: LiveRoundInput = {
  kind: "play", sourceId: "a", player: { profileId: "p", name: "P", username: null, photoUrl: null }, course: "C", tee: null,
  order: [1], par: [4], yards: null, scores: [], tracked: { putts: false, fairways: false, greens: false }, startedAt: "2026-12-06T15:00:00Z", finishedAt: null, event: null,
};

test("pickCurrent: the most recently started live round wins", () => {
  const older = { ...base, sourceId: "old", startedAt: "2026-12-06T14:00:00Z" };
  const newer = { ...base, sourceId: "new", kind: "trip" as const, startedAt: "2026-12-06T16:00:00Z" };
  assert.equal(pickCurrent([older, newer], now)?.sourceId, "new");
});

test("pickCurrent: a round finished over 60 minutes ago is dropped", () => {
  const done = { ...base, sourceId: "done", startedAt: "2026-12-06T17:00:00Z", finishedAt: "2026-12-06T18:30:00Z" };
  assert.equal(pickCurrent([base, done], now)?.sourceId, "a");
  assert.equal(pickCurrent([done], now), null);
  assert.equal(pickCurrent([], now), null);
});

test("placeLabel: ranks by score to par among players who have started; ties get T", () => {
  const field = [{ id: "a", toPar: -2, thru: 5 }, { id: "b", toPar: 1, thru: 4 }, { id: "c", toPar: 1, thru: 6 }, { id: "d", toPar: 0, thru: 0 }];
  assert.equal(placeLabel(field, "a"), "1st");
  assert.equal(placeLabel(field, "b"), "T2");
  assert.equal(placeLabel(field, "c"), "T2");
  assert.equal(placeLabel(field, "d"), null);
  assert.equal(placeLabel(field, "zzz"), null);
});

test("placeLabel: ordinals", () => {
  const field = [1, 2, 3, 4, 11, 12, 13, 21, 22].map((n, i) => ({ id: String(n), toPar: i, thru: 1 }));
  assert.deepEqual(["1", "2", "3", "4", "11", "12", "13", "21", "22"].map((id) => placeLabel(field, id)),
    ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"]);
});

test("pickCurrent: a round left open for more than 16 hours is not live (abandoned, never ended)", () => {
  const stale = { ...base, sourceId: "stale", startedAt: "2026-12-06T03:00:00Z" }; // 17h before now
  assert.equal(pickCurrent([stale], now), null);
  const fresh = { ...base, sourceId: "fresh", startedAt: "2026-12-06T05:00:00Z" }; // 15h
  assert.equal(pickCurrent([fresh], now)?.sourceId, "fresh");
});

test("pickCurrent whole day: a round finished hours ago still shows, and a round being played wins over it", () => {
  const morning = { ...base, sourceId: "t:3", kind: "tourney" as const, startedAt: "2026-12-06T13:00:00Z", finishedAt: "2026-12-06T17:00:00Z" };
  assert.equal(pickCurrent([morning], now)?.sourceId, undefined);
  assert.equal(pickCurrent([morning], now, { wholeDay: true })?.sourceId, "t:3");
  const playing = { ...base, sourceId: "t:4", kind: "tourney" as const, startedAt: "2026-12-06T12:00:00Z" };
  assert.equal(pickCurrent([morning, playing], now, { wholeDay: true })?.sourceId, "t:4");
  const yesterday = { ...morning, finishedAt: "2026-12-05T17:00:00Z" };
  assert.equal(pickCurrent([yesterday], now, { wholeDay: true }), null);
});
