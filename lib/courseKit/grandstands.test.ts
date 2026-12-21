import { test } from "node:test";
import assert from "node:assert/strict";
import { attachOffset, knuckleReach, standFloorUp, standSeat, swingOnKnuckle, GRANDSTAND_PRESETS, grandstandSpec, groundFit, standAisles, standBend, standDims, standOutline, standRadius, standRandom, STAND_CREAM, STAND_MAROON } from "./grandstands";

const near = (a: number, b: number, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

test("a spec fills in what is left out and keeps numbers inside the limits", () => {
  const plain = grandstandSpec();
  assert.equal(plain.type, "bleacher"); assert.equal(plain.skirt, STAND_MAROON); assert.equal(plain.brand, "both"); assert.equal(plain.roof, false);
  assert.equal(grandstandSpec({ type: "suite" }).skirt, STAND_CREAM);
  const wild = grandstandSpec({ widthM: 900, rows: 0, scale: 40, crowd: 7, curveDeg: -20, skirt: "red", seed: NaN });
  assert.deepEqual([wild.widthM, wild.rows, wild.scale, wild.crowd, wild.curveDeg, wild.skirt, wild.seed], [70, 2, 2, 1, 0, STAND_MAROON, 7]);
  assert.equal(grandstandSpec({ widthM: NaN }).widthM, 16);
});

test("a short stand cannot be bent into a knot", () => {
  const s = grandstandSpec({ widthM: 6, curveDeg: 180 });
  near(s.curveDeg, 6 / 6 * 180 / Math.PI);                      // front edge radius never under 6 m
  assert.equal(grandstandSpec({ widthM: 46, curveDeg: 110 }).curveDeg, 110);
});

test("every ready-made stand has a different key and a real size", () => {
  assert.equal(new Set(GRANDSTAND_PRESETS.map(p => p.key)).size, GRANDSTAND_PRESETS.length);
  for (const p of GRANDSTAND_PRESETS) {
    const d = standDims(p.spec);
    assert.deepEqual(grandstandSpec(p.spec), p.spec, p.key);
    assert.ok(d.depth > 2 && d.topY > d.wallH && d.width === p.spec.widthM, p.key);
    assert.ok(standRadius(p.spec) >= d.width / 2 - 1e-9 || p.spec.curveDeg > 0, p.key);
  }
});

test("more rows make a bleacher deeper and taller; a suite ignores rows", () => {
  const low = standDims(grandstandSpec({ rows: 4 })), high = standDims(grandstandSpec({ rows: 14 }));
  assert.ok(high.depth > low.depth && high.topY > low.topY && high.wallH > low.wallH);
  assert.deepEqual(standDims(grandstandSpec({ type: "suite", rows: 4 })), standDims(grandstandSpec({ type: "suite", rows: 18 })));
  assert.equal(standDims(grandstandSpec({ stairs: false })).stairRun, 0);
});

test("a straight stand is left alone by the bend", () => {
  const bend = standBend(grandstandSpec({ widthM: 20 }));
  assert.equal(bend.curved, false); assert.deepEqual(bend.at(3, -2), { x: 3, z: -2, angle: 0 });
});

test("a bent stand keeps its front middle and its front length, and wraps forward", () => {
  const spec = grandstandSpec({ widthM: 40, rows: 10, curveDeg: 90 }), d = standDims(spec), bend = standBend(spec);
  const mid = bend.at(0, d.frontZ); near(mid.x, 0); near(mid.z, d.frontZ);
  // Walk the front edge in small steps: it is still 40 m long.
  let length = 0, last = bend.at(-20, d.frontZ);
  for (let i = 1; i <= 400; i++) { const p = bend.at(-20 + i * .1, d.frontZ); length += Math.hypot(p.x - last.x, p.z - last.z); last = p; }
  near(length, 40, .01);
  const end = bend.at(20, d.frontZ); assert.ok(end.z > d.frontZ + 5, "the ends come forward, around the green");
  near(bend.at(20, d.frontZ).angle, Math.PI / 4);
  // The back row is further from the middle of the bend than the front row, so rows fan out and never cross.
  const backEnd = bend.at(20, d.backZ); assert.ok(Math.hypot(backEnd.x - end.x, backEnd.z - end.z) > d.depth - 1e-6);
});

test("the outline goes all the way round and takes in the stairs", () => {
  const withStairs = grandstandSpec({ widthM: 16, rows: 8 }), d = standDims(withStairs), outline = standOutline(withStairs);
  const xs = outline.map(p => p.x), zs = outline.map(p => p.z);
  near(Math.min(...xs), -8); near(Math.max(...xs), 8 + d.stairRun); near(Math.min(...zs), d.backZ); near(Math.max(...zs), d.frontZ);
  near(standRadius(grandstandSpec({ ...withStairs, scale: 2 })), standRadius(withStairs) * 2);
});

test("on flat ground the floor sits just above it; on a slope it clears the high side and the skirt reaches the low side", () => {
  assert.deepEqual(groundFit([]), { floor: .1, bottom: -.5 });
  assert.deepEqual(groundFit([0, 0, 0]), { floor: .1, bottom: -.5 });
  const slope = groundFit([-1.8, -.4, .9, 2.2, NaN]);
  near(slope.floor, 2.3); near(slope.bottom, -2.3);
});

test("lifting or sinking a stand moves its floor, and the skirt still reaches under the lowest ground", () => {
  const sunk = groundFit([0, 2, -1], -1), raised = groundFit([0, 2, -1], 3);
  near(sunk.floor, 1.1); near(sunk.bottom, -1.5); near(raised.floor, 5.1); near(raised.bottom, -1.5);
  near(groundFit([0], NaN).floor, .1);
});

test("stair aisles: none on a short stand, then spread evenly", () => {
  assert.deepEqual(standAisles(8), []);
  assert.deepEqual(standAisles(16), [0]);
  const three = standAisles(44); assert.equal(three.length, 3); near(three[0], -three[2]); near(three[1], 0);
});

test("the crowd is the same every time for the same seed", () => {
  const a = standRandom(7), b = standRandom(7), c = standRandom(8);
  const first = [a(), a(), a()]; assert.deepEqual(first, [b(), b(), b()]); assert.notDeepEqual(first, [c(), c(), c()]);
  assert.ok(first.every(v => v >= 0 && v < 1));
});

test("marquee: a tall skirted base, a tent roof above the eave, peaks only on a marquee", () => {
  const long = grandstandSpec({ type: "marquee", widthM: 40 }), d = standDims(long);
  assert.deepEqual([long.rows, long.roof, long.peaks, d.wallH], [3, true, false, 2.8]);
  assert.ok(d.ridge >= 1.4 && d.ridge <= 2.6 && d.topY > d.roofY + d.ridge && d.deckY === d.seatsTop);
  const peaked = grandstandSpec({ type: "marquee", peaks: true });
  assert.ok(peaked.peaks && standDims(peaked).ridge > d.ridge);
  assert.equal(grandstandSpec({ type: "bleacher", peaks: true }).peaks, false);
  assert.equal(standDims(grandstandSpec({ type: "pavilion" })).ridge, 0);
  assert.ok(GRANDSTAND_PRESETS.filter((p) => p.spec.type === "marquee").length === 3);
});

test("two-deck: two levels on a base, no seat rows, a knuckle only when asked for and only on a two-deck", () => {
  const plain = grandstandSpec({ type: "twoDeck" }), d = standDims(plain);
  assert.deepEqual([d.rows, d.knuckleW, plain.stairs, plain.knuckle], [0, 0, false, false]);
  near(d.roofY, d.wallH + 2 * d.level);
  const joined = grandstandSpec({ type: "twoDeck", knuckle: true });
  assert.ok(standDims(joined).knuckleW > 0 && Math.min(...standOutline(joined).map((p) => p.x)) < Math.min(...standOutline(plain).map((p) => p.x)));
  assert.equal(grandstandSpec({ type: "bleacher", knuckle: true }).knuckle, false);
});

test("joining two-deck buildings: the new one's knuckle lands on the first one's right end, and swinging pivots on the knuckle", () => {
  const first = grandstandSpec({ type: "twoDeck", widthM: 20 }), next = grandstandSpec({ type: "twoDeck", widthM: 30, knuckle: true });
  const off = attachOffset(first, next, 0), reach = knuckleReach(next);
  // Turn 0: the building runs east. The new one's knuckle middle = its own middle minus its reach = the first one's right end plus half a knuckle.
  near(off.east - reach, 10 + standDims(next).knuckleW / 2); near(off.north, 0);
  // Swinging a quarter turn keeps the knuckle where it was: the middle moves from due east of it to due north of it.
  const swing = swingOnKnuckle(next, 0, 90);
  near(swing.east, -reach); near(swing.north, reach); assert.equal(swing.rotationDeg, 90);
  const back = swingOnKnuckle(next, 90, -90);
  near(swing.east + back.east, 0); near(swing.north + back.north, 0);
});

test("a stand's floor is the highest ground under it, plus its lift", () => {
  const spec = grandstandSpec({ type: "bleacher" });
  near(standFloorUp(spec, { x: 0, z: 0 }, 0, () => 5), 0.1);
  near(standFloorUp(spec, { x: 0, z: 0 }, 0, () => 5, 2), 2.1);
  // Ground that climbs 1 m every 10 m to the east: the floor is level with the stand's high end.
  const d = standDims(spec), up = standFloorUp(spec, { x: 0, z: 0 }, 0, (x) => x / 10);
  assert.ok(up > d.width / 20 && up < d.width / 20 + 1, String(up));
});

test("a seat in a stand is above its wall, inside its footprint, and higher in a two-deck building", () => {
  for (const type of ["bleacher", "pavilion", "suite", "marquee", "twoDeck"] as const) {
    const spec = grandstandSpec({ type }), d = standDims(spec), seat = standSeat(spec);
    assert.ok(seat.up > d.wallH + 1 && seat.forward < d.frontZ && seat.forward > d.backZ, type);
  }
  assert.ok(standSeat(grandstandSpec({ type: "twoDeck" })).up > 7);
  near(standSeat(grandstandSpec({ type: "bleacher", scale: 2 })).up, standSeat(grandstandSpec({ type: "bleacher" })).up * 2);
});
