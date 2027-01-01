import assert from "node:assert/strict";
import { test } from "node:test";
import { shotIntro } from "./tvShotIntro.ts";
import type { HoleShots } from "./golfGps/shots/model.ts";

const north = (yards: number) => ({ lat: 33 + (yards * 0.9144) / 111_195, lng: -116 });
/** A 400-yard hole; each shot ends this many yards up it. */
const hole = (shots: [number, string, object?][]) => ({ hole: 1, tee: north(0), pin: north(400), shots: shots.map(([at, lie, more]) => ({ end: north(at), lie, ...more })) }) as unknown as HoleShots;

test("each shot says what it is, how far, and what it is for", () => {
  const h = hole([[250, "fairway"], [396, "green"], [400, "green", { holed: true }]]);
  assert.deepEqual(shotIntro(h, 4, 0, 400), { title: "Tee Shot", detail: "Par 4, 400 Yards", meaning: "Find the fairway" });
  assert.deepEqual(shotIntro(h, 4, 1), { title: "2nd Shot", detail: "150 Yards to the Pin, From the Fairway", meaning: "Hit the green for a Birdie putt" });
  assert.deepEqual(shotIntro(h, 4, 2), { title: "Putt for Birdie", detail: "12 Feet", meaning: null });
  assert.equal(shotIntro(h, 5, 1)!.meaning, "Hit the green for an Eagle putt");
  assert.equal(shotIntro(h, 4, 9), null);
});
test("it never gives the shot away: made or missed, long or short, the words are the same", () => {
  const made = hole([[250, "fairway"], [396, "green"], [400, "green", { holed: true }]]), missed = hole([[250, "fairway"], [396, "green"], [399, "green"], [400, "green", { holed: true }]]);
  assert.deepEqual(shotIntro(made, 4, 2), shotIntro(missed, 4, 2));
});
test("chips, sand and penalties", () => {
  const chip = hole([[250, "fairway"], [385, "sand"], [398, "green"]]);
  assert.deepEqual(shotIntro(chip, 4, 2), { title: "Bunker Shot", detail: "15 Yards to the Pin, From the Sand", meaning: "Get it close to save Par" });
  assert.equal(shotIntro(chip, 5, 2)!.meaning, "Get it close to set up Birdie");
  // In the water off the tee: the next one is the 3rd stroke.
  assert.equal(shotIntro(hole([[200, "water", { penalty: 1 }], [390, "green"]]), 4, 1)!.title, "3rd Shot");
});
