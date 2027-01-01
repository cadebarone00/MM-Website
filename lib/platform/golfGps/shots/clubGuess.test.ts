import assert from "node:assert/strict";
import test from "node:test";
import { clubFor } from "./clubGuess";
import { CLUBS, type Club } from "./flight";

test("no bag: the usual guess", () => {
  assert.deepEqual([260, 155, 100, 30].map((y) => clubFor(y)), ["Driver", "7 Iron", "GW", "LW"]);
});

test("a bag: always one of its clubs, the closest by distance", () => {
  const bag: Club[] = ["Driver", "4 Hybrid", "7 Iron", "PW", "56°"];
  assert.deepEqual([300, 195, 160, 120, 20].map((y) => clubFor(y, bag)), ["Driver", "4 Hybrid", "7 Iron", "PW", "56°"]);
  for (let y = 5; y < 330; y += 5) assert.ok(bag.includes(clubFor(y, bag)));
  for (const club of CLUBS) assert.equal(clubFor(150, [club]), club);
});
