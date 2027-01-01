import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { CourseMapFeature, MapGeometry } from "@/lib/platform/golfGps/courseMap/features";
import { greenYards } from "./greenYards.ts";

const LAT = 33.8, LNG = -116.4, YARD = 0.9144;
/** Yards east / north of the spot, as [lng, lat]. */
const at = (x: number, y: number): [number, number] => [LNG + (x * YARD) / (111320 * Math.cos((LAT * Math.PI) / 180)), LAT + (y * YARD) / 110574];
const shape = (kind: CourseMapFeature["kind"], geometry: MapGeometry) => ({ id: kind, kind, source: "balata", geometry, holes: [1] }) as CourseMapFeature;
const box = (x: number, y: number, half: number) => shape("green", { type: "Polygon", coordinates: [[at(x - half, y - half), at(x + half, y - half), at(x + half, y + half), at(x - half, y + half), at(x - half, y - half)]] });
const line = shape("hole_line", { type: "LineString", coordinates: [at(0, -50), at(0, 200)] });
const me = { lat: LAT, lng: LNG };
const pin = { lng: at(3, 205)[0], lat: at(3, 205)[1] };

test("back, middle and front run through the end of the hole line, not the pin", () => {
  assert.deepEqual(greenYards([line, box(0, 200, 15)], me, pin), { back: 215, middle: 200, front: 185 });
});
test("another green nearby is ignored, whichever comes first", () => {
  assert.deepEqual(greenYards([box(0, 90, 10), box(0, 200, 15), line], me, pin), { back: 215, middle: 200, front: 185 });
});
test("no hole line: measured to the pin; no green, or standing on it: nothing", () => {
  assert.deepEqual(greenYards([box(0, 200, 15)], me, { lng: at(0, 200)[0], lat: at(0, 200)[1] }), { back: 215, middle: 200, front: 185 });
  assert.equal(greenYards([line], me, pin), null);
  assert.equal(greenYards([line, box(0, 200, 15)], { lng: at(0, 192)[0], lat: at(0, 192)[1] }, pin), null);
});
test("every real hole gives back > middle > front from its tee", () => {
  for (const name of ["Dye", "Palmer", "Dinah"]) {
    const file = new URL(`../../../lib/dev/scenery${name}Shapes.json`, import.meta.url);
    let shapes: { features: { properties: { kind: string; holes?: number[] }; geometry: MapGeometry }[] };
    try { shapes = JSON.parse(readFileSync(file, "utf8")); } catch { continue; } // not on this copy
    for (let hole = 1; hole <= 18; hole++) {
      const features = shapes.features.filter((f) => f.properties.holes?.includes(hole)).map((f) => shape(f.properties.kind as CourseMapFeature["kind"], f.geometry));
      const path = features.find((f) => f.kind === "hole_line")!.geometry;
      assert.ok(path.type === "LineString");
      const [first, last] = [path.coordinates[0], path.coordinates[path.coordinates.length - 1]];
      const y = greenYards(features, { lng: first[0], lat: first[1] }, { lng: last[0], lat: last[1] });
      assert.ok(y && y.back > y.middle && y.middle > y.front && y.back - y.front < 70, `${name} ${hole}: ${JSON.stringify(y)}`);
    }
  }
});
