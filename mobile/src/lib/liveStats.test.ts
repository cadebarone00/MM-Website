import { test } from "node:test";
import assert from "node:assert/strict";
import { statsKeyOf, statsToSend } from "./liveStats.ts";
import type { MyStats } from "./useRoundScoring.ts";

const blank = (): MyStats => ({ putts: Array(18).fill(null), fairways: Array(18).fill(null), greens: Array(18).fill(null), penalties: Array(18).fill(null) });
const all = { putts: true, fairways: true, greens: true, penalties: true };
const none = new Map<number, string>();

test("sends only holes the round doesn't have, and only tracked stats", () => {
  const mine = blank(); mine.putts[0] = 2; mine.fairways[0] = "center"; mine.putts[1] = 0;
  const round = { holes: [{ profileId: "me", hole: 2, strokes: 3, putts: 0, fairway: null, green: null }, { profileId: "pal", hole: 1, strokes: 4, putts: 2, fairway: "center" as const, green: null }] };
  assert.deepEqual(statsToSend(mine, all, round, "me", none), [{ hole: 1, putts: 2, fairway: "center", green: null }]);
  assert.deepEqual(statsToSend(mine, { ...all, fairways: false }, round, "me", none)[0], { hole: 1, putts: 2, fairway: null, green: null });
});

test("a phone with no stats never clears the round's; a stat I sent and took off is cleared", () => {
  const round = { holes: [{ profileId: "me", hole: 1, strokes: 4, putts: 2, fairway: null, green: null }] };
  assert.deepEqual(statsToSend(blank(), all, round, "me", none), []);
  const sent = new Map([[1, statsKeyOf({ putts: 2, fairway: null, green: null })]]);
  assert.deepEqual(statsToSend(blank(), all, round, "me", sent), [{ hole: 1, putts: null, fairway: null, green: null }]);
});

test("a change back to what a stale refresh still shows is sent again", () => {
  const mine = blank(); mine.putts[0] = 2;
  const round = { holes: [{ profileId: "me", hole: 1, strokes: 4, putts: 2, fairway: null, green: null }] };
  assert.equal(statsToSend(mine, all, round, "me", new Map([[1, statsKeyOf({ putts: 3, fairway: null, green: null })]])).length, 1);
});
