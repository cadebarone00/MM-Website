import { test } from "node:test";
import assert from "node:assert/strict";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import type { Position } from "@/lib/platform/golfGps/courseMap/features";
import type { HoleEnds } from "@/lib/courseKit/tournamentSetup";
import { sceneryFacing, sceneryPinSpots, type XZ } from "./sceneryWorld";

// A flat projection good enough for a test: meters east as x, meters north as minus z (the scene's own axes).
const meters = Math.PI * 6371008.8 / 180, c = Math.cos(33.8 * Math.PI / 180);
const project = ([lng, lat]: Position): XZ => ({ x: (lng + 116.4) * meters * c, z: -(lat - 33.8) * meters });

/** Even-odd test in the scene's x, z. */
function inside(p: XZ, ring: XZ[]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a.z > p.z) !== (b.z > p.z) && p.x < a.x + ((p.z - a.z) * (b.x - a.x)) / (b.z - a.z)) hit = !hit;
  }
  return hit;
}

test("one cup per drawn green, even when a green is listed under two holes", () => {
  // A 30 m by 20 m green north of the origin, closed ring.
  const m = 1 / meters, e = m / c;
  const ring: Position[] = [[-116.4, 33.8 + 100 * m], [-116.4 + 30 * e, 33.8 + 100 * m], [-116.4 + 30 * e, 33.8 + 120 * m], [-116.4, 33.8 + 120 * m], [-116.4, 33.8 + 100 * m]];
  const green = { id: "green-shared", kind: "green", geometry: { type: "Polygon", coordinates: [ring] } };
  const line = { id: "line-9", kind: "hole_line", geometry: { type: "LineString", coordinates: [[-116.4, 33.8], [-116.4, 33.8 + 110 * m]] } };
  const view = { id: "course", holes: [{ number: 9, features: [line, green] }, { number: 18, features: [green] }] } as unknown as CourseView;
  const spots = sceneryPinSpots(view, project);
  assert.equal(spots.length, 1);
  assert.ok(inside(spots[0], ring.map(project)), "the cup lies on the green");
  const empty = { id: "course", holes: [{ number: 9, features: [line] }] } as unknown as CourseView;
  assert.deepEqual(sceneryPinSpots(empty, project), []);
});

test("a dropped piece faces the nearest tee or green; no hole lines = no facing", () => {
  const ends: HoleEnds[] = [{ hole: 2, tee: [-116.40, 33.80] as Position, green: [-116.40, 33.803] as Position }];
  // Same numbers as the course kit's facing (pieces' fronts are built on +z, z = minus north): 0 south, 90 east, 180 north, 270 west.
  assert.equal(Math.round(sceneryFacing(ends, [-116.40, 33.8025])!), 180);   // green is due north
  assert.equal(Math.round(sceneryFacing(ends, [-116.401, 33.803])!), 90);    // green is due east
  assert.equal(Math.round(sceneryFacing(ends, [-116.40, 33.8035])!), 0);     // green is due south
  assert.equal(Math.round(sceneryFacing(ends, [-116.399, 33.803])!), 270);   // green is due west
  assert.equal(Math.round(sceneryFacing(ends, [-116.40, 33.7995])!), 180);   // the tee is nearer, due north
  assert.equal(sceneryFacing([], [-116.4, 33.8]), null);
});
