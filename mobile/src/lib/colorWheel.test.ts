import assert from "node:assert/strict";
import test from "node:test";
import { hexToHsv, hsvToHex, wheelAt, wheelSpot } from "./colorWheel.ts";

test("colors survive the trip through the wheel", () => {
  for (const hex of ["#6b1e2a", "#f7f3ea", "#1a2f5a", "#000000", "#ffffff", "#00ff00", "#5e35b1"]) assert.equal(hsvToHex(hexToHsv(hex)), hex);
  assert.equal(hsvToHex({ h: 0, s: 1, v: 1 }), "#ff0000");
  assert.equal(hsvToHex({ h: 240, s: 1, v: 1 }), "#0000ff");
});

test("a touch on the wheel: middle is white, the rim is full color, outside stays on the rim", () => {
  assert.equal(wheelAt(100, 100, 100).s, 0);
  assert.deepEqual(wheelAt(200, 100, 100), { h: 0, s: 1 });
  assert.deepEqual(wheelAt(100, 400, 100), { h: 90, s: 1 });
  const spot = wheelSpot({ h: 200, s: 0.5 }, 100), back = wheelAt(spot.x, spot.y, 100);
  assert.ok(Math.abs(back.h - 200) < 1e-6 && Math.abs(back.s - 0.5) < 1e-6);
});
