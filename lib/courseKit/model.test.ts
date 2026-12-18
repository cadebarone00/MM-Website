import { test } from "node:test";
import assert from "node:assert/strict";
import fixture from "../dev/peteDyeCourseView.json";
import type { CourseView } from "../platform/golfGps/courseMap/courseView";
import { buildKitModel, inPolygon, uniqueFeatures, type KitFeature } from "./model";

const view = fixture as unknown as CourseView;
test("mapped points stay exact; all generated centers stay in their mapped vegetation polygons", () => {
  const m = buildKitModel(view);
  for (const f of m.features.filter(f => f.kind === "tree")) {
    assert.equal(f.geometry.type, "Point"); if (f.geometry.type !== "Point") continue;
    const p = m.plants.filter(p => p.featureId === f.id); assert.equal(p.length, 1);
    assert.equal(p[0].x, m.project(f.geometry.coordinates).x); assert.equal(p[0].z, m.project(f.geometry.coordinates).z);
  }
  assert.ok(m.plants.length > 5);
  for (const p of m.plants.filter(p => !p.mappedPoint)) assert.ok(m.polygons.some(s => s.feature.id === p.featureId && inPolygon(p, s.rings)));
});
test("neighbor union deduplicates course features and placement is stable under hole ordering", () => {
  const features = uniqueFeatures(view); assert.equal(features.filter(f => f.kind === "course_boundary").length, 1);
  assert.deepEqual(buildKitModel(view).plants, buildKitModel({ ...view, holes: [...view.holes].reverse() }).plants);
});
test("holes and disjoint MultiPolygon parts are respected; treeType is honored", () => {
  const square = (a: number, b: number, size: number): [number, number][] => [[a,b],[a+size,b],[a+size,b+size],[a,b+size],[a,b]];
  const f: KitFeature = { id: "area", kind: "trees", source: "balata", holes: [1], treeType: "fan_palm", geometry: { type: "MultiPolygon", coordinates: [[square(0,0,.002),square(.0006,.0006,.0008)], [square(.004,0,.001)]] } };
  const testView: CourseView = { ...view, location: { lat: 0, lng: 0 }, holes: [{ ...view.holes[0], features: [f] }] };
  const m = buildKitModel(testView);
  assert.ok(m.plants.length > 20); assert.ok(m.plants.every(p => p.type === "fan_palm"));
  assert.ok(m.plants.some(p => p.x > 440));
  for (const p of m.plants) assert.ok(m.polygons.some(s => inPolygon(p,s.rings)));
  const hole = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates[0][1].map(m.project) : [];
  assert.ok(m.plants.every(p => !inPolygon(p,[hole])));
});
test("editing an outline updates placement; playable surfaces exclude area trees", () => {
  const altered = structuredClone(view);
  const areas = altered.holes.flatMap(h => h.features).filter(f => f.kind === "trees");
  for (const f of areas) if (f.geometry.type === "Polygon") f.geometry.coordinates = f.geometry.coordinates.map(r => r.map(([x,z]) => [x+.0004,z]));
  assert.notDeepEqual(buildKitModel(view).plants, buildKitModel(altered).plants);
  const m = buildKitModel(view);
  for (const p of m.plants.filter(p => !p.mappedPoint)) assert.ok(!m.polygons.filter(s => ["water","fairway","tee","green","bunker"].includes(s.feature.kind)).some(s => inPolygon(p,s.rings)));
  assert.equal(m.scaleAlongLine, 1);
});
