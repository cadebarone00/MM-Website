import { test } from "node:test";
import assert from "node:assert/strict";
import { dispersionViews, edgePointer, greenViews, sampleApproachShots, initials, mainGroup, onScreen, riseView, sideViews, sampleTeeShots, scoreBand, SCORE_BANDS, settleView, teeView } from "./teeBallGraph";

const flatGround = () => 0;
const METERS = (Math.PI * 6371008.8) / 180;

test("score colors: eagle or better, birdie, par, bogey, double or worse", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 9].map((s) => scoreBand(s, 4)), ["eagle", "eagle", "birdie", "par", "bogey", "double", "double"]);
  assert.deepEqual(SCORE_BANDS.map((b) => b.band), ["eagle", "birdie", "par", "bogey", "double"]);
  assert.equal(SCORE_BANDS.find((b) => b.band === "par")!.color, "#ffffff");
});

test("initials: first name and last name", () => {
  assert.equal(initials("Collin Ross"), "CR");
  assert.equal(initials("  mary  jo  van der berg "), "MB");
  assert.equal(initials("Cher"), "C");
  assert.equal(initials("   "), "?");
});

test("strays: a topped shot and a wild slice are left out, a normal spread is not", () => {
  const group = Array.from({ length: 10 }, (_, i) => ({ x: (i % 5) * 8 - 16, z: -230 - Math.floor(i / 5) * 25 }));
  const marks = mainGroup([...group, { x: -5, z: -70 }, { x: 95, z: -215 }]);
  assert.deepEqual(marks, [...group.map(() => true), false, false]);
  assert.ok(mainGroup(group).every(Boolean));
  assert.deepEqual(mainGroup([{ x: 0, z: 0 }, { x: 500, z: 0 }]), [true, true]); // too few to call anyone a stray
});

test("the settled view sees every main ball and the green, with the green above the balls", () => {
  const tee = { x: 0, z: 0 }, green = { x: 20, z: -400 };
  const balls = [{ x: -15, z: -225 }, { x: 5, z: -250 }, { x: 22, z: -240 }, { x: 0, z: -262 }];
  for (const aspect of [16 / 9, 1.2, 0.6]) {
    const view = settleView(balls, tee, green, flatGround, 42, aspect);
    const at = (p: { x: number; z: number }) => onScreen(view.eye, view.target, { x: p.x, y: 0, z: p.z }, 42, aspect);
    for (const b of balls) { const s = at(b); assert.ok(s.front && Math.abs(s.x) <= 0.9 && Math.abs(s.y) <= 0.9, `ball in view at aspect ${aspect}`); }
    const g = at(green);
    assert.ok(g.front && g.y <= 0.9 && g.y > Math.max(...balls.map((b) => at(b).y)), "green in view, above every ball");
  }
});

test("a par 3's settled view (balls on the green) still looks the way the hole plays", () => {
  const tee = { x: 0, z: 0 }, green = { x: 0, z: -150 };
  const view = settleView([{ x: 3, z: -148 }, { x: -6, z: -155 }], tee, green, flatGround, 42, 1.6);
  assert.ok(view.eye.z > green.z, "camera is on the tee side of the green");
  assert.ok(onScreen(view.eye, view.target, { x: 0, y: 0, z: -150 }, 42, 1.6).front);
});

test("the tee view is the player's view: just behind the tee at head height, looking down the hole", () => {
  const view = teeView({ x: 0, z: 0 }, { x: 0, z: -300 }, flatGround);
  assert.ok(view.eye.z > 3 && view.eye.z < 12 && view.eye.y > 1.5 && view.eye.y < 3.5 && view.target.z < -50);
  // The spot the balls leave from is in the picture, in the lower part of the screen, on flat ground and on a slope
  // that rises behind the tee (which lifts the camera).
  for (const ground of [flatGround, (_x: number, z: number) => (z > 0 ? z * 0.5 : 0)]) {
    const v = teeView({ x: 0, z: 0 }, { x: 0, z: -300 }, ground), spot = onScreen(v.eye, v.target, { x: 0, y: 0, z: 0 }, 42, 1.6);
    assert.ok(spot.front && spot.y < -0.4 && spot.y > -0.8, `tee spot at ${spot.y}`);
  }
});

test("pointers: nothing for a ball on screen, an edge spot and a direction for one that is not", () => {
  assert.equal(edgePointer({ x: 0.3, y: -0.4, front: true }), null);
  const right = edgePointer({ x: 2, y: 0, front: true })!;
  assert.ok(Math.abs(right.x - 0.9) < 1e-9 && right.y === 0 && Math.abs(right.angle - 90) < 1e-9);
  const behind = edgePointer({ x: 0, y: 0, front: false })!;
  assert.ok(Math.abs(behind.y + 0.9) < 1e-9 && Math.abs(Math.abs(behind.angle) - 180) < 1e-9, "a ball left behind points down from the bottom edge");
});

test("sample players: twelve, the same every time, drives down the hole and two strays", () => {
  // A straight 400 m hole running north.
  const line: [number, number][] = [[-116.4, 33.8], [-116.4, 33.8 + 400 / METERS]];
  const shots = sampleTeeShots(line, 4, 18);
  assert.equal(shots.length, 12);
  assert.deepEqual(shots, sampleTeeShots(line, 4, 18));
  const north = shots.map((s) => (s.end[1] - 33.8) * METERS);
  assert.ok(north.filter((m) => m > 180 && m < 310).length >= 10, "most drives land 180 to 310 m out");
  assert.ok(north.some((m) => m < 120), "one topped shot");
  assert.ok(new Set(shots.map((s) => scoreBand(s.score, 4))).size === 5, "every score color shows up");
  assert.equal(new Set(shots.map((s) => s.id)).size, 12);
});

test("sample players on a par 3 land around the green, and nobody makes a hole-in-one", () => {
  const line: [number, number][] = [[-116.4, 33.8], [-116.4, 33.8 + 150 / METERS]];
  const shots = sampleTeeShots(line, 3, 5);
  const north = shots.map((s) => (s.end[1] - 33.8) * METERS);
  assert.ok(north.filter((m) => Math.abs(m - 150) < 20).length >= 10);
  assert.ok(shots.every((s) => s.score >= 2));
  assert.deepEqual(sampleTeeShots([[-116.4, 33.8]], 3, 5), []);
});

test("the rise view is above and behind the player's view, and a 30 m high shot's top is in it", () => {
  const tee = { x: 0, z: 0 }, green = { x: 0, z: -400 };
  const start = teeView(tee, green, flatGround), rise = riseView(start, tee, green, 30, flatGround);
  assert.ok(rise.eye.y > start.eye.y + 15 && rise.eye.z > start.eye.z);
  const top = onScreen(rise.eye, rise.target, { x: 0, y: 30, z: -150 }, 42, 1.6);
  assert.ok(top.front && Math.abs(top.y) < 0.9, `apex at ${top.y}`);
  assert.ok(riseView(start, tee, green, 60, flatGround).eye.y > rise.eye.y, "higher shots lift it more");
});

test("green view: behind the green looking back up the hole, with the balls and the tee in front of it", () => {
  const tee = { x: 0, z: 0 }, green = { x: 0, z: -400 }, balls = [{ x: -10, z: -240 }, { x: 12, z: -255 }];
  const v = greenViews(balls, tee, green, 30, flatGround);
  assert.ok(v.start.eye.z < green.z && v.end.eye.z < v.start.eye.z && v.end.eye.y > v.start.eye.y, "past the green, drifting back and up");
  for (const p of [...balls, tee]) assert.ok(onScreen(v.end.eye, v.end.target, { x: p.x, y: 0, z: p.z }, 42, 1.6).front);
  assert.ok(v.start.target.y > v.end.target.y, "it starts looking higher, at the flights");
});

test("side view: on the player's right, with the tee, the top of the shots and the balls all in the picture", () => {
  const tee = { x: 0, z: 0 }, green = { x: 0, z: -400 }, balls = [{ x: -10, z: -240 }, { x: 12, z: -255 }];
  for (const aspect of [1.7, 1.0]) {
    const v = sideViews(balls, tee, green, 32, flatGround, 42, aspect);
    assert.ok(v.start.eye.x > 50, "playing north, the player's right is east");
    assert.deepEqual(v.start.eye, v.end.eye);
    const mid = { eye: v.start.eye, target: { x: (v.start.target.x + v.end.target.x) / 2, y: v.start.target.y, z: (v.start.target.z + v.end.target.z) / 2 } };
    for (const p of [{ x: 0, y: 0, z: 0 }, { x: 0, y: 32, z: -124 }, ...balls.map((b) => ({ x: b.x, y: 0, z: b.z }))]) {
      const s = onScreen(mid.eye, mid.target, p, 42, aspect);
      assert.ok(s.front && Math.abs(s.x) < 0.95 && Math.abs(s.y) < 0.95, `in view at aspect ${aspect}`);
    }
  }
});

test("approach shots: twelve, the same every time, most within a green's reach of its middle, same players as the tee shots", () => {
  const line: [number, number][] = [[-116.4, 33.8], [-116.4, 33.8 + 400 / METERS]];
  const shots = sampleApproachShots(line, 4, 18), tee = sampleTeeShots(line, 4, 18);
  assert.equal(shots.length, 12); assert.deepEqual(shots, sampleApproachShots(line, 4, 18));
  assert.deepEqual(shots.map((s) => [s.name, s.score]), tee.map((s) => [s.name, s.score]));
  const east = METERS * Math.cos((33.8 * Math.PI) / 180), away = shots.map((s) => Math.hypot((s.end[0] + 116.4) * east, (s.end[1] - 33.8) * METERS - 400));
  assert.ok(away.filter((m) => m < 16).length >= 8 && away.some((m) => m > 25), "mostly on the green, with a couple of misses");
  assert.deepEqual(sampleApproachShots([[-116.4, 33.8]], 4, 18), []);
});

test("dispersion view: beyond the green looking back and down, every ball and the green's middle in the picture, easing in", () => {
  const tee = { x: 0, z: 0 }, green = { x: 0, z: -400 }, balls = [{ x: -8, z: -396 }, { x: 6, z: -404 }, { x: 2, z: -383 }, { x: 14, z: -410 }];
  for (const aspect of [1.8, 1.0]) {
    const v = dispersionViews(balls, tee, green, flatGround, 42, aspect);
    assert.ok(v.end.eye.z < green.z && v.end.eye.y > 15, "past the green and well above it");
    assert.ok(v.start.eye.y > v.end.eye.y, "it starts higher and eases in");
    for (const p of [green, ...balls]) { const s = onScreen(v.end.eye, v.end.target, { x: p.x, y: 0, z: p.z }, 42, aspect); assert.ok(s.front && Math.abs(s.x) < 0.9 && Math.abs(s.y) < 0.9); }
  }
  // Around a green a ball 30 m off is a stray; down a fairway it would not be.
  const tight = [...Array.from({ length: 8 }, (_, i) => ({ x: (i % 4) * 4 - 6, z: -400 + Math.floor(i / 4) * 6 })), { x: 34, z: -400 }];
  assert.equal(mainGroup(tight, 22)[8], false); assert.equal(mainGroup(tight)[8], true);
});
