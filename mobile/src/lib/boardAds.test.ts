import { test } from "node:test";
import { strict as assert } from "node:assert";
import { activeBoardAd, parseBoardAds } from "../../../lib/platform/boardAds.ts";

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
