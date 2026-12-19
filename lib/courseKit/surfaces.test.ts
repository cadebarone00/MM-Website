import { test } from "node:test";
import assert from "node:assert/strict";
import { bandTriangles, stripeAngle, courseLook } from "./surfaces";
import type { XY } from "./model";

/** Is the point inside any triangle of a flat [x, z, x, z, ...] triangle list? */
function covered(triangles: number[], p: XY) {
  const side = (ax: number, az: number, bx: number, bz: number) => (bx - ax) * (p.z - az) - (bz - az) * (p.x - ax);
  for (let i = 0; i < triangles.length; i += 6) {
    const a = side(triangles[i], triangles[i + 1], triangles[i + 2], triangles[i + 3]), b = side(triangles[i + 2], triangles[i + 3], triangles[i + 4], triangles[i + 5]), c = side(triangles[i + 4], triangles[i + 5], triangles[i], triangles[i + 1]);
    if ((a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0)) return true;
  }
  return false;
}
const square: XY[] = [{ x: 0, z: 0 }, { x: 40, z: 0 }, { x: 40, z: 40 }, { x: 0, z: 40 }, { x: 0, z: 0 }];

test("a band reaches its full width outside every edge, and no further", () => {
  const band = bandTriangles(square, 3);
  assert.equal(band.length % 6, 0);
  for (const p of [{ x: 20, z: -2.9 }, { x: 42.9, z: 20 }, { x: 20, z: 42.9 }, { x: -2.9, z: 20 }]) assert.ok(covered(band, p), `missing at ${p.x},${p.z}`);
  for (const p of [{ x: 20, z: -3.2 }, { x: 43.2, z: 20 }, { x: 20, z: 20 }]) assert.ok(!covered(band, p), `spilled at ${p.x},${p.z}`);
});

test("a band wraps around corners with no gap", () => {
  const band = bandTriangles(square, 3);
  assert.ok(covered(band, { x: -1.9, z: -1.9 }));   // 2.7 from the corner: inside the rounded join
  assert.ok(!covered(band, { x: -2.9, z: -2.9 }));  // 4.1 from the corner: beyond it
});

test("a ring given without its closing point makes the same band", () => {
  assert.deepEqual(bandTriangles(square.slice(0, -1), 3), bandTriangles(square, 3));
});

test("a shape too small to have an outline, or a zero width, makes nothing", () => {
  assert.deepEqual(bandTriangles([{ x: 0, z: 0 }, { x: 1, z: 1 }], 3), []);
  assert.deepEqual(bandTriangles(square, 0), []);
});

test("stripes follow the nearest stretch of the nearest hole line, whatever hole the fairway is labelled", () => {
  const northSouth: XY[] = [{ x: 0, z: 300 }, { x: 0, z: 0 }], eastWest: XY[] = [{ x: 500, z: 100 }, { x: 800, z: 100 }];
  const fairwayOnFirst: XY[] = [{ x: -15, z: 100 }, { x: 15, z: 100 }, { x: 15, z: 200 }, { x: -15, z: 200 }, { x: -15, z: 100 }];
  const fairwayOnSecond = fairwayOnFirst.map(p => ({ x: p.x + 650, z: p.z - 50 }));
  const along = (angle: number) => ({ x: Math.abs(Math.cos(angle)), z: Math.abs(Math.sin(angle)) });
  assert.ok(along(stripeAngle(fairwayOnFirst, [northSouth, eastWest])).z > .99);
  assert.ok(along(stripeAngle(fairwayOnSecond, [northSouth, eastWest])).x > .99);
});

test("a dogleg fairway takes the direction of the leg it sits on", () => {
  const dogleg: XY[] = [{ x: 0, z: 0 }, { x: 200, z: 0 }, { x: 200, z: 200 }];
  const secondLeg: XY[] = [{ x: 185, z: 60 }, { x: 215, z: 60 }, { x: 215, z: 160 }, { x: 185, z: 160 }, { x: 185, z: 60 }];
  assert.ok(Math.abs(Math.sin(stripeAngle(secondLeg, [dogleg]))) > .99);
});

test("with no hole line to follow, stripes have a steady default", () => {
  assert.equal(stripeAngle(square, []), 0);
});

test("Pete Dye plays on dormant tan rough under the Maroon Masters flag; a course we know nothing about stays green with a plain flag", () => {
  assert.deepEqual(courseLook("8d216375-78d5-4c7a-aaa2-a70a947c7834"), { rough: "dormant", flag: "maroonMasters" });
  assert.deepEqual(courseLook("some-other-course"), { rough: "green", flag: "plain" });
});
