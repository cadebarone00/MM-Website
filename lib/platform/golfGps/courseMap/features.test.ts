import assert from "node:assert/strict";
import test from "node:test";
import type { GolfCoordinate, GolfCourse, GolfSourceMetadata } from "../domain";
import { offsetByYards } from "../distance";
import {
  effectiveLayers, featuresForHole, MAP_FEATURE_KINDS, MapInputError, mergeCourseFeatures, osmFeaturesOf, parseFeatureInput,
  type CourseMapFeature, type Position, joinPiece, untangleRing } from "./features";

const ORIGIN: GolfCoordinate = { lat: 36.5, lng: -121.9 };
const OSM: GolfSourceMetadata = { provider: "openstreetmap", providerRecordId: "way/1" };
const at = (north: number, east: number) => offsetByYards(ORIGIN, north, east);
const box = (north: number, east: number, size = 10) => [at(north, east), at(north, east + size), at(north + size, east + size), at(north + size, east)];
const pos = (c: GolfCoordinate): Position => [c.lng, c.lat];
const closed = (points: GolfCoordinate[]): Position[] => [...points.map(pos), pos(points[0])];

function fixtureCourse(): GolfCourse {
  const coverage = { level: "mapped" } as unknown as GolfCourse["coverage"];
  const verification = { status: "imported" } as const;
  return {
    id: "c1", externalIds: [], name: "Test Links", address: {}, location: ORIGIN, holeCount: 18, teeSets: [{ id: "blue", name: "Blue" }],
    sources: [], coverage, verification,
    holes: [{
      id: "h1", number: 1, par: 4, coverage, verification,
      tees: [
        { id: "t-osm", name: "Tee", location: { kind: "polygon", polygon: { coordinates: box(0, 0), source: OSM } } },
        { id: "t-card", teeSetId: "blue", name: "Blue", yardage: 400 },
      ],
      green: { polygon: { coordinates: box(400, 0, 30), innerRings: [box(410, 10, 5)], source: OSM } },
      fairways: [{ id: "f1", polygon: { coordinates: box(100, -10, 40), source: OSM } }],
      bunkers: [
        { id: "b1", geometry: { kind: "polygon", polygon: { coordinates: box(380, 40), source: OSM } } },
        { id: "b2", geometry: { kind: "point", point: at(390, -30), source: OSM } },
      ],
      penaltyAreas: [
        { id: "p1", kind: "water", geometry: { kind: "polygon", polygon: { coordinates: box(200, 60, 30), source: OSM } } },
        { id: "p2", kind: "penalty_area", geometry: { kind: "polygon", polygon: { coordinates: box(250, -80, 30), source: OSM } } },
      ],
      centerline: { coordinates: [at(5, 5), at(200, 10), at(415, 15)], source: OSM },
    }],
  };
}

const balataFeature = (kind: CourseMapFeature["kind"], id: string): CourseMapFeature =>
  ({ id, kind, source: "balata", geometry: { type: "Polygon", coordinates: [closed(box(300, 0))] }, holes: [1] });

test("osmFeaturesOf turns a course's mapped shapes into features, skipping what has no outline", () => {
  const features = osmFeaturesOf(fixtureCourse());
  assert.deepEqual(features.map((f) => f.kind).sort(), ["bunker", "fairway", "green", "hole_line", "penalty_area", "tee", "water"]);
  assert.ok(features.every((f) => f.source === "osm"));
  assert.ok(features.every((f) => f.holes.length === 1 && f.holes[0] === 1));
  const green = features.find((f) => f.kind === "green")!;
  assert.equal(green.geometry.type, "Polygon");
  const rings = green.geometry.coordinates as Position[][];
  assert.equal(rings.length, 2);
  for (const ring of rings) assert.deepEqual(ring[0], ring[ring.length - 1]);
  assert.equal(green.osmId, "way/1");
  assert.equal(new Set(features.map((f) => f.id)).size, features.length);
});

test("osmFeaturesOf keeps a tee that OpenStreetMap maps as a single point", () => {
  const course = fixtureCourse();
  course.holes[0].tees[0].location = { kind: "point", coordinate: at(0, 0), source: OSM };
  const tee = osmFeaturesOf(course).find((f) => f.kind === "tee")!;
  assert.equal(tee.geometry.type, "Point");
});

test("effectiveLayers defaults every kind to osm", () => {
  const layers = effectiveLayers({ trees: "balata" });
  assert.equal(layers.trees, "balata");
  assert.equal(layers.green, "osm");
  assert.equal(Object.keys(layers).length, MAP_FEATURE_KINDS.length);
});

test("mergeCourseFeatures never mixes sources inside one kind", () => {
  const osm = osmFeaturesOf(fixtureCourse());
  const onlyOsm = mergeCourseFeatures(osm, [balataFeature("green", "g-ours")], {});
  assert.ok(onlyOsm.every((f) => f.source === "osm"));
  assert.equal(onlyOsm.length, osm.length);

  const merged = mergeCourseFeatures(osm, [balataFeature("bunker", "b-ours")], { bunker: "balata" });
  const bunkers = merged.filter((f) => f.kind === "bunker");
  assert.deepEqual(bunkers.map((f) => f.id), ["b-ours"]);
  assert.ok(merged.filter((f) => f.kind !== "bunker").every((f) => f.source === "osm"));
});

test("featuresForHole includes whole-course shapes", () => {
  const boundary: CourseMapFeature = { ...balataFeature("course_boundary", "edge"), holes: [] };
  const other: CourseMapFeature = { ...balataFeature("trees", "t2"), holes: [2] };
  assert.deepEqual(featuresForHole([boundary, other, balataFeature("trees", "t1")], 1).map((f) => f.id), ["edge", "t1"]);
});

const valid = () => ({ kind: "tee", geometry: { type: "Polygon", coordinates: [closed(box(100, 0))] }, holes: [1], teeSetKeys: ["blue"], imagery: { product: "USGSImageryOnly" } });
const refuses = (raw: unknown, pattern: RegExp) => assert.throws(() => parseFeatureInput(raw, ORIGIN, 18), (e) => e instanceof MapInputError && pattern.test(e.message));

test("parseFeatureInput accepts a good tee box and returns it unchanged", () => {
  assert.deepEqual(parseFeatureInput(valid(), ORIGIN, 18), valid());
});

test("parseFeatureInput refuses bad drawings with a reason", () => {
  refuses({ ...valid(), kind: "lake" }, /kind/i);
  refuses({ ...valid(), kind: "tree", teeSetKeys: undefined }, /point/i);
  refuses({ ...valid(), geometry: { type: "Polygon", coordinates: [[pos(at(0, 0)), pos(at(0, 10)), pos(at(0, 0))]] } }, /3 corners/i);
  refuses({ ...valid(), geometry: { type: "Polygon", coordinates: [box(100, 0).map(pos)] } }, /closed/i);
  // A fast double-click: an "outline" with only two different points is a flat line nobody can grab.
  refuses({ ...valid(), geometry: { type: "Polygon", coordinates: [[pos(at(0, 0)), pos(at(0, 0)), pos(at(0, 0)), pos(at(0, 10)), pos(at(0, 0))]] } }, /flat/i);
  refuses({ ...valid(), geometry: { type: "Polygon", coordinates: [[pos(at(0, 0)), pos(at(0, 5)), pos(at(0, 10)), pos(at(0, 0))]] } }, /flat/i);
  const bowTie = [at(0, 0), at(10, 10), at(10, 0), at(0, 10)];
  refuses({ ...valid(), geometry: { type: "Polygon", coordinates: [closed(bowTie)] } }, /crosses itself/i);
  refuses({ ...valid(), geometry: { type: "Polygon", coordinates: [[[-121.9, 91], [-121.9, 91.1], [-121.8, 91], [-121.9, 91]]] } }, /latitude|longitude/i);
  refuses({ ...valid(), geometry: { type: "Polygon", coordinates: [closed(box(6600, 0))] } }, /too far/i);
  refuses({ ...valid(), holes: [19] }, /hole/i);
  refuses({ ...valid(), kind: "bunker", teeSetKeys: undefined, penaltyColor: "red" }, /penalty/i);
  refuses({ ...valid(), kind: "green" }, /tee set/i);
  refuses({ ...valid(), imagery: undefined }, /imagery/i);
  refuses("nope", /shape/i);
});

test("parseFeatureInput skips the distance check when the course has no location", () => {
  const far = { ...valid(), geometry: { type: "Polygon", coordinates: [closed(box(6600, 0))] } };
  assert.equal(parseFeatureInput(far, null, 18).kind, "tee");
});

test("parseFeatureInput keeps id, expectedRevision and penalty color when they belong", () => {
  const raw = { id: "8c0a3c1e-1111-4222-8333-444455556666", expectedRevision: 2, kind: "penalty_area", penaltyColor: "red",
    geometry: { type: "Polygon", coordinates: [closed(box(100, 0))] }, holes: [1, 2], imagery: { product: "USGSImageryOnly" } };
  assert.deepEqual(parseFeatureInput(raw, ORIGIN, 18), raw);
});

test("untangleRing cuts off the small loop where an outline crosses itself and keeps the big one", () => {
  // A 10 x 10 square whose trace runs past the start: the last leg crosses the first edge.
  const traced: Position[] = [[0, 0], [10, 0], [10, 10], [0, 10], [0, -2], [3, -2], [3, 1], [0, 0]];
  const fixed = untangleRing(traced);
  assert.deepEqual(fixed[0], fixed[fixed.length - 1]);
  assert.doesNotThrow(() => parseFeatureInput({ ...valid(), geometry: { type: "Polygon", coordinates: [fixed] } }, null, 18));
  const xs = fixed.map((p) => p[0]), ys = fixed.map((p) => p[1]);
  assert.ok(Math.max(...xs) === 10 && Math.max(...ys) === 10, "the big square part is kept");
  // A clean outline comes back the same.
  const square: Position[] = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]];
  assert.deepEqual(untangleRing(square), square);
});

test("joinPiece adds a traced piece to the nearest end of the path, turned round when traced the other way", () => {
  const path: Position[] = [[0, 0], [5, 0], [10, 0]];
  assert.deepEqual(joinPiece([], [[1, 1], [2, 2]]), [[1, 1], [2, 2]]);
  assert.deepEqual(joinPiece(path, [[11, 1], [12, 5]]), [[0, 0], [5, 0], [10, 0], [11, 1], [12, 5]]); // carries on from the end
  assert.deepEqual(joinPiece(path, [[12, 5], [11, 1]]), [[0, 0], [5, 0], [10, 0], [11, 1], [12, 5]]); // traced backwards toward the end
  assert.deepEqual(joinPiece(path, [[-3, 4], [-1, 1]]), [[-3, 4], [-1, 1], [0, 0], [5, 0], [10, 0]]); // runs into the start
  assert.deepEqual(joinPiece(path, [[-1, 1], [-3, 4]]), [[-3, 4], [-1, 1], [0, 0], [5, 0], [10, 0]]); // leaves from the start
});
