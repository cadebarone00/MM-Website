import assert from "node:assert/strict";
import test from "node:test";
import { careerTimeline } from "./careerTimeline";

test("all-time positions follow elapsed calendar time through today", () => {
  const timeline = careerTimeline([{ date: "2024-06-01", value: 12 }, { date: "2025-06-01", value: 10 }, { date: "2026-06-01", value: 9 }], "2024-06-01", "2026-12-22")!;
  assert.equal(timeline.x("2024-01-01"), 42);
  assert.equal(timeline.x("2026-12-22"), 590);
  assert.ok(timeline.x("2025-06-01") - timeline.x("2024-06-01") > 180);
  assert.ok(timeline.x("2026-12-22") - timeline.x("2026-06-01") > 100);
  assert.equal(timeline.startYear, "2024");
});

test("future points are excluded and invalid date ranges are rejected", () => {
  assert.equal(careerTimeline([{ date: "2027-01-01", value: 1 }], "2024-01-01", "2026-12-22")!.recorded.length, 0);
  assert.equal(careerTimeline([], "2027-01-01", "2026-12-22"), null);
});
