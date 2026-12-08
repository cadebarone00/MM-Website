import { test } from "node:test";
import assert from "node:assert/strict";
import { placeFromClock, shadowFromSun, sunPosition, sunTimes } from "./sun.ts";

const dallas = { lat: 32.78, lon: -96.8 };

test("summer solstice midday in Dallas: sun high in the south", () => {
  // 1:30 PM CDT = 18:30 UTC, close to solar noon.
  const sun = sunPosition(new Date(Date.UTC(2026, 5, 21, 18, 30)), dallas);
  assert.ok(sun.elevation > 75 && sun.elevation < 82, `elevation ${sun.elevation}`);
  assert.ok(sun.azimuth > 150 && sun.azimuth < 230, `azimuth ${sun.azimuth}`);
});

test("morning sun is in the east, evening sun in the west, midnight is below the horizon", () => {
  const morning = sunPosition(new Date(Date.UTC(2026, 2, 20, 13, 0)), dallas); // 8 AM CDT
  const evening = sunPosition(new Date(Date.UTC(2026, 2, 21, 0, 0)), dallas); // 7 PM CDT
  const midnight = sunPosition(new Date(Date.UTC(2026, 2, 21, 5, 30)), dallas);
  assert.ok(morning.azimuth > 60 && morning.azimuth < 120, `morning ${morning.azimuth}`);
  assert.ok(morning.elevation > 0 && morning.elevation < 25);
  assert.ok(evening.azimuth > 240 && evening.azimuth < 300, `evening ${evening.azimuth}`);
  assert.ok(midnight.elevation < -20);
});

test("equator at the March equinox, noon UTC on the prime meridian: nearly overhead", () => {
  const sun = sunPosition(new Date(Date.UTC(2026, 2, 20, 12, 7)), { lat: 0, lon: 0 });
  assert.ok(sun.elevation > 87, `elevation ${sun.elevation}`);
});

test("sunrise and sunset come out near real times (Dallas, March equinox ≈ 7:30 AM / 7:40 PM CDT)", () => {
  const { sunrise, sunset } = sunTimes(new Date(2026, 2, 20, 12), dallas);
  assert.ok(sunrise && sunset);
  const day = (sunset!.getTime() - sunrise!.getTime()) / 3600000;
  assert.ok(day > 11.8 && day < 12.5, `day length ${day}`);
});

test("place from the clock: longitude from the time zone, northern or southern guess", () => {
  const place = placeFromClock(new Date(2026, 5, 1));
  assert.ok(place.lon >= -180 && place.lon <= 180);
  assert.ok(place.lat === 35 || place.lat === -33);
});

test("shadows point away from the sun: morning → left, evening → right, midday behind you → away", () => {
  const morning = shadowFromSun({ azimuth: 95, elevation: 12 });
  const evening = shadowFromSun({ azimuth: 265, elevation: 12 });
  const noon = shadowFromSun({ azimuth: 180, elevation: 70 });
  assert.ok(morning.dx < -0.9);
  assert.ok(evening.dx > 0.9);
  assert.ok(noon.away > 0.9 && Math.abs(noon.dx) < 0.01);
  assert.ok(morning.length > noon.length, "low sun = longer shadow");
  assert.ok(morning.opacity < noon.opacity, "low sun = lighter shadow");
});

test("night: a faint shadow", () => {
  assert.ok(shadowFromSun({ azimuth: 0, elevation: -10 }).opacity <= 0.1);
});
