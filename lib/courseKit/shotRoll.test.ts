import assert from "node:assert/strict";
import { test } from "node:test";
import { movingShot, runOut, shotAt } from "./shotRoll.ts";

const hill = (x: number, z: number) => Math.sin(x / 40) * 2 + z / 100, start = { x: 0, z: 0 };
const shot = (length: number, lie: string, more = {}) => movingShot({ start, end: { x: length * 0.6, z: -length * 0.8 }, lie, input: { lengthMeters: length, apexFeet: null, curve: 0.6, roll: false, ...more } }, hill);

test("every shot starts and stops exactly where it was plotted, never under the ground, time always moving", () => {
  for (const length of [3, 15, 30, 60, 110, 160, 230, 300]) for (const lie of ["fairway", "rough", "green", "bunker", "water"]) for (const roll of [false, true]) {
    const s = shot(length, lie, { roll }), end = s.points.at(-1)!;
    assert.ok(Math.hypot(end.x - length * 0.6, end.z + length * 0.8) < 1e-6 && Math.abs(end.y - hill(end.x, end.z) - 0.05) < 1e-6, `${length} ${lie}`);
    assert.ok(Math.hypot(s.points[0].x, s.points[0].z) < 1e-6);
    assert.ok(s.points.every((p) => p.y >= hill(p.x, p.z) - 1e-6 && Number.isFinite(p.y)));
    assert.ok(s.times.every((t, i) => i === 0 || t > s.times[i - 1]) && Math.abs(s.times.at(-1)! - s.seconds) < 1e-6);
  }
});
test("drives run out, wedges stop, sand stops dead, rough grabs, low balls run", () => {
  const run = (lengthMeters: number, lie: string, apexFeet: number | null = null) => runOut({ lengthMeters, apexFeet, curve: null, roll: false }, lie);
  assert.ok(run(240, "fairway") > 12 && run(240, "fairway") < 25);
  assert.ok(run(80, "green") < 4 && run(20, "green") > 3);
  assert.ok(run(240, "rough") < run(240, "fairway") / 2);
  assert.equal(run(240, "bunker"), 0);
  assert.ok(run(240, "fairway", 50) > run(240, "fairway"));
});
test("it slows to a stop: the last tenth of a second covers next to nothing", () => {
  for (const s of [shot(240, "fairway"), shot(8, "green", { roll: true })]) {
    const a = shotAt(s, s.seconds - 0.1).position, b = shotAt(s, s.seconds).position;
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.15);
  }
  const drive = shot(240, "fairway"); assert.ok(drive.seconds - drive.landsAt > 3);
});
test("a ball never bounces on water: in it, it drops straight in; just past it, it comes down past it", () => {
  const input = { lengthMeters: 240, apexFeet: null, curve: null, roll: false }, end = { x: 0, z: -240 }, level = () => 0;
  const dry = movingShot({ start, end, lie: "fairway", input }, level);
  const sunk = movingShot({ start, end, lie: "fairway", input }, level, 1, (p) => p.z < -200);
  assert.equal(sunk.landsAt, sunk.seconds); assert.equal(sunk.points.length, 49);
  const pond = (p: { z: number }) => p.z > -234 && p.z < -210, past = movingShot({ start, end, lie: "fairway", input }, level, 1, pond);
  const down = (s: typeof dry) => s.points.filter((_, i) => s.times[i] >= s.landsAt);
  assert.ok(down(dry).some(pond), "without the rule it would skip off the pond");
  assert.ok(!down(past).some(pond) && past.points.at(-1)!.z === -240);
});
