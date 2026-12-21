import { test } from "node:test";
import assert from "node:assert/strict";
import type { NetworkWalker } from "./crowd";
import { CROWD_LIMITS, crossingSpans, crowdRandom, distanceToLine, partLengths, tidyCrossings, insideShape, joinWalkways, measureLine, nearestOnLine, perHundredYards, stepNetworkWalker, walkerCount, minPoints, pathMiddle, seedOf, shareBudget, spotsInside, startWalkers, stepWalker, tidyPeople, tidyWidth } from "./crowd";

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
  assert.deepEqual(shareBudget([100, 150, 400, 50], 600), [100, 150, 350, 0]);
  assert.deepEqual(shareBudget([10, 20], 600), [10, 20]);
  assert.equal(shareBudget([9999, 9999]).reduce((a, b) => a + b, 0), CROWD_LIMITS.budget);
});

test("numbers are tidied, and the smallest shapes are known", () => {
  assert.deepEqual([tidyPeople(999, 40), tidyPeople(-3, 40), tidyPeople("x", 40), tidyPeople(12.6, 40)], [150, 0, 40, 13]);
  const yard = 0.9144;
  assert.deepEqual([tidyWidth(0), tidyWidth(99), tidyWidth(undefined)], [3 * yard, 5 * yard, 4 * yard]);
  assert.deepEqual([minPoints("crowd_area"), minPoints("walkway")], [3, 2]);
  assert.deepEqual(pathMiddle([[-116.4, 33.8], [-116.2, 33.6]]).map((n) => Number(n.toFixed(4))), [-116.3, 33.7]);
  assert.notEqual(seedOf("piece-a"), seedOf("piece-b"));
});

test("joined walkways: ends that touch are linked the right way round, a T joins in the middle, far ends stay loose", () => {
  const a = [{ x: 0, z: 0 }, { x: 100, z: 0 }], b = [{ x: 100, z: 0.5 }, { x: 100, z: -80 }], c = [{ x: 50, z: 0 }, { x: 50, z: 60 }], far = [{ x: 500, z: 500 }, { x: 560, z: 500 }];
  const links = joinWalkways([a, b, c, far]);
  assert.deepEqual(links[0], [[], [{ line: 1, along: 0, way: 1 }]]);            // a's end runs into b's start
  assert.deepEqual(links[1][0], [{ line: 0, along: 100, way: -1 }]);             // b's start runs into a's end: walk a backwards
  assert.deepEqual(links[2][0], [{ line: 0, along: 50, way: 0 }]);               // c starts in the middle of a
  assert.deepEqual([links[1][1], links[2][1], links[3]], [[], [], [[], []]]);
});

test("a network walker carries on through a join without fading, and at a loose end arrives at another loose end", () => {
  const lines = [[{ x: 0, z: 0 }, { x: 100, z: 0 }], [{ x: 100, z: 0 }, { x: 100, z: -80 }]], lengths = lines.map((l) => measureLine(l).length), links = joinWalkways(lines);
  const w = { line: 0, along: 99.5, side: 0, way: 1 as 1 | -1, speed: 1, phase: 0 };
  assert.equal(stepNetworkWalker(w, lengths, links, 1, () => 0), 1);
  assert.deepEqual([w.line, w.way, Number(w.along.toFixed(2))], [1, 1, 0.5]);
  // On to the loose end of walkway 2: it leaves there and comes in at a loose end (here walkway 1's start), faint.
  w.along = 79.8;
  const shown = stepNetworkWalker(w, lengths, links, 1, () => 0);
  assert.deepEqual([w.line, w.way], [0, 1]);
  assert.ok(w.along < 1 && shown < 0.4);
  for (let i = 0; i < 5000; i++) { stepNetworkWalker(w, lengths, links, 0.05, Math.random); assert.ok(w.along >= 0 && w.along <= lengths[w.line]); }
});

test("how busy a walkway is, nearest spots, and distance to a hole's line", () => {
  assert.deepEqual([walkerCount(500, 30), walkerCount(2000, 30), walkerCount(100, 0)], [30, 120, 0]);
  assert.equal(perHundredYards(50), 9.1);
  assert.deepEqual(nearestOnLine([{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 10 }], { x: 12, z: 5 }), { distance: 2, along: 15 });
  assert.equal(distanceToLine([{ x: 0, z: 0 }, { x: 0, z: -400 }], { x: 30, z: -200 }), 30);
  assert.equal(distanceToLine([], { x: 0, z: 0 }), Infinity);
});

test("crossings: parts of a walkway, tidied and measured, neighbors merged", () => {
  const line = [{ x: 0, z: 0 }, { x: 40, z: 0 }, { x: 70, z: 0 }, { x: 100, z: 0 }, { x: 150, z: 0 }];
  assert.deepEqual(tidyCrossings([2, 1, 1, 9, -1, 1.5, "x"], 5), [1, 2]);
  assert.deepEqual(crossingSpans(line, [1, 2]), [{ from: 40, to: 100, closed: false }]);
  assert.deepEqual(crossingSpans(line, [0, 3]), [{ from: 0, to: 40, closed: false }, { from: 100, to: 150, closed: false }]);
  assert.deepEqual(crossingSpans(line, []), []);
  const lengths = partLengths([[-116.4, 33.8], [-116.4, 33.8009], [-116.4, 33.8018]]);
  assert.ok(lengths.length === 2 && Math.abs(lengths[0] - 100.08) < 0.5);
});

test("a closed crossing: nobody steps onto it, people wait a few meters short, and anyone on it hurries off; open, they cross", () => {
  const lengths = [150], links: [never[], never[]][] = [[[], []]];
  const closed = [[{ from: 60, to: 90, closed: true }]], open = [[{ from: 60, to: 90, closed: false }]];
  const w: NetworkWalker = { line: 0, along: 40, side: 0, way: 1, speed: 1.2, phase: 0.4 };
  for (let i = 0; i < 600; i++) stepNetworkWalker(w, lengths, links, 0.1, () => 0, closed);
  assert.ok(w.along < 60 && w.along >= 53 && w.waiting === true, `waits short of the crossing, at ${w.along}`);
  // Coming the other way, it waits beyond the far edge.
  const back: NetworkWalker = { line: 0, along: 120, side: 0, way: -1, speed: 1.2, phase: 0.4 };
  for (let i = 0; i < 600; i++) stepNetworkWalker(back, lengths, links, 0.1, () => 0, closed);
  assert.ok(back.along > 90 && back.along <= 97 && back.waiting === true);
  // Already on it when it closes: it keeps going, faster, and gets off the far side.
  const on: NetworkWalker = { line: 0, along: 70, side: 0, way: 1, speed: 1, phase: 0 };
  stepNetworkWalker(on, lengths, links, 1, () => 0, closed);
  assert.ok(Math.abs(on.along - 71.7) < 1e-9 && on.waiting === false);
  // Open again: the one that waited walks across.
  for (let i = 0; i < 400; i++) stepNetworkWalker(w, lengths, links, 0.1, () => 0, open);
  assert.ok(w.along > 90 || w.along < 53, "it went across (and on round the walkway)");
});
