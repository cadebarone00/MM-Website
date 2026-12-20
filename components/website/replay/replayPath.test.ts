import assert from "node:assert/strict";
import test from "node:test";
import { flightPath } from "@/lib/platform/golfGps/shots/flight";
import { behindTheBall, BALL_LIFT, easeView, greenView, overheadView, shotSeconds, sideView, worldPath } from "./replayPath";

const flat = () => 0;
const near = (a: number, b: number, what = "", eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${what} ${a} vs ${b}`);
// three.js: x east, z south, so due north is -z.
const START = { x: 10, z: 0 }, NORTH_END = { x: 10, z: -200 };

test("a negative side (starts left) moves a ball flying due north to the WEST (-x)", () => {
  const points = worldPath(START, NORTH_END, flightPath({ lengthMeters: 200, apexFeet: 90, curve: -1, roll: false }), flat, false);
  const middle = points[Math.floor(points.length / 2)];
  assert.ok(middle.x < START.x - 1, `middle x ${middle.x}`);
  const right = worldPath(START, NORTH_END, flightPath({ lengthMeters: 200, apexFeet: 90, curve: 1, roll: false }), flat, false);
  assert.ok(right[Math.floor(right.length / 2)].x > START.x + 1);
  // Flying due east, left is north (-z).
  const east = worldPath({ x: 0, z: 0 }, { x: 150, z: 0 }, flightPath({ lengthMeters: 150, apexFeet: 60, curve: -1, roll: false }), flat, false);
  assert.ok(east[Math.floor(east.length / 2)].z < -1);
});

test("the path starts exactly on the start and finishes exactly on the end, just above the ground", () => {
  const ground = (x: number, z: number) => 0.01 * x - 0.02 * z;
  const end = { x: 60, z: -170 };
  const points = worldPath(START, end, flightPath({ lengthMeters: 180, apexFeet: 120, curve: 0.6, roll: false }), ground, false);
  near(points[0].x, START.x); near(points[0].z, START.z); near(points[0].y, ground(START.x, START.z) + BALL_LIFT);
  const last = points[points.length - 1];
  near(last.x, end.x); near(last.z, end.z); near(last.y, ground(end.x, end.z) + BALL_LIFT);
  // Halfway along, the ball is up high (90-ish feet = 27+ m above the line between the two ends).
  assert.ok(points[24].y > 25);
});

test("a flight scaled to a slightly different length still finishes on the end (along / lengthMeters)", () => {
  const points = worldPath(START, NORTH_END, flightPath({ lengthMeters: 203, apexFeet: 80, curve: null, roll: false }), flat, false);
  near(points[points.length - 1].z, NORTH_END.z);
  near(points[24].z, -100, "middle", 1e-6);
});

test("the ball is never below the ground under it", () => {
  const hill = (x: number, z: number) => (z < -80 && z > -120 ? 40 : 0) + x * 0;
  const points = worldPath(START, NORTH_END, flightPath({ lengthMeters: 200, apexFeet: 5, curve: null, roll: false }), hill, false);
  for (const p of points) assert.ok(p.y >= hill(p.x, p.z) + BALL_LIFT - 1e-9, `${p.z} ${p.y}`);
  assert.ok(points.some((p) => p.y === 40 + BALL_LIFT));
});

test("a roll follows the ground at every point", () => {
  const bumpy = (x: number, z: number) => Math.sin(z / 3) * 0.4 + x * 0.01;
  const end = { x: 10, z: -12 };
  const points = worldPath(START, end, flightPath({ lengthMeters: 12, apexFeet: null, curve: null, roll: true }), bumpy, true);
  for (const p of points) near(p.y, bumpy(p.x, p.z) + BALL_LIFT);
  for (const p of points) near(p.x, 10);
});

test("a zero-length shot stays on its spot", () => {
  const points = worldPath(START, START, flightPath({ lengthMeters: 0, apexFeet: null, curve: null, roll: false }), flat, false);
  for (const p of points) { near(p.x, START.x); near(p.z, START.z); }
});

test("durations: 1.2 s + length / 60 for a flight, 1.5 s to 3 s for a putt by length", () => {
  near(shotSeconds(240, false), 1.2 + 4);
  near(shotSeconds(0, false), 1.2);
  near(shotSeconds(0, true), 1.5);
  near(shotSeconds(15, true), 3);
  assert.ok(shotSeconds(8, true) > 1.5 && shotSeconds(8, true) < 3);
  near(shotSeconds(30, true), 3);
  assert.ok(shotSeconds(4, true) < shotSeconds(10, true));
});

test("Behind the Ball: 9 m behind the start on the line, 3.5 m up, looking at the end", () => {
  const ground = () => 2;
  const view = behindTheBall(START, NORTH_END, ground);
  near(view.position.x, 10); near(view.position.z, 9); near(view.position.y, 5.5);
  near(view.target.x, 10); near(view.target.z, -200); near(view.target.y, 2);
});

test("Overhead: above the hole's middle, looking straight down, tee at the bottom of the screen", () => {
  const line = [{ x: 0, z: 0 }, { x: 0, z: -400 }];
  const view = overheadView(line, flat, 52, 1.6);
  near(view.target.x, 0); near(view.target.z, -200); near(view.target.y, 0);
  near(view.position.x, 0, "x", 1e-6);
  // Nearly straight down: the sideways offset is tiny, and toward the tee (+z) so the green is at the top.
  const across = Math.hypot(view.position.x - view.target.x, view.position.z - view.target.z);
  assert.ok(across < view.position.y * 0.01);
  assert.ok(view.position.z > view.target.z);
  // High enough that the whole 400 m hole fits top to bottom in a 52 degree view.
  assert.ok(view.position.y * Math.tan((26 * Math.PI) / 180) >= 200);
});

test("Side View: 90 degrees to the shot's line at 0.9 x its length (at least 25 m), 12 m up, looking at its middle", () => {
  const view = sideView(START, NORTH_END, flat);
  near(view.position.x, 10 + 180); near(view.position.z, -100); near(view.position.y, 12);
  near(view.target.x, 10); near(view.target.z, -100);
  const short = sideView(START, { x: 10, z: -10 }, flat);
  near(short.position.x, 10 + 25); near(short.position.z, -5);
});

test("Green: 22 m short of the flag on the hole's line, 7 m up, looking at the flag", () => {
  const line = [{ x: 0, z: 0 }, { x: 0, z: -300 }, { x: 0, z: -400 }];
  const pin = { x: 0, z: -405 };
  const view = greenView(line, pin, () => 1);
  near(view.position.x, 0); near(view.position.z, -405 + 22); near(view.position.y, 8);
  near(view.target.x, 0); near(view.target.z, -405); near(view.target.y, 1);
});

test("easeView goes from one view to the other", () => {
  const a = { position: { x: 0, y: 0, z: 0 }, target: { x: 0, y: 0, z: 0 } };
  const b = { position: { x: 10, y: 20, z: 30 }, target: { x: 1, y: 2, z: 3 } };
  assert.deepEqual(easeView(a, b, 0), a);
  assert.deepEqual(easeView(a, b, 1), b);
  near(easeView(a, b, 0.5).position.x, 5);
});
