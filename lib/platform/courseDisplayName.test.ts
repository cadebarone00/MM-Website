import assert from "node:assert/strict";
import test from "node:test";
import { courseDisplayName, courseNameLines } from "./courseDisplayName.ts";

test("courseNameLines: club on top, course under it", () => {
  assert.deepEqual(courseNameLines("Mission Hills Country Club - Pete Dye Challenge"), ["Mission Hills CC", "Pete Dye Challenge"]);
  assert.deepEqual(courseNameLines("Mission Hills Country Club Pete Dye Challenge"), ["Mission Hills CC", "Pete Dye Challenge"]);
  assert.deepEqual(courseNameLines("PGA West Stadium Course at La Quinta"), ["PGA West Stadium", "Course at La Quinta"]);
  assert.deepEqual(courseNameLines("Riviera"), ["Riviera"]);
  assert.deepEqual(courseNameLines(""), [""]);
});

test("owner examples", () => {
  assert.equal(courseDisplayName("Mission Hills Country Club - Arnold Palmer Course"), "Mission Hills CC Arnold Palmer Course");
  assert.equal(courseDisplayName("Pebble Beach Golf Course"), "Pebble Beach");
  assert.equal(courseDisplayName("Riviera Golf Club"), "Riviera GC");
  assert.equal(courseDisplayName("Oak Hills Country Club"), "Oak Hills CC");
  assert.equal(courseDisplayName("Winston-Salem Golf Club"), "Winston Salem GC");
  assert.equal(courseDisplayName("Boca Golf & Country Club"), "Boca Golf & CC");
});

test("any case, any dash, extra spaces", () => {
  assert.equal(courseDisplayName("OAK HILLS COUNTRY CLUB"), "OAK HILLS CC");
  assert.equal(courseDisplayName("pine valley golf club"), "pine valley GC");
  assert.equal(courseDisplayName("TPC Sawgrass – Stadium Course"), "TPC Sawgrass Stadium Course");
  assert.equal(courseDisplayName("A — B"), "A B");
  assert.equal(courseDisplayName("  Memorial Park  Golf Course  "), "Memorial Park");
  assert.equal(courseDisplayName("Bethpage Golf Course, Black"), "Bethpage, Black");
});

test("keeps plain Course and other words", () => {
  assert.equal(courseDisplayName("Arnold Palmer Course"), "Arnold Palmer Course");
  assert.equal(courseDisplayName("Bandon Dunes Golf Resort"), "Bandon Dunes Golf Resort");
  assert.equal(courseDisplayName("Golf Clubhouse Links"), "Golf Clubhouse Links");
  assert.equal(courseDisplayName("Course TBD"), "Course TBD");
});

test("never blank from a real name; empty stays empty", () => {
  assert.equal(courseDisplayName("Golf Course"), "Golf Course");
  assert.equal(courseDisplayName(""), "");
  assert.equal(courseDisplayName(null), "");
  assert.equal(courseDisplayName(undefined), "");
});
