import { test } from "node:test";
import assert from "node:assert/strict";
import { COURSE_SHORT_NAME_MAX, courseDisplayName, courseShortName, courseOverviewName, courseNameSteps } from "./courseShortName.ts";

test("overview course names retain club and layout without over-shortening or inferring an unrelated venue", () => {
  assert.equal(courseOverviewName("Mission Hills Country Club — Pete Dye Challenge Course"), "Mission Hills CC Pete Dye");
  assert.equal(courseOverviewName("Pete Dye", "Mission Hills CC"), "Mission Hills CC Pete Dye");
  assert.equal(courseOverviewName("Tournament", "Mission Hills CC"), "Mission Hills CC Dinah Shore Tournament");
  assert.equal(courseOverviewName("Pete Dye", "Another Club"), "Pete Dye");
  assert.equal(courseOverviewName("Pinehurst Country Club - No. 2"), "Pinehurst CC No. 2");
  assert.equal(courseOverviewName(""), "Course not set");
});

test("filler words come off", () => {
  assert.equal(courseShortName("PGA West Stadium Course"), "PGA West Stadium");
  assert.equal(courseShortName("Torrey Pines Golf Course"), "Torrey Pines");
  assert.equal(courseShortName("Pebble Beach Golf Links"), "Pebble Beach");
  assert.equal(courseShortName("The Olympic Club"), "Olympic");
  assert.equal(courseShortName("Dallas Athletic Club Country Club"), "Dallas Athletic");
  assert.equal(courseShortName("Whistling Straits Golf Resort & Spa"), "Whistling Straits");
});

test("club + course names: both when they fit, otherwise the named course", () => {
  assert.equal(courseShortName("Pinehurst Resort & Country Club, No. 2"), "Pinehurst No. 2");
  assert.equal(courseShortName("Bandon Dunes Golf Resort – Pacific Dunes"), "Pacific Dunes");
  assert.equal(courseShortName("PGA West - Jack Nicklaus Tournament Course"), "PGA West Jack Nicklaus"); // 22, within 24
  assert.equal(courseShortName("TPC Sawgrass – THE PLAYERS Stadium Course"), "Players Stadium");
  assert.equal(courseShortName("Mission Hills Country Club – Dinah Shore Tournament Course"), "Dinah Shore"); // "Mission Hills Dinah Shore" is 25
});

test("no dash: a club word in the middle (CC, Golf Club) splits club from course when the whole name is too long", () => {
  assert.equal(courseShortName("Mission Hills CC Dinah Shore Tournament"), "Dinah Shore Tournament"); // whole = 36
  assert.equal(courseShortName("Mission Hills Country Club Pete Dye Challenge"), "Pete Dye Challenge");
  assert.equal(courseShortName("Pinehurst Golf Club No. 2"), "Pinehurst No. 2"); // fits: both parts stay
  assert.equal(courseShortName("Riviera Country Club"), "Riviera"); // club word at the end: nothing to split
});

test("short or odd names are left alone", () => {
  assert.equal(courseShortName("Augusta National"), "Augusta National");
  assert.equal(courseShortName("  Spyglass   Hill  "), "Spyglass Hill");
  assert.equal(courseShortName(""), "");
  assert.equal(courseShortName("Golf Club"), "Golf Club"); // nothing would be left → keep the full name
  assert.equal(courseShortName("TPC Scottsdale"), "TPC Scottsdale"); // acronyms keep their caps
});

test("aims for the limit, never invents text", () => {
  for (const name of ["Pinehurst Resort & Country Club, No. 2", "Bandon Dunes Golf Resort – Pacific Dunes", "PGA West Stadium Course"]) {
    const short = courseShortName(name);
    assert.ok(short.length <= COURSE_SHORT_NAME_MAX, short);
    for (const word of short.split(" ")) assert.ok(name.toLowerCase().includes(word.toLowerCase()), word);
  }
  // Nothing short enough: the best try, cut off by the screen's "…" as a last resort.
  assert.equal(courseShortName("Fairmont Grand Del Mar Championship"), "Fairmont Grand Del Mar Championship");
});

test("the organizer's short name wins, trimmed and capped", () => {
  assert.equal(courseDisplayName("PGA West Stadium Course", "Stadium"), "Stadium");
  assert.equal(courseDisplayName("PGA West Stadium Course", "  "), "PGA West Stadium");
  assert.equal(courseDisplayName("PGA West Stadium Course", null), "PGA West Stadium");
  assert.equal(courseDisplayName("x", "A very long typed short name here").length, COURSE_SHORT_NAME_MAX);
});

test("one-line spots step a course name down from longest to shortest", () => {
  assert.deepEqual(courseNameSteps("Riviera Golf Club"), ["Riviera GC", "Riviera"]);
  assert.deepEqual(courseNameSteps("Pebble Beach Golf Course"), ["Pebble Beach"]);
  assert.deepEqual(courseNameSteps("Bandon Dunes Golf Resort - Pacific Dunes"), ["Bandon Dunes Golf Resort Pacific Dunes", "Bandon Dunes Pacific Dunes", "Pacific Dunes", "Bandon Dunes"]);
  assert.deepEqual(courseNameSteps(""), []);
  assert.deepEqual(courseNameSteps(null), []);
  for (const name of ["Mission Hills Country Club - Pete Dye Challenge Course", "The Olympic Club", "TPC Sawgrass - THE PLAYERS Stadium Course"]) {
    const steps = courseNameSteps(name);
    assert.ok(steps.length >= 1, name);
    steps.forEach((step, i) => { assert.ok(!/[-–—]/.test(step), step); if (i) assert.ok(step.length < steps[i - 1].length, step); });
  }
});
