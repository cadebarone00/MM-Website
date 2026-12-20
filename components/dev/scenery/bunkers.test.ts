import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { partUnder, bunkerBowls, bunkerProfile, insideDistance } from "./bunkers";

const square = [[0, 0], [12, 0], [12, 12], [0, 12]];

test("distance is positive inside and negative outside", () => {
  assert.equal(insideDistance(square, 6, 6), 6);
  assert.equal(insideDistance(square, -2, 6), -2);
});

test("a bunker has a raised lip, a sunken floor and leaves far ground alone", () => {
  assert.equal(bunkerProfile(-5, 6), 0);
  assert.ok(bunkerProfile(0, 6) > 0.4);
  assert.ok(bunkerProfile(5, 6) < -1.5);
});

test("bowls face up, dip in the middle and split by picture", () => {
  const geo = bunkerBowls([square], () => 10, new Vector3(-300, 420, 220));
  const p = geo.getAttribute("position"), n = geo.getAttribute("normal");
  let low = Infinity, high = -Infinity;
  for (let i = 0; i < p.count; i++) { low = Math.min(low, p.getY(i)); high = Math.max(high, p.getY(i)); assert.ok(n.getY(i) > 0); }
  assert.ok(low < 8.6 && high > 10.4);
  assert.equal(partUnder(geo, 500, 500, 100, 100).getIndex()!.count, 0);
  assert.equal(partUnder(geo, 6, 6, 100, 100).getIndex()!.count, geo.getIndex()!.count);
});
