import assert from "node:assert/strict";
import test from "node:test";
import { distanceMeters, distanceYards, offsetByYards } from "../distance";
import type { GolfCoordinate } from "../domain";
import type { CourseMapFeature, Position } from "./features";
import { autoHoleLine, defaultTarget, featureCenter, greenFromPoint, lineLengthYards, teeBox } from "./measurements";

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
