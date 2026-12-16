import assert from "node:assert/strict";
import test from "node:test";
import { makeHole } from "./scores";

test("test player holes: low handicaps score lower, stats fit the score", () => {
  let seed = 1; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const avg = (hcp: number) => { let t = 0; for (let i = 0; i < 3000; i++) t += makeHole(1, 4, hcp, rand).strokes - 4; return t / 3000; };
  assert.ok(avg(2) < avg(18) && avg(18) < avg(28), "higher handicap, higher scores");
  for (let i = 0; i < 500; i++) {
    const h = makeHole(3, 3, 14, rand);
    assert.equal(h.fairway, null, "no fairway on a par 3");
    assert.ok(h.putts <= h.strokes && h.putts >= 0 && h.putts <= 3);
  }
});
