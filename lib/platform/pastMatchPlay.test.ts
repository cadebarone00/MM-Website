import { test } from "node:test";
import assert from "node:assert/strict";
import { matchPlay, matchPoints, pointsLabel, strokesByHole } from "./pastMatchPlay.ts";

const fours = (changes: Record<number, number> = {}) => Array.from({ length: 18 }, (_, h) => changes[h] ?? 4);

test("match play from hole scores (owner 2026-12-09): lower wins the hole; closed out early; halved; missing hole = null", () => {
  assert.deepEqual(matchPlay([fours({ 0: 3, 1: 3, 2: 3 }), fours()], 18), { winner: 0, text: "3 & 2" });
  assert.equal(matchPlay([fours({ 17: 3 }), fours()], 18)!.text, "1 up");
  const early = fours(Object.fromEntries(Array.from({ length: 10 }, (_, h) => [h, 3])));
  assert.equal(matchPlay([early, fours()], 18)!.text, "10 & 8");
  assert.deepEqual(matchPlay([fours({ 0: 3 }), fours({ 17: 3 })], 18), { winner: "halved", text: "Halved" });
  assert.equal(matchPlay([fours().map((x, h) => h === 4 ? null : x), fours()], 18), null);
  assert.equal(matchPlay([fours().slice(0, 9), fours({ 8: 3 })], 9)!.winner, 1);
});

test("Nassau: Front 9 ½, Back 9 ½, Overall 1 (owner 2026-12-14)", () => {
  const r = matchPlay([fours({ 0: 3 }), fours({ 10: 3, 11: 3 })], 18, true)!;
  assert.deepEqual(r.nassau, [0, 1, 1]);
  assert.deepEqual(matchPoints({ winner: r.winner, nassau: r.nassau }), [0.5, 1.5]);
  assert.deepEqual(matchPoints({ winner: "halved" }), [0.5, 0.5]);
});

test("strokes go on the hardest holes; none without every hole handicap", () => {
  const si = Array.from({ length: 18 }, (_, h) => h + 1);
  assert.deepEqual(strokesByHole(3, si, 18)!.slice(0, 4), [1, 1, 1, 0]);
  assert.deepEqual(strokesByHole(20, si, 18)!.slice(0, 3), [2, 2, 1]);
  assert.equal(strokesByHole(3, null, 18), null);
});

test("a forfeit gives the side that didn't forfeit the full match (owner 2026-12-14)", () => {
  assert.deepEqual(matchPoints({ winner: 1, result: "Forfeit" }), [0, 1]);
  assert.deepEqual(matchPoints({ winner: 0, result: "Forfeit" }, true), [2, 0], "Nassau round: front ½ + back ½ + overall 1");
});

test("match points use the round's own values (owner 2026-12-24)", () => {
  assert.deepEqual(matchPoints({ winner: 0 }, false, { perMatch: 2, nassau: null }), [2, 0]);
  assert.deepEqual(matchPoints({ winner: "halved" }, false, { perMatch: 2, nassau: null }), [1, 1]);
  assert.deepEqual(matchPoints({ winner: 1, nassau: [0, 1, 1] }, true, { perMatch: 2, nassau: [1, 1, 2] }), [1, 3]);
  assert.deepEqual(matchPoints({ winner: 0, result: "Forfeit" }, true, { perMatch: 2, nassau: [1, 1, 2] }), [4, 0]);
  assert.deepEqual(matchPoints({ winner: 1, result: "Forfeit" }, false, { perMatch: 3, nassau: null }), [0, 3]);
});

test("points labels show halves and quarters", () => {
  assert.deepEqual([0, 0.25, 0.5, 0.75, 1, 1.25, 2.5, 3.75].map(pointsLabel), ["0", "¼", "½", "¾", "1", "1¼", "2½", "3¾"]);
});
