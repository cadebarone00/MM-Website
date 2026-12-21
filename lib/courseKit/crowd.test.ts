import { test } from "node:test";
import assert from "node:assert/strict";
import { CROWD_LIMITS, crowdRandom, insideShape, measureLine, minPoints, pathMiddle, seedOf, shareBudget, spotsInside, startWalkers, stepWalker, tidyPeople, tidyWidth } from "./crowd";

const square = [{ x: 0, z: 0 }, { x: 20, z: 0 }, { x: 20, z: 20 }, { x: 0, z: 20 }];

test("standers are always inside their area, and the same every time", () => {
  const a = spotsInside(square, 50, crowdRandom(7)), b = spotsInside(square, 50, crowdRandom(7));
  assert.equal(a.length, 50); assert.deepEqual(a, b);
  assert.ok(a.every((p) => insideShape(square, p)));
  // An L shape: nobody in the cut-out corner.
  const ell = [{ x: 0, z: 0 }, { x: 20, z: 0 }, { x: 20, z: 8 }, { x: 8, z: 8 }, { x: 8, z: 20 }, { x: 0, z: 20 }];
  assert.ok(spotsInside(ell, 80, crowdRandom(3)).every((p) => !(p.x > 8 && p.z > 8)));
  assert.deepEqual(spotsInside([{ x: 0, z: 0 }, { x: 1, z: 1 }], 10, crowdRandom(1)), []);
});

test("a line is measured out: its length, and points and headings along it, around a corner", () => {
  const line = measureLine([{ x: 0, z: 0 }, { x: 30, z: 0 }, { x: 30, z: -40 }]);
  assert.equal(line.length, 70);
  assert.deepEqual(line.at(15), { x: 15, z: 0, dx: 1, dz: 0 });
  const up = line.at(50);
  assert.ok(Math.abs(up.x - 30) < 1e-9 && Math.abs(up.z + 20) < 1e-9 && up.dx === 0 && up.dz === -1);
  assert.deepEqual([line.at(-5).x, line.at(999).z], [0, -40]);
});

test("walkers stay on the walkway, inside its width, and come back in at the other end", () => {
  const walkers = startWalkers(100, 3.6, 40, crowdRandom(5));
  assert.equal(walkers.length, 40);
  assert.ok(walkers.every((w) => Math.abs(w.side) <= 3.6 && w.along >= 0 && w.along <= 100));
  for (let i = 0; i < 4000; i++) for (const w of walkers) { stepWalker(w, 100, 0.05); assert.ok(w.along >= 0 && w.along <= 100); }
  const w = { along: 99.9, side: 0, way: 1 as const, speed: 1, phase: 0 };
  const shown = stepWalker(w, 100, 0.5);
  assert.ok(w.along < 1 && shown < 0.2, "off the far end, back in at the near end, still faint");
  assert.equal(stepWalker({ along: 50, side: 0, way: -1, speed: 1, phase: 0 }, 100, 0.05), 1);
  assert.deepEqual(startWalkers(0, 3, 10, crowdRandom(1)), []);
});

test("the people budget: asked-for counts are cut in order once it runs out", () => {
  assert.deepEqual(shareBudget([100, 150, 400, 50]), [100, 150, 350, 0]);
  assert.deepEqual(shareBudget([10, 20], 600), [10, 20]);
  assert.equal(shareBudget([999, 999]).reduce((a, b) => a + b, 0), CROWD_LIMITS.budget);
});

test("numbers are tidied, and the smallest shapes are known", () => {
  assert.deepEqual([tidyPeople(999, 40), tidyPeople(-3, 40), tidyPeople("x", 40), tidyPeople(12.6, 40)], [150, 0, 40, 13]);
  const yard = 0.9144;
  assert.deepEqual([tidyWidth(0), tidyWidth(99), tidyWidth(undefined)], [3 * yard, 5 * yard, 4 * yard]);
  assert.deepEqual([minPoints("crowd_area"), minPoints("walkway")], [3, 2]);
  assert.deepEqual(pathMiddle([[-116.4, 33.8], [-116.2, 33.6]]).map((n) => Number(n.toFixed(4))), [-116.3, 33.7]);
  assert.notEqual(seedOf("piece-a"), seedOf("piece-b"));
});
