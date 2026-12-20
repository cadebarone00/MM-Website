import assert from "node:assert/strict";
import test from "node:test";
import { gpsScoringCourse } from "./gpsScoringCourse";
import { gpsScoringReadiness, type CourseView, type HoleView } from "./courseView";
import type { CourseMapFeature, MapFeatureKind, Position } from "./features";

const square = (lng: number, lat: number, size = 0.0002): Position[] =>
  [[lng, lat], [lng + size, lat], [lng + size, lat + size], [lng, lat + size], [lng, lat]];
const west = (n: number) => -121.9 + n * 0.01;
const shape = (n: number, kind: MapFeatureKind): CourseMapFeature => {
  const id = `${kind}:${n}`;
  if (kind === "hole_line") return { id, kind, source: "auto", holes: [n], geometry: { type: "LineString", coordinates: [[west(n), 36.5], [west(n), 36.504]] } };
  if (kind === "cart_path") return { id, kind, source: "balata", holes: [n], geometry: { type: "LineString", coordinates: [[west(n), 36.5], [west(n), 36.501]] } };
  if (kind === "tree") return { id, kind, source: "balata", holes: [n], geometry: { type: "Point", coordinates: [west(n), 36.5] } };
  if (kind === "green") return { id, kind, source: "balata", holes: [n], geometry: { type: "Polygon", coordinates: [square(west(n), 36.504)] } };
  if (kind === "fairway") return { id, kind, source: "balata", holes: [n], geometry: { type: "Polygon", coordinates: [square(west(n), 36.502, 0.001)] } };
  return { id, kind, source: "balata", holes: [n], geometry: { type: "Polygon", coordinates: [square(west(n), 36.5)] } };
};
const KINDS: MapFeatureKind[] = ["tee", "green", "hole_line", "fairway"];
const hole = (number: number, extra: MapFeatureKind[] = []): HoleView =>
  ({ number, par: 4, tees: [], features: [...KINDS, ...extra].map((kind) => shape(number, kind)), checklist: [], gpsReady: true });
const view = (ready = true, holes: HoleView[] = Array.from({ length: 18 }, (_, i) => hole(i + 1))): CourseView => ({
  id: "c1", name: "Pebble", location: null, scorecardSource: "balata", holeCount: holes.length, teeSets: [], holes,
  layers: {} as CourseView["layers"], osmKinds: [], version: 1, setUp: true, showsOsm: false,
  gpsScoringReady: ready, gpsScoring: gpsScoringReadiness({ holes }),
});

test("not ready: switch off, or course no longer fully drawn", () => {
  assert.equal(gpsScoringCourse("maroon:c1", view(false)), null);
  const incomplete = view(true, [hole(1), { ...hole(2), features: [] }]);
  assert.equal(gpsScoringCourse("maroon:c1", incomplete), null);
});

test("ready: one hole per hole with par and features", () => {
  const out = gpsScoringCourse("maroon:c1", view())!;
  assert.equal(out.ref, "maroon:c1");
  assert.equal(out.name, "Pebble");
  assert.equal(out.holes.length, 18);
  assert.equal(out.holes[0].number, 1);
  assert.equal(out.holes[0].par, 4);
  assert.equal(out.holes[0].features.length, 4);
});

test("coordinates are rounded to 6 decimals", () => {
  const v = view();
  v.holes[0].features[0] = { ...v.holes[0].features[0], geometry: { type: "Point", coordinates: [-116.4567891234, 36.5] } };
  const first = gpsScoringCourse("maroon:c1", v)!.holes[0].features[0].geometry;
  assert.deepEqual(first.coordinates, [-116.456789, 36.5]);
});

test("only the lie and drawing kinds are kept", () => {
  const v = view(true, Array.from({ length: 18 }, (_, i) => hole(i + 1, i === 0 ? ["cart_path", "tree", "bunker"] : [])));
  const kinds = gpsScoringCourse("maroon:c1", v)!.holes[0].features.map((f) => f.kind);
  assert.deepEqual(kinds, ["tee", "green", "hole_line", "fairway", "bunker"]);
});

test("version is stable for the same view and changes with a kept coordinate", () => {
  const a = gpsScoringCourse("maroon:c1", view())!.version;
  assert.match(a, /^[0-9a-f]{12}$/);
  assert.equal(gpsScoringCourse("maroon:c1", view())!.version, a);
  const v = view();
  v.holes[3].features[0] = { ...v.holes[3].features[0], geometry: { type: "Point", coordinates: [-116.1, 36.5] } };
  assert.notEqual(gpsScoringCourse("maroon:c1", v)!.version, a);
});
