import { test } from "node:test";
import assert from "node:assert/strict";
import { mixColor, skyLook } from "./sky.ts";

test("full daylight: white clouds, no tint, no stars", () => {
  const day = skyLook({ azimuth: 180, elevation: 60 });
  assert.equal(day.clouds.lit, "#ffffff");
  assert.equal(day.ground.opacity, 0);
  assert.equal(day.stars, 0);
  assert.equal(day.night, 0);
});

test("deep night: dark ground, stars and moon out, dim clouds", () => {
  const night = skyLook({ azimuth: 0, elevation: -30 });
  assert.equal(night.stars, 1);
  assert.equal(night.moon, 1);
  assert.ok(night.clouds.opacity < 0.6);
  assert.ok(night.ground.opacity > 0.5);
  assert.equal(night.night, 1);
});

test("sunset: strong warm glow on the west (left); sunrise glows on the east (right)", () => {
  const sunset = skyLook({ azimuth: 290, elevation: 1 });
  const sunrise = skyLook({ azimuth: 70, elevation: 1 });
  assert.equal(sunset.glow.side, "left");
  assert.equal(sunrise.glow.side, "right");
  assert.ok(sunset.glow.strength > 0.7);
});

test("colors blend smoothly between key moments", () => {
  const a = skyLook({ azimuth: 270, elevation: 4 });
  const b = skyLook({ azimuth: 270, elevation: 5 });
  assert.ok(a.clouds.opacity <= b.clouds.opacity);
  assert.notEqual(a.gradient[2], b.gradient[2]);
  assert.ok(Math.abs(a.ground.opacity - b.ground.opacity) < 0.02);
});

test("the sun shows near the frame (low in the northwest in summer) and not when it's behind you", () => {
  const summerSunset = skyLook({ azimuth: 300, elevation: 3 });
  assert.ok(summerSunset.sun && summerSunset.sun.x > 0 && summerSunset.sun.x < 0.3, "wide sky: in view on the left");
  const winterSunset = skyLook({ azimuth: 247, elevation: 2 });
  assert.ok(winterSunset.sun && winterSunset.sun.x <= 0, "winter sunset peeks in at the left edge");
  assert.equal(skyLook({ azimuth: 230, elevation: 2 }).sun, null, "too far round: glow only");
  assert.equal(skyLook({ azimuth: 180, elevation: 40 }).sun, null);
});

test("mixColor", () => {
  assert.equal(mixColor("#000000", "#ffffff", 0), "#000000");
  assert.equal(mixColor("#000000", "#ffffff", 1), "#ffffff");
  assert.equal(mixColor("#000000", "#ff0000", 0.5), "#800000");
});
