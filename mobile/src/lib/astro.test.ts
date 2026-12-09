import { test } from "node:test";
import assert from "node:assert/strict";
import { moonPhase, moonPosition, skyPosition } from "./astro.ts";

const dallas = { lat: 32.8, lon: -96.8 };
const POLARIS = { ra: 37.95, dec: 89.26 };
const DUBHE = { ra: 165.93, dec: 61.75 };

test("the North Star sits due north, as high as your latitude, at any time", () => {
  for (const hour of [0, 6, 12, 18]) {
    const p = skyPosition(POLARIS.ra, POLARIS.dec, new Date(Date.UTC(2026, 11, 8, hour)), dallas);
    assert.ok(Math.abs(p.altitude - dallas.lat) < 1.2, `altitude ${p.altitude}`);
    const fromNorth = Math.min(p.azimuth, 360 - p.azimuth);
    assert.ok(fromNorth < 2, `azimuth ${p.azimuth}`);
  }
});

test("stars turn with the earth: the Big Dipper moves around the North Star through the night", () => {
  const a = skyPosition(DUBHE.ra, DUBHE.dec, new Date(Date.UTC(2026, 11, 9, 2)), dallas);
  const b = skyPosition(DUBHE.ra, DUBHE.dec, new Date(Date.UTC(2026, 11, 9, 8)), dallas);
  const moved = Math.hypot(a.azimuth - b.azimuth, a.altitude - b.altitude);
  assert.ok(moved > 20, `moved ${moved}°`);
  // From Dallas, Dubhe never sets (it circles the pole above the horizon).
  for (let h = 0; h < 24; h += 3) assert.ok(skyPosition(DUBHE.ra, DUBHE.dec, new Date(Date.UTC(2026, 11, 9, h)), dallas).altitude > 0);
});

test("moon phase: full at the March 3 2026 eclipse, new at the February 17 2026 eclipse", () => {
  assert.ok(moonPhase(new Date(Date.UTC(2026, 2, 3, 11, 30))).fraction > 0.98);
  assert.ok(moonPhase(new Date(Date.UTC(2026, 1, 17, 12, 0))).fraction < 0.02);
});

test("moon phase: a week after new it's about half lit and growing", () => {
  const p = moonPhase(new Date(Date.UTC(2026, 1, 24, 12, 0)));
  assert.ok(p.fraction > 0.35 && p.fraction < 0.75, `fraction ${p.fraction}`);
  assert.equal(p.waxing, true);
});

test("the full moon is up at midnight and down at noon", () => {
  // March 3 2026 full moon, seen from Dallas: midnight local ≈ 06:00 UTC, noon local ≈ 18:00 UTC.
  assert.ok(moonPosition(new Date(Date.UTC(2026, 2, 3, 6)), dallas).altitude > 30);
  assert.ok(moonPosition(new Date(Date.UTC(2026, 2, 3, 18)), dallas).altitude < 0);
});
