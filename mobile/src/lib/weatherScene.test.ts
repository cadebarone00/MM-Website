import { test } from "node:test";
import assert from "node:assert/strict";
import { cloudSpeed, DEFAULT_SCENE, dimShadow, kindFromCondition, weatherScene, windDrift, windMotion, windMph } from "./weatherScene.ts";

test("NWS conditions map to our weather kinds", () => {
  const cases: [string, string][] = [
    ["Sunny", "clear"], ["Clear", "clear"], ["Mostly Sunny", "few"], ["Partly Cloudy", "partly"], ["Partly Sunny", "partly"],
    ["Mostly Cloudy", "mostly"], ["Cloudy", "overcast"], ["Chance Rain Showers", "rain"], ["Light Drizzle", "rain"],
    ["Heavy Rain", "heavyRain"], ["Chance Showers And Thunderstorms", "thunder"], ["Snow Likely", "snow"], ["Patchy Fog", "fog"],
    ["Haze", "fog"], ["", "few"], ["Something New", "few"],
  ];
  for (const [condition, kind] of cases) assert.equal(kindFromCondition(condition), kind, condition);
});

test("wind speed: top of a range, plain number, nothing", () => {
  assert.equal(windMph("10 to 15 mph"), 15);
  assert.equal(windMph("8 mph"), 8);
  assert.equal(windMph(null), 0);
});

test("wind direction: west wind blows things right, east wind left, stronger wind drifts faster", () => {
  assert.ok(windDrift(15, "W") > 0.5);
  assert.ok(windDrift(15, "E") < -0.5);
  assert.ok(Math.abs(windDrift(30, "W")) > Math.abs(windDrift(5, "W")));
  assert.ok(windDrift(10, null) < 0);
});

test("toward / away: south wind blows clouds away from you, north wind toward you, west / east only sideways", () => {
  assert.ok(windMotion(15, "S").depth > 0.5, "south wind → away");
  assert.ok(windMotion(15, "N").depth < -0.5, "north wind → toward");
  assert.equal(windMotion(15, "N").side, 0);
  assert.equal(windMotion(15, "W").depth, 0);
  const sw = windMotion(15, "SW");
  assert.ok(sw.side > 0 && sw.depth > 0, "southwest wind → away and to the right");
});

test("scenes: storms are dark with rain and lightning, clear days aren't; wind sways the palms", () => {
  const storm = weatherScene("Thunderstorms", "20 to 30 mph", "SW");
  assert.equal(storm.lightning, true);
  assert.ok(storm.rain > 0.5 && storm.gloom > 0.7 && storm.shadowDim > 0.9);
  assert.ok(storm.sway > 0.7);
  const clear = weatherScene("Sunny", "3 mph", "N");
  assert.equal(clear.rain, 0);
  assert.equal(clear.sway, 0);
  assert.ok(clear.clouds < 0.1);
});

test("no weather known: a pleasant default", () => {
  assert.equal(DEFAULT_SCENE.kind, "few");
  assert.equal(DEFAULT_SCENE.rain, 0);
});

test("clouds over the sun fade and soften the shadows", () => {
  const sunny = { dx: 1, away: 0, length: 1, opacity: 0.4, blur: 0.3 };
  const dimmed = dimShadow(sunny, 1);
  assert.ok(dimmed.opacity < 0.1);
  assert.equal(dimmed.blur, 1);
  assert.deepEqual(dimShadow(sunny, 0), sunny);
});

test("cloud speed follows the wind: calm barely moves, gusty is quick but believable, always faster with more wind", () => {
  assert.ok(cloudSpeed(0) < 1, "calm creeps");
  assert.ok(cloudSpeed(38) < 7, "gusty stays believable");
  assert.ok(cloudSpeed(38) > cloudSpeed(15) * 2);
  assert.ok(cloudSpeed(15) > cloudSpeed(6) && cloudSpeed(6) > cloudSpeed(0));
  assert.ok(cloudSpeed(10, true) > cloudSpeed(10));
  assert.equal(weatherScene("Sunny", "20 mph", "W").mph, 20);
});
