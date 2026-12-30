import { test } from "node:test";
import assert from "node:assert/strict";
import { bestBall, playOrder, walkHoles } from "./walk.ts";

const fill = (n: number, from = 0, to = 18): (number | null)[] => Array.from({ length: 18 }, (_, i) => (i >= from && i < to ? n : null));

test("playOrder: the holes in the order played, from the start hole", () => {
  assert.deepEqual(playOrder(10), [10, 11, 12, 13, 14, 15, 16, 17, 18, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(playOrder(undefined).slice(0, 3), [1, 2, 3]);
  assert.deepEqual(playOrder(99).slice(0, 3), [1, 2, 3]);
  assert.deepEqual(playOrder(0).slice(0, 3), [1, 2, 3]);
  assert.equal(playOrder(7).length, 18);
});

test("walkHoles: match play counts holes won, with the lead after each", () => {
  const a = [3, 4, 5, ...fill(4).slice(3)], b = [4, 4, 4, ...fill(4).slice(3)];
  const walk = walkHoles(a, b, playOrder(1), { stroke: false, closeOut: false });
  assert.deepEqual(walk.counted.slice(0, 3), [{ hole: 1, diff: 1, lead: 1 }, { hole: 2, diff: 0, lead: 1 }, { hole: 3, diff: -1, lead: 0 }]);
  assert.equal(walk.counted.length, 18);
  assert.equal(walk.lead, 0);
});

test("walkHoles: stops at the first hole, in play order, that either side has no score for", () => {
  const a = fill(4), b = fill(5).map((s, i) => (i === 2 ? null : s)); // hole 3 missing for b
  assert.equal(walkHoles(a, b, playOrder(1), { stroke: false, closeOut: false }).counted.length, 2);
  // Starting on 10, hole 3 comes late: 10..18, 1, 2 are counted.
  assert.deepEqual(walkHoles(a, b, playOrder(10), { stroke: false, closeOut: false }).counted.map((c) => c.hole), [10, 11, 12, 13, 14, 15, 16, 17, 18, 1, 2]);
});

test("walkHoles: closeOut stops once the lead is bigger than the holes left", () => {
  const a = fill(3), b = fill(4);
  const closed = walkHoles(a, b, playOrder(1), { stroke: false, closeOut: true });
  assert.equal(closed.counted.length, 10); // 10 up with 8 to play
  assert.equal(closed.lead, 10);
  assert.equal(walkHoles(a, b, playOrder(1), { stroke: false, closeOut: false }).counted.length, 18);
});

test("walkHoles: stroke play counts strokes saved and never closes out", () => {
  const a = fill(3), b = fill(5);
  const walk = walkHoles(a, b, playOrder(1), { stroke: true, closeOut: false });
  assert.deepEqual(walk.counted[0], { hole: 1, diff: 2, lead: 2 });
  assert.equal(walk.lead, 36);
});

test("bestBall: a side's hole counts once every player has a score, strokes off each player's own", () => {
  const p1 = [5, 4, null, ...fill(4).slice(3)], p2 = [4, null, 3, ...fill(5).slice(3)];
  const side = bestBall([p1, p2]);
  assert.deepEqual(side.slice(0, 4), [4, null, null, 4]);
  const one = Array(18).fill(0); one[0] = 2;
  assert.equal(bestBall([p1, p2], [one, null])[0], 3); // p1's 5 less 2 strokes beats p2's 4
  assert.deepEqual(bestBall([]), Array(18).fill(null));
});
