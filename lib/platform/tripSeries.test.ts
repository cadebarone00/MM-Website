import { test } from "node:test";
import assert from "node:assert/strict";
import { groupTripSeries, seriesKey, seriesName } from "./tripSeries";
import type { GolfTripSummary } from "./golfTripCreate";

const trip = (id: string, name: string, startDate: string): GolfTripSummary => ({ id, name, destination: "", startDate, endDate: startDate, status: "", expectedTravelerCount: null, memberCount: 4, role: "member" as GolfTripSummary["role"] });

test("year, case, punctuation and spaces are ignored", () => {
  assert.equal(seriesKey("Myrtle Beach 2024"), "myrtle beach");
  assert.equal(seriesKey("myrtle  beach '25"), "myrtle beach");
  assert.equal(seriesKey("2026 - Myrtle Beach!"), "myrtle beach");
  assert.equal(seriesKey("Boys Trip 2.0"), "boys trip 2 0");
  assert.equal(seriesName("Myrtle Beach 2026"), "Myrtle Beach");
  assert.equal(seriesName("2026 – Myrtle Beach"), "Myrtle Beach");
  assert.equal(seriesName("2026"), "2026");
});

test("same name across years groups newest first; single names stay alone", () => {
  const out = groupTripSeries([
    trip("a", "Myrtle Beach 2024", "2024-05-01"),
    trip("b", "Scottsdale", "2025-03-01"),
    trip("c", "Myrtle Beach '25", "2025-05-01"),
    trip("d", "2026 Myrtle Beach", "2026-05-01"),
  ]);
  assert.equal(out.length, 2);
  assert.deepEqual(out[0].trips.map((t) => t.id), ["d", "c", "a"]);
  assert.equal(out[0].name, "Myrtle Beach");
  assert.equal(out[0].firstYear, 2024);
  assert.equal(out[0].lastYear, 2026);
  assert.deepEqual(out[1].trips.map((t) => t.id), ["b"]);
});

test("a name that is only a year never merges with another year-only name", () => {
  const out = groupTripSeries([trip("a", "2024", "2024-01-01"), trip("b", "2025", "2025-01-01")]);
  assert.equal(out.length, 2);
});
