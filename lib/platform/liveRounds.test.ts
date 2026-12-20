import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLiveRound, hasLiveStats, isLive, liveCard, sortCards, toParLabel, type LiveRoundInput } from "./liveRounds.ts";

const PAR = [4, 4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 3, 5, 4]; // 72
const YARDS = PAR.map((p, i) => p * 100 + i);
const all18 = Array.from({ length: 18 }, (_, i) => i + 1);
const player = { profileId: "p1", name: "Cade Barone", username: "cade", photoUrl: null };

function input(over: Partial<LiveRoundInput> = {}): LiveRoundInput {
  return {
    kind: "play", sourceId: "r1", player, course: "Pebble Beach", tee: "Blue", order: all18, par: PAR, yards: YARDS,
    scores: [], tracked: { putts: false, fairways: false, greens: false }, startedAt: "2026-12-06T15:00:00Z", finishedAt: null, event: null,
    ...over,
  };
}

test("buildLiveRound counts thru, toPar and pace", () => {
  const r = buildLiveRound(input({ scores: [{ hole: 1, strokes: 5 }, { hole: 2, strokes: 4 }, { hole: 3, strokes: 3 }] }));
  assert.equal(r.thru, 3);
  assert.equal(r.toPar, 0);
  assert.equal(r.pace, 72);
  assert.deepEqual(r.currentHole, { hole: 4, yards: YARDS[3] });
  assert.equal(r.totalYards, YARDS.reduce((a, b) => a + b, 0));
  assert.equal(r.status, "live");
});

test("start on 10 follows play order", () => {
  const order = [10, 11, 12, 13, 14, 15, 16, 17, 18, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const r = buildLiveRound(input({ order, scores: [{ hole: 10, strokes: 4 }, { hole: 11, strokes: 4 }] }));
  assert.equal(r.currentHole?.hole, 12);
  assert.equal(r.holes[0].hole, 10);
  assert.equal(r.holes.length, 18);
});

test("nine holes only counts those holes", () => {
  const r = buildLiveRound(input({ order: [1, 2, 3, 4, 5, 6, 7, 8, 9], scores: [{ hole: 1, strokes: 4 }] }));
  assert.equal(r.holes.length, 9);
  assert.equal(r.pace, 36);
});

test("no yardages", () => {
  const r = buildLiveRound(input({ yards: null, scores: [{ hole: 1, strokes: 4 }] }));
  assert.equal(r.totalYards, null);
  assert.ok(r.holes.every((h) => h.yards === null));
  assert.equal(r.currentHole?.yards, null);
});

test("tracking configuration is retained before any hole is scored", () => {
  const enabled = { putts: true, fairways: true, greens: true };
  assert.deepEqual(buildLiveRound(input({ tracked: enabled })).tracked, enabled);
  assert.deepEqual(buildLiveRound(input()).tracked, { putts: false, fairways: false, greens: false });
});

test("untracked stats are null", () => {
  const r = buildLiveRound(input({ scores: [{ hole: 1, strokes: 4, putts: 2, fairway: "center" }] }));
  assert.deepEqual(r.stats, { fairways: null, greens: null, putts: null });
});

test("tracked stats count fairways on par 4/5, greens and putts", () => {
  const r = buildLiveRound(input({
    tracked: { putts: true, fairways: true, greens: true },
    scores: [
      { hole: 1, strokes: 4, putts: 2, fairway: "center", green: "center" },
      { hole: 2, strokes: 5, putts: 2, fairway: "left", green: "down" },
      { hole: 4, strokes: 3, putts: 1, fairway: null, green: "center" }, // par 3: no fairway
      { hole: 5, strokes: 5, putts: 2, fairway: "center", green: "center" },
    ],
  }));
  assert.equal(r.stats.fairways, "2/3");
  assert.equal(r.stats.greens, "3/4");
  assert.equal(r.stats.putts, 7);
});

test("unscored hole (null strokes) doesn't count", () => {
  const r = buildLiveRound(input({ scores: [{ hole: 1, strokes: 4 }, { hole: 2, strokes: null }] }));
  assert.equal(r.thru, 1);
  assert.equal(r.currentHole?.hole, 2);
});

test("no scores yet: thru 0, pace null, current hole is the first", () => {
  const r = buildLiveRound(input());
  assert.equal(r.thru, 0);
  assert.equal(r.pace, null);
  assert.equal(r.toPar, 0);
  assert.equal(r.currentHole?.hole, 1);
});

test("final when finishedAt set", () => {
  const scores = all18.map((hole) => ({ hole, strokes: PAR[hole - 1] + 1 }));
  const r = buildLiveRound(input({ scores, finishedAt: "2026-12-06T19:00:00Z" }));
  assert.equal(r.status, "final");
  assert.equal(r.currentHole, null);
  assert.equal(r.toPar, 18);
});

test("isLive drops after 60 minutes", () => {
  const now = new Date("2026-12-06T20:00:00Z");
  assert.equal(isLive({ finishedAt: new Date(now.getTime() - 61 * 60_000).toISOString() }, now), false);
  assert.equal(isLive({ finishedAt: new Date(now.getTime() - 59 * 60_000).toISOString() }, now), true);
  assert.equal(isLive({ finishedAt: null }, now), true);
});

test("liveCard carries the summary and event name", () => {
  const r = buildLiveRound(input({ scores: [{ hole: 1, strokes: 5 }], event: { name: "Myrtle Trip", extra: null } }));
  const c = liveCard(r);
  assert.equal(c.toPar, 1);
  assert.equal(c.thru, 1);
  assert.equal(c.eventName, "Myrtle Trip");
  assert.equal(c.course, "Pebble Beach");
});

test("sortCards: live furthest along first, final last", () => {
  const card = (name: string, thru: number, status: "live" | "final") => ({ ...liveCard(buildLiveRound(input())), player: { ...player, name }, thru, status });
  const sorted = sortCards([card("C", 18, "final"), card("B", 4, "live"), card("A", 11, "live")]);
  assert.deepEqual(sorted.map((c) => c.player.name), ["A", "B", "C"]);
});

test("toParLabel", () => {
  assert.equal(toParLabel(0), "E");
  assert.equal(toParLabel(3), "+3");
  assert.equal(toParLabel(-2), "-2");
});

test("stats show as on only once a tracked one is entered", () => {
  const on = { putts: true, fairways: true, greens: true }, off = { putts: false, fairways: false, greens: false };
  const blank = { putts: null, fairway: null, green: null };
  assert.equal(hasLiveStats(on, [blank]), false);
  assert.equal(hasLiveStats(on, [blank, { ...blank, putts: 0 }]), true);
  assert.equal(hasLiveStats(off, [{ ...blank, putts: 2 }]), false);
});
