import { test } from "node:test";
import assert from "node:assert/strict";
import { canSee, hitSpot, TOWER_M, pickSpot, shotKind, standable, tvSpots, type CourseObstacles, type TvShot } from "./tvCameras.ts";

const flat = () => 0, square = (x: number, z: number, r: number) => [{ x: x - r, z: z - r }, { x: x + r, z: z - r }, { x: x + r, z: z + r }, { x: x - r, z: z + r }];
const open: CourseObstacles = { rounds: [], buildings: [], wet: [], greens: [] };
const path = (length: number, apex: number) => Array.from({ length: 21 }, (_, i) => ({ x: 0, y: 4 * apex * (i / 20) * (1 - i / 20), z: -length * (i / 20) }));
const shot = (length: number, kind: TvShot["kind"], apex = 25): TvShot => ({ start: { x: 0, z: 0 }, end: { x: 0, z: -length }, pin: { x: 0, z: -length }, path: path(length, apex), kind });

test("every spot is a person standing on the ground, or a seat, and there are only a few", () => {
  const seat = { x: 30, y: 6, z: -170 };
  assert.deepEqual(tvSpots(shot(220, "long"), [seat], open, flat).map((s) => s.key), ["landing"]);
  assert.deepEqual(tvSpots(shot(150, "green"), [seat], open, flat).map((s) => s.key), ["grandstand", "green"]);
  assert.deepEqual(tvSpots(shot(150, "green"), [{ x: 0, y: 6, z: -400 }], open, flat).map((s) => s.key), ["green"], "a far grandstand isn't used");
  for (const kind of ["long", "green"] as const) for (const s of tvSpots(shot(150, kind), [seat], open, flat)) assert.equal(s.eye.y, s.key === "grandstand" ? 6 : TOWER_M);
});
test("nobody stands in water, sand, a tree, a building or (for a full shot) on a green", () => {
  const o: CourseObstacles = { rounds: [{ x: 50, z: 0, radius: 3, from: 2, to: 10 }], buildings: [{ outline: square(100, 0, 5), top: 6 }], wet: [square(0, -160, 60)], greens: [square(0, 200, 10)] };
  assert.equal(standable({ x: 0, z: -160 }, o, true), false);
  assert.equal(standable({ x: 50, z: 2 }, o, true), false);
  assert.equal(standable({ x: 100, z: 0 }, o, true), false);
  assert.equal(standable({ x: 0, z: 200 }, o, true), false);
  assert.equal(standable({ x: 0, z: 200 }, o, false), true);
  for (const s of tvSpots(shot(160, "green"), [], o, flat)) assert.ok(standable(s.eye, o, true), s.key);
});
test("trees, buildings and hills block the view; a ball over the top is seen", () => {
  const eye = { x: 0, y: 1.7, z: 0 }, ball = { x: 0, y: 0.3, z: -100 };
  const tree: CourseObstacles = { ...open, rounds: [{ x: 0, z: -50, radius: 4, from: 0, to: 12 }] };
  assert.equal(canSee(eye, ball, open, flat), true);
  assert.equal(canSee(eye, ball, tree, flat), false);
  assert.equal(canSee(eye, { ...ball, y: 40 }, tree, flat), true);
  assert.equal(canSee(eye, ball, { ...open, buildings: [{ outline: square(0, -50, 5), top: 5 }] }, flat), false);
  assert.equal(canSee(eye, ball, open, (_x, z) => (z < -40 && z > -60 ? 8 : 0)), false);
});
test("views take turns, tee shots and shots to the green each on their own", () => {
  const seat = { x: 30, y: 6, z: -170 }, used = new Map<string, number>(), tee = tvSpots(shot(220, "long"), [], open, flat), green = tvSpots(shot(150, "green"), [seat], open, flat);
  assert.deepEqual(Array.from({ length: 6 }, (_, i) => pickSpot(i % 2 ? green : tee, i % 2 ? "green" : "long", used)!.key), ["landing", "grandstand", "landing", "green", "landing", "grandstand"]);
  assert.equal(pickSpot([], "long", used), null);
});
test("a par 3 tee shot is a shot to the green; a layup is not; chips and putts go together", () => {
  assert.deepEqual([shotKind(150, false, 8), shotKind(230, false, 120), shotKind(180, false, 90), shotKind(20, false, 1), shotKind(5, true, 0)], ["green", "long", "long", "putt", "putt"]);
});
test("a full shot starts from behind the player; short ones and blocked ones don't", () => {
  const hit = hitSpot(shot(220, "long"), open, flat)!;
  assert.ok(hit.key === "player" && hit.near && hit.eye.z >= 6 && Math.abs(hit.eye.x) < 2 && hit.eye.y === TOWER_M, "a few steps behind the ball, beside its line");
  assert.equal(hitSpot(shot(50, "green"), open, flat), null);
  assert.equal(hitSpot(shot(220, "long"), { ...open, wet: [square(0, 12, 14)] }, flat), null);
  // Trees round the landing don't matter to this view: the picture has cut away by then.
  assert.ok(hitSpot(shot(220, "long"), { ...open, rounds: [{ x: 0, z: -200, radius: 8, from: 0, to: 40 }] }, flat));
});
