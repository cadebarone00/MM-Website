import { test } from "node:test";
import assert from "node:assert/strict";
import { moonVisibility, project, projectPeeking, starSize, starVisibility } from "./skyView.ts";

const view = { heading: 0, pxPerDegX: 6, pxPerDegY: 6, centerX: 200, horizonY: 300 };

test("projection: due north on the horizon is bottom-center; east is right, west is left, higher is up", () => {
  assert.deepEqual(project({ azimuth: 0, altitude: 0 }, view), { x: 200, y: 300 });
  assert.deepEqual(project({ azimuth: 10, altitude: 0 }, view), { x: 260, y: 300 });
  assert.deepEqual(project({ azimuth: 350, altitude: 20 }, view), { x: 140, y: 180 });
});

test("wide sky: a moon rising due east sits at the right edge; one just past it peeks in; one behind you is hidden", () => {
  const wide = { heading: 0, pxPerDegX: 400 / 180, pxPerDegY: 6, centerX: 200, horizonY: 300 };
  assert.equal(Math.round(project({ azimuth: 90, altitude: 0 }, wide).x), 400);
  const peek = projectPeeking({ azimuth: 105, altitude: 10 }, wide, 400, 20);
  assert.ok(peek && peek.x <= 402 && peek.x >= 398);
  assert.equal(projectPeeking({ azimuth: 180, altitude: 40 }, wide, 400, 20), null);
});

test("stars: brightest come out first at dusk, faint ones only when it's properly dark, none by day", () => {
  assert.equal(starVisibility(0, 10), 0);
  assert.ok(starVisibility(0, -8) > starVisibility(4.5, -8));
  assert.equal(starVisibility(4.5, -20), 1);
  assert.ok(starSize(0) > starSize(4));
});

test("moon: hidden below the horizon, pale by day, bright at night", () => {
  assert.equal(moonVisibility(-5, -20), 0);
  assert.ok(moonVisibility(30, 40) < moonVisibility(30, -20));
  assert.equal(moonVisibility(30, -20), 1);
});
