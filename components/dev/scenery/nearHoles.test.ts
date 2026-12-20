import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { nearHoles } from "./nearHoles";
import type { TracedShapes } from "./scene";

const line = (hole: number, coordinates: number[][]) => ({ properties: { kind: "hole_line", holes: [hole] }, geometry: { type: "LineString", coordinates } });
const bunker = (x: number, y: number) => ({ properties: { kind: "bunker", holes: [1] }, geometry: { type: "Polygon", coordinates: [[[x, y], [x + 5, y], [x + 5, y + 5], [x, y]]] } });

test("bunkers go to the hole they sit beside, not their label", () => {
  const mine = bunker(210, 100), between = bunker(225, 100), practice = bunker(600, 100);
  const shapes: TracedShapes = { features: [line(1, [[0, 0], [0, 300]]), line(4, [[200, 0], [200, 300]]), line(5, [[255, 0], [255, 300]]), mine, between, practice] };
  const found = nearHoles(shapes, (p) => p);
  assert.deepEqual(found.get(mine), [4]);
  assert.deepEqual(found.get(between)!.sort(), [4, 5]);
  assert.deepEqual(found.get(practice), []);
});

test("Pete Dye: hole 18 gets its bunker and hole 1 loses the strays", () => {
  const shapes = JSON.parse(readFileSync("lib/dev/sceneryDyeShapes.json", "utf8")) as TracedShapes;
  const k = Math.cos((33.8 * Math.PI) / 180) * 111320;
  const count = new Map<number, number>();
  for (const holes of nearHoles(shapes, ([lng, lat]) => [lng * k, lat * 111320]).values()) for (const n of holes) count.set(n, (count.get(n) ?? 0) + 1);
  console.log(Array.from({ length: 18 }, (_, i) => `${i + 1}:${count.get(i + 1) ?? 0}`).join(" "));
  assert.ok((count.get(18) ?? 0) >= 1);
  assert.ok((count.get(1) ?? 0) <= 6);
});
