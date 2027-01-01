import { test } from "node:test";
import assert from "node:assert/strict";
import { timeZoneForPlace } from "./tripTimeZoneLookup.ts";
import { timeZoneName } from "./tripTimeZones.ts";

test("a destination's spot on the map gives its time zone", () => {
  assert.equal(timeZoneForPlace(33.4942, -111.9261), "America/Phoenix"); // Scottsdale, AZ (no daylight saving)
  assert.equal(timeZoneForPlace(33.6634, -116.31), "America/Los_Angeles"); // La Quinta, CA
  assert.equal(timeZoneForPlace(43.1190, -124.4084), "America/Los_Angeles"); // Bandon, OR
  assert.equal(timeZoneForPlace(32.6082, -80.0848), "America/New_York"); // Kiawah Island, SC
  assert.equal(timeZoneForPlace(32.7767, -96.797), "America/Chicago"); // Dallas, TX
  assert.equal(timeZoneForPlace(56.3398, -2.7967), "Europe/London"); // St Andrews
});

test("no spot, or a spot that isn't on the map: no time zone (never a guess)", () => {
  assert.equal(timeZoneForPlace(null, null), null);
  assert.equal(timeZoneForPlace(33.5, undefined), null);
  assert.equal(timeZoneForPlace(Number.NaN, -111), null);
  assert.equal(timeZoneForPlace(120, -111), null);
  assert.equal(timeZoneForPlace(33.5, -400), null);
});

test("a time zone's name for people: the listed name, else its city", () => {
  assert.equal(timeZoneName("America/Los_Angeles"), "Pacific");
  assert.equal(timeZoneName("America/Phoenix"), "Arizona (no daylight saving)");
  assert.equal(timeZoneName("America/Boise"), "Boise");
  assert.equal(timeZoneName("America/Indiana/Indianapolis"), "Indianapolis");
  assert.equal(timeZoneName("America/Puerto_Rico"), "Atlantic (Puerto Rico, Caribbean)");
  assert.equal(timeZoneName("Australia/Lord_Howe"), "Lord Howe");
});
