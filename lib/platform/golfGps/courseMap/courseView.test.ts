import assert from "node:assert/strict";
import test from "node:test";
import { offsetByYards } from "../distance";
import type { GolfCoordinate, GolfCourse, GolfHole, GolfSourceMetadata } from "../domain";
import type { CourseMapState } from "./courseMapStore";
import { buildCourseView, coverageOf } from "./courseView";
import type { CourseMapFeature, Position } from "./features";

const ORIGIN: GolfCoordinate = { lat: 36.5, lng: -121.9 };
const OSM: GolfSourceMetadata = { provider: "openstreetmap", providerRecordId: "way/1" };
const coverage = { level: "mapped" } as unknown as GolfCourse["coverage"];
const verification = { status: "imported" } as const;
const box = (north: number, east: number, size = 10) => [offsetByYards(ORIGIN, north, east), offsetByYards(ORIGIN, north, east + size), offsetByYards(ORIGIN, north + size, east + size), offsetByYards(ORIGIN, north + size, east)];

/** A hole `n` laid out east of the last one; `mapped` = OpenStreetMap has its tee and green. */
function hole(n: number, mapped: boolean): GolfHole {
  const east = n * 200;
  return {
    id: `h${n}`, number: n, par: 4, strokeIndex: n, coverage, verification, fairways: [], bunkers: [], penaltyAreas: [],
    tees: [
      { id: `h${n}:blue`, teeSetId: "blue", name: "Blue", color: "blue", yardage: 400 },
      { id: `h${n}:red`, teeSetId: "red", name: "Red", yardage: 320 },
      ...(mapped ? [{ id: `h${n}:osm`, name: "Tee", location: { kind: "polygon" as const, polygon: { coordinates: box(0, east), source: OSM } } }] : []),
    ],
    ...(mapped && { green: { polygon: { coordinates: box(400, east, 30), source: OSM } } }),
  };
}
const course = (mappedHoles: number, holeCount = 18): GolfCourse => ({
  id: "c1", externalIds: [], name: "Test Links", address: { city: "Pebble Beach", state: "CA" }, location: ORIGIN, holeCount,
  teeSets: [{ id: "blue", name: "Blue" }, { id: "red", name: "Red" }], sources: [], coverage, verification,
  holes: Array.from({ length: holeCount }, (_, i) => hole(i + 1, i < mappedHoles)),
});
const state = (extra: Partial<CourseMapState> = {}): CourseMapState => ({ features: [], layers: {}, version: 7, scorecardOverrides: [], ...extra });
const ring = (north: number, east: number): Position[] => { const c = box(north, east).map((p): Position => [p.lng, p.lat]); return [...c, c[0]]; };

test("before the SQL is run the view still shows OpenStreetMap's shapes", () => {
  const view = buildCourseView(course(18), null);
  assert.equal(view.setUp, false);
  assert.equal(view.showsOsm, true);
  assert.equal(view.version, 0);
  assert.equal(view.holes.length, 18);
  assert.ok(view.holes.every((h) => h.gpsReady));
  assert.deepEqual([view.name, view.city, view.state, view.holeCount], ["Test Links", "Pebble Beach", "CA", 18]);
  assert.deepEqual(view.osmKinds.sort(), ["green", "tee"]);
  assert.equal(view.layers.green, "osm");
});

test("a hole lists its scorecard tees, not the mapped tee boxes", () => {
  const first = buildCourseView(course(18), state()).holes[0];
  assert.deepEqual(first.tees, [{ teeSetKey: "blue", name: "Blue", color: "blue", yardage: 400 }, { teeSetKey: "red", name: "Red", yardage: 320 }]);
  assert.deepEqual([first.par, first.strokeIndex], [4, 1]);
});

test("a hole with a tee and a green gets one auto hole line and a checklist", () => {
  const first = buildCourseView(course(18), state()).holes[0];
  const lines = first.features.filter((f) => f.kind === "hole_line");
  assert.deepEqual(lines.map((f) => f.source), ["auto"]);
  const item = (kind: string) => first.checklist.find((c) => c.kind === kind)!;
  assert.deepEqual(item("tee"), { kind: "tee", count: 1, source: "osm", required: true });
  assert.deepEqual(item("green"), { kind: "green", count: 1, source: "osm", required: true });
  assert.deepEqual(item("hole_line"), { kind: "hole_line", count: 1, source: "auto", required: true });
  assert.deepEqual(item("trees"), { kind: "trees", count: 0, source: null, required: false });
  assert.deepEqual(first.checklist.slice(0, 3).map((c) => c.kind), ["tee", "green", "hole_line"]);
  assert.equal(first.checklist.length, 12);
});

test("switching greens to Balata with none drawn leaves no hole GPS-ready (no mixing)", () => {
  const view = buildCourseView(course(18), state({ layers: { green: "balata" } }));
  assert.ok(view.holes.every((h) => !h.gpsReady));
  assert.equal(view.layers.green, "balata");
  assert.equal(coverageOf(view).mappedHoles, 0);
  assert.ok(view.osmKinds.includes("green")); // OpenStreetMap still HAS greens; they're just not shown
});

test("Balata shapes show on their holes, and whole-course shapes on every hole", () => {
  const trees: CourseMapFeature = { id: "t", kind: "trees", source: "balata", holes: [2, 3], geometry: { type: "Polygon", coordinates: [ring(200, 400)] } };
  const edge: CourseMapFeature = { id: "e", kind: "course_boundary", source: "balata", holes: [], geometry: { type: "Polygon", coordinates: [ring(0, 0)] } };
  const view = buildCourseView(course(18), state({ features: [trees, edge], layers: { trees: "balata", course_boundary: "balata" } }));
  const has = (n: number, id: string) => view.holes[n - 1].features.some((f) => f.id === id);
  assert.deepEqual([has(1, "t"), has(2, "t"), has(3, "t"), has(1, "e"), has(18, "e")], [false, true, true, true, true]);
  assert.equal(view.version, 7);
  assert.equal(view.setUp, true);
});

test("scorecard fixes are laid over the imported numbers", () => {
  const view = buildCourseView(course(18), state({ scorecardOverrides: [
    { holeNumber: 18, teeSetKey: "", par: 5, strokeIndex: 8 }, { holeNumber: 18, teeSetKey: "blue", yardage: 543 },
  ] }));
  const last = view.holes[17];
  assert.deepEqual([last.par, last.strokeIndex], [5, 8]);
  assert.deepEqual(last.tees.map((t) => t.yardage), [543, 320]);
  assert.deepEqual([view.holes[0].par, view.holes[0].tees[0].yardage], [4, 400]);
});

test("coverage: Wrapped turns on at 9 mapped holes", () => {
  assert.deepEqual(coverageOf(buildCourseView(course(9), state())), { scorecard: true, mappedHoles: 9, wrapped: true });
  assert.deepEqual(coverageOf(buildCourseView(course(8), state())), { scorecard: true, mappedHoles: 8, wrapped: false });
});

test("coverage: the scorecard mark needs every hole's par and a yardage", () => {
  const partial = course(0);
  partial.holes = partial.holes.slice(0, 17);
  assert.equal(coverageOf(buildCourseView(partial, state())).scorecard, false);
  const noYards = course(0);
  noYards.holes[4].tees = [];
  assert.equal(coverageOf(buildCourseView(noYards, state())).scorecard, false);
  const view = buildCourseView(course(0), state());
  assert.equal(view.showsOsm, false);
  assert.equal(view.holes[0].gpsReady, false);
});
