import { test } from "node:test";
import { strict as assert } from "node:assert";
import { activeBoardAd, parseBoardAds, secondsToNextAdChange } from "../../../lib/platform/boardAds.ts";

test("ad schedules validate creative data and preserve the event panel in rotation", () => {
  const ad = { text: "Sponsor", background: "#123456", color: "#ffffff", image: "", rotation: "clockwise", seconds: 5 };
  const schedule = parseBoardAds({ left: [ad], right: [] });
  assert.ok(schedule);
  assert.equal(activeBoardAd(schedule.left, 0), null);
  assert.equal(activeBoardAd(schedule.left, 8)?.text, "Sponsor");
  assert.equal(activeBoardAd(schedule.left, 13), null);
  assert.equal(parseBoardAds({ left: [{ ...ad, image: "https://example.com/a" }], right: [] }), null);
  assert.equal(parseBoardAds({ left: [{ ...ad, seconds: 0 }], right: [] }), null);
});

test("the board only wakes up when a sponsor slot changes; no sponsors = no clock", () => {
  const ad = (seconds: number) => ({ text: "Sponsor", background: "#123456", color: "#ffffff", image: "", rotation: "clockwise" as const, seconds });
  assert.equal(secondsToNextAdChange([], 123), null);
  // loop = 8 (fallback) + 5 + 7 = 20s
  assert.equal(secondsToNextAdChange([ad(5), ad(7)], 0), 8);
  assert.equal(secondsToNextAdChange([ad(5), ad(7)], 10), 3);
  assert.equal(secondsToNextAdChange([ad(5), ad(7)], 15.5), 4.5);
  assert.equal(secondsToNextAdChange([ad(5), ad(7)], 39), 1);
});
