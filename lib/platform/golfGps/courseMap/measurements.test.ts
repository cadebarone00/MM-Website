import assert from "node:assert/strict";
import test from "node:test";
import { distanceMeters, distanceYards, offsetByYards } from "../distance";
import type { GolfCoordinate } from "../domain";
import type { CourseMapFeature, Position } from "./features";
import { autoHoleLine, defaultTarget, featureCenter, greenFromPoint, lineLengthYards, presetFor, presetShape, SHAPE_PRESETS, smoothShape, teeBox, transformShape } from "./measurements";

const ORIGIN: GolfCoordinate = { lat: 36.5, lng: -121.9 };
const YARD = 0.9144;
const at = (north: number, east: number) => offsetByYards(ORIGIN, north, east);
const pos = (c: GolfCoordinate): Position => [c.lng, c.lat];
/** A rectangle centered `north` yards up, `nsMeters` tall and `ewMeters` wide. */
function rect(id: string, kind: CourseMapFeature["kind"], north: number, nsMeters: number, ewMeters: number, extra: Partial<CourseMapFeature> = {}): CourseMapFeature {
  const n = nsMeters / YARD / 2, e = ewMeters / YARD / 2;
  const corners = [at(north - n, -e), at(north - n, e), at(north + n, e), at(north + n, -e)];
  return { id, kind, source: "osm", holes: [1], geometry: { type: "Polygon", coordinates: [[...corners.map(pos), pos(corners[0])]] }, ...extra };
}
const green = rect("g", "green", 400, 30, 20);
const near = (a: number, b: number, tolerance: number) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`);

test("greenFromPoint measures front and back along the player's own line", () => {
  const fromSouth = greenFromPoint(green, at(250, 0))!;
  assert.ok(fromSouth.front.lat < fromSouth.center.lat && fromSouth.back.lat > fromSouth.center.lat);
  near(distanceMeters(fromSouth.front, fromSouth.back), 30, 1);

  const fromWest = greenFromPoint(green, at(400, -150))!;
  assert.ok(fromWest.front.lng < fromWest.center.lng && fromWest.back.lng > fromWest.center.lng);
  near(distanceMeters(fromWest.front, fromWest.back), 20, 1);
});

test("greenFromPoint gives nothing from on the green's center or for a shape that isn't an outline", () => {
  assert.equal(greenFromPoint(green, featureCenter(green)), null);
  const dot: CourseMapFeature = { id: "d", kind: "tree", source: "balata", holes: [1], geometry: { type: "Point", coordinates: pos(at(400, 0)) } };
  assert.equal(greenFromPoint(dot, at(0, 0)), null);
});

test("featureCenter finds the middle of an outline, a line and a point", () => {
  near(distanceMeters(featureCenter(green), at(400, 0)), 0, 0.5);
  const line: CourseMapFeature = { id: "l", kind: "hole_line", source: "osm", holes: [1], geometry: { type: "LineString", coordinates: [pos(at(0, 0)), pos(at(100, 0)), pos(at(100, 300))] } };
  near(distanceMeters(featureCenter(line), at(100, 100)), 0, 1);
});

test("autoHoleLine joins the tee to the green center", () => {
  const back = rect("t-back", "tee", 0, 8, 6, { teeSetKeys: ["black"] });
  const forward = rect("t-fwd", "tee", 120, 8, 6, { teeSetKeys: ["red"] });
  const line = autoHoleLine(1, [back, forward, green])!;
  assert.equal(line.source, "auto");
  assert.equal(line.id, "auto:hole_line:1");
  assert.deepEqual(line.holes, [1]);
  assert.equal(line.geometry.type, "LineString");
  const [start, end] = line.geometry.coordinates as Position[];
  near(distanceMeters({ lat: start[1], lng: start[0] }, at(0, 0)), 0, 0.5); // farthest tee by default
  near(distanceMeters({ lat: end[1], lng: end[0] }, at(400, 0)), 0, 0.5);

  const fromRed = autoHoleLine(1, [back, forward, green], "red")!;
  const [redStart] = fromRed.geometry.coordinates as Position[];
  near(distanceMeters({ lat: redStart[1], lng: redStart[0] }, at(120, 0)), 0, 0.5);
});

test("autoHoleLine gives nothing without a tee, without a green, or when a line is already stored", () => {
  const tee = rect("t", "tee", 0, 8, 6);
  assert.equal(autoHoleLine(1, [green]), null);
  assert.equal(autoHoleLine(1, [tee]), null);
  const stored: CourseMapFeature = { id: "s", kind: "hole_line", source: "osm", holes: [1], geometry: { type: "LineString", coordinates: [pos(at(0, 0)), pos(at(400, 0))] } };
  assert.equal(autoHoleLine(1, [tee, green, stored]), null);
  assert.equal(autoHoleLine(2, [tee, green]), null); // those shapes belong to hole 1
});

test("defaultTarget sits 250 yards down the hole line, or on the green for short holes", () => {
  const straight: Position[] = [pos(at(0, 0)), pos(at(400, 0))];
  near(lineLengthYards(straight), 400, 1);
  near(distanceYards(at(0, 0), defaultTarget(4, straight)), 250, 1);

  const dogleg: Position[] = [pos(at(0, 0)), pos(at(200, 0)), pos(at(200, 200))];
  near(distanceMeters(defaultTarget(4, dogleg), at(200, 50)), 0, 1.5);

  near(distanceMeters(defaultTarget(3, straight), at(400, 0)), 0, 0.5);
  const shortPar4: Position[] = [pos(at(0, 0)), pos(at(280, 0))];
  near(distanceMeters(defaultTarget(4, shortPar4), at(280, 0)), 0, 0.5);
});

test("teeBox makes a 12 by 8 yard box around a click, long side along the hole", () => {
  const north = teeBox(at(0, 0), 0);
  assert.equal(north.type, "Polygon");
  const ring = north.coordinates[0];
  assert.equal(ring.length, 5);
  assert.deepEqual(ring[0], ring[4]);
  const side = (i: number) => distanceMeters({ lat: ring[i][1], lng: ring[i][0] }, { lat: ring[i + 1][1], lng: ring[i + 1][0] }) / YARD;
  assert.deepEqual([0, 1, 2, 3].map((i) => Math.round(side(i))).sort((a, b) => a - b), [8, 8, 12, 12]);
  const lats = ring.map((p) => p[1]), lngs = ring.map((p) => p[0]);
  near((Math.max(...lats) - Math.min(...lats)) * 111_195 / YARD, 12, 0.2); // long side runs north-south
  const box: CourseMapFeature = { id: "t", kind: "tee", source: "balata", holes: [1], geometry: north };
  near(distanceMeters(featureCenter(box), at(0, 0)), 0, 0.1);
  assert.ok(ring.flat().every((n) => Number(n.toFixed(9)) === n)); // the drawing tool accepts at most 9 decimals

  const east = teeBox(at(0, 0), 90).coordinates[0];
  const eastLngs = east.map((p) => p[0]);
  near((Math.max(...eastLngs) - Math.min(...eastLngs)) * 111_195 * Math.cos((36.5 * Math.PI) / 180) / YARD, 12, 0.2);
  assert.ok(lngs.length === 5);
});

test("preset shapes: square, oval and circle sizes, round ones closed with 24 points, no preset when drawing by hand", () => {
  const center = at(0, 0);
  const spanNS = (ring: Position[]) => { const lats = ring.map((p) => p[1]); return (Math.max(...lats) - Math.min(...lats)) * 111_195 / YARD; };
  const spanEW = (ring: Position[]) => { const lngs = ring.map((p) => p[0]); return (Math.max(...lngs) - Math.min(...lngs)) * 111_195 * Math.cos((36.5 * Math.PI) / 180) / YARD; };

  const square = presetShape(center, 0, "square", 10, 10).coordinates[0];
  assert.equal(square.length, 5);
  near(spanNS(square), 10, 0.2); near(spanEW(square), 10, 0.2);

  const oval = presetShape(center, 0, "oval", 30, 25).coordinates[0];
  assert.equal(oval.length, 25);
  assert.deepEqual(oval[0], oval[24]);
  near(spanNS(oval), 30, 0.3); near(spanEW(oval), 25, 0.3); // long side along the hole (north here)
  const turned = presetShape(center, 90, "oval", 30, 25).coordinates[0];
  near(spanEW(turned), 30, 0.3); // hole running east: long side east-west
  assert.ok(oval.flat().every((n) => Number(n.toFixed(9)) === n));

  const circle = presetShape(center, 37, "circle", 10, 10).coordinates[0];
  for (const p of circle) near(distanceMeters({ lat: p[1], lng: p[0] }, center) / YARD, 5, 0.05);

  near(spanNS(presetFor("green", "oval", center, 0)!.coordinates[0]), SHAPE_PRESETS.green!.sizes.oval![0], 0.3);
  assert.equal(presetFor("green", "draw", center, 0), null);
  assert.equal(presetFor("green", "square", center, 0), null); // greens offer only oval and circle
  assert.equal(presetFor("fairway", "oval", center, 0), null);
  assert.equal(SHAPE_PRESETS.tee!.initial, "rectangle");
  assert.equal(SHAPE_PRESETS.bunker!.initial, "draw");
});

test("transformShape turns clockwise and resizes around the middle; points stay put", () => {
  const box = teeBox(at(0, 0), 0); // 12 yd north-south, 8 yd east-west
  const spanNS = (ring: Position[]) => { const lats = ring.map((p) => p[1]); return (Math.max(...lats) - Math.min(...lats)) * 111_195 / YARD; };
  const spanEW = (ring: Position[]) => { const lngs = ring.map((p) => p[0]); return (Math.max(...lngs) - Math.min(...lngs)) * 111_195 * Math.cos((36.5 * Math.PI) / 180) / YARD; };
  const turned = transformShape(box, { degrees: 90 });
  assert.equal(turned.type, "Polygon");
  const ring = (turned as typeof box).coordinates[0];
  near(spanEW(ring), 12, 0.2); near(spanNS(ring), 8, 0.2);
  assert.deepEqual(ring[0], ring[ring.length - 1]);
  // Clockwise: the north-west corner (first is south-west) moves toward the north-east.
  const first = box.coordinates[0][0], firstTurned = ring[0];
  assert.ok(firstTurned[1] > first[1], "south-west corner turned clockwise ends up north-west");
  const bigger = (transformShape(box, { scale: 1.5 }) as typeof box).coordinates[0];
  near(spanNS(bigger), 18, 0.2); near(spanEW(bigger), 12, 0.2);
  const feature = (g: typeof box): CourseMapFeature => ({ id: "t", kind: "tee", source: "balata", holes: [1], geometry: g });
  near(distanceMeters(featureCenter(feature(transformShape(box, { scale: 1.5 }) as typeof box)), at(0, 0)), 0, 0.1);
  const line = transformShape({ type: "LineString", coordinates: [pos(at(0, 0)), pos(at(10, 0))] }, { degrees: 90 });
  assert.equal(line.type, "LineString");
  const point = { type: "Point" as const, coordinates: pos(at(0, 0)) };
  assert.deepEqual(transformShape(point, { degrees: 45, scale: 2 }), point);
});

test("transformShape slides a shape north / east by yards without changing its size", () => {
  const box = teeBox(at(0, 0), 0);
  const moved = transformShape(box, { moveYards: { north: 3, east: -2 } }) as typeof box;
  const feature = (g: typeof box): CourseMapFeature => ({ id: "t", kind: "tee", source: "balata", holes: [1], geometry: g });
  near(distanceMeters(featureCenter(feature(moved)), at(3, -2)), 0, 0.1);
  const side = (r: Position[], i: number) => distanceMeters({ lat: r[i][1], lng: r[i][0] }, { lat: r[i + 1][1], lng: r[i + 1][0] });
  near(side(moved.coordinates[0], 0), side(box.coordinates[0], 0), 0.01);
});

test("transformShape stretches along one direction only", () => {
  const box = teeBox(at(0, 0), 0); // 12 yd north-south, 8 yd east-west
  const spanNS = (ring: Position[]) => { const lats = ring.map((p) => p[1]); return (Math.max(...lats) - Math.min(...lats)) * 111_195 / YARD; };
  const spanEW = (ring: Position[]) => { const lngs = ring.map((p) => p[0]); return (Math.max(...lngs) - Math.min(...lngs)) * 111_195 * Math.cos((36.5 * Math.PI) / 180) / YARD; };
  const longer = (transformShape(box, { stretch: { bearing: 0, factor: 1.5 } }) as typeof box).coordinates[0];
  near(spanNS(longer), 18, 0.2); near(spanEW(longer), 8, 0.2);
  const narrower = (transformShape(box, { stretch: { bearing: 90, factor: 0.5 } }) as typeof box).coordinates[0];
  near(spanNS(narrower), 12, 0.2); near(spanEW(narrower), 4, 0.2);
});

test("smoothShape rounds a jagged freehand outline, drops dots and keeps its size and place", () => {
  // A 30-yard square traced with a shaky hand: a small zig-zag along every side.
  const corners: GolfCoordinate[] = [];
  const side = (from: [number, number], to: [number, number]) => {
    for (let i = 0; i < 30; i++) {
      const t = i / 30, wobble = i % 2 ? 0.4 : -0.4;
      const n = from[0] + (to[0] - from[0]) * t, e = from[1] + (to[1] - from[1]) * t;
      corners.push(at(n + (to[1] !== from[1] ? wobble : 0), e + (to[0] !== from[0] ? wobble : 0)));
    }
  };
  side([0, 0], [0, 30]); side([0, 30], [30, 30]); side([30, 30], [30, 0]); side([30, 0], [0, 0]);
  const ring = [...corners.map(pos), pos(corners[0])];
  const shaky = { type: "Polygon" as const, coordinates: [ring] };
  const smooth = smoothShape(shaky) as typeof shaky;
  const out = smooth.coordinates[0];
  assert.deepEqual(out[0], out[out.length - 1]);
  assert.ok(out.length < ring.length / 2, `${out.length} dots, was ${ring.length}`);
  const feature = (g: typeof shaky): CourseMapFeature => ({ id: "s", kind: "green", source: "balata", holes: [1], geometry: g });
  near(distanceMeters(featureCenter(feature(smooth)), featureCenter(feature(shaky))), 0, 0.3);
  const yards2 = (r: Position[]) => {
    const pts = r.slice(0, -1).map((p) => [(p[0] - ORIGIN.lng) * 111_195 * Math.cos((36.5 * Math.PI) / 180) / YARD, (p[1] - ORIGIN.lat) * 111_195 / YARD]);
    return Math.abs(pts.reduce((sum, p, i) => { const q = pts[(i + 1) % pts.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  };
  near(yards2(out) / yards2(ring), 1, 0.02);
  assert.ok(out.flat().every((n) => Number(n.toFixed(9)) === n));
  const point = { type: "Point" as const, coordinates: pos(at(0, 0)) };
  assert.deepEqual(smoothShape(point), point);
});
