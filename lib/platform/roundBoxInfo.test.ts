import { test } from "node:test";
import assert from "node:assert/strict";
import { roundBoxInfo } from "./roundBoxInfo.ts";

test("comp word follows the trip, never the format", () => {
  const base = { compFormats: { "0-0": { format: "Fourball" } } };
  assert.equal(roundBoxInfo({ ...base, localCompetitionType: { team: "Ryder Cup", individual: null } }, "0-0").comp, "Team");
  assert.equal(roundBoxInfo({ ...base, localCompetitionType: { team: null, individual: "Stroke Play" } }, "0-0").comp, "Indi");
  assert.equal(roundBoxInfo({ ...base, localCompetitionType: { team: "Ryder Cup", individual: "Stroke Play" } }, "0-0").comp, "Team & Indi");
  assert.equal(roundBoxInfo({ ...base, localCompetitionType: {} }, "0-0").comp, null);
  assert.equal(roundBoxInfo({}, "0-0").comp, null);
});

test("a round set to None says Not in comp", () => {
  assert.equal(roundBoxInfo({ localCompetitionType: { team: "Ryder Cup" }, compRounds: { "0-0": false } }, "0-0").comp, "Not in comp");
});

test("tees and rating / slope", () => {
  assert.deepEqual(roundBoxInfo({ roundTees: { "0-0": { tee: "Blue", perHole: false, holeTees: {}, rating: 74.1, slope: 135 } } }, "0-0"),
    { tee: "Blue", ratingSlope: "74.1 / 135", comp: null });
  // Older rounds: tee from the picked course, no rating / slope saved yet.
  assert.deepEqual(roundBoxInfo({ pickedCourses: { "0-0": { name: "X", settings: { tees: "White" } } } }, "0-0"), { tee: "White", ratingSlope: null, comp: null });
  assert.equal(roundBoxInfo({ roundTees: { "0-0": { tee: "Blue", rating: 72, slope: null } } }, "0-0").ratingSlope, "72.0");
  assert.equal(roundBoxInfo({ roundTees: { "0-0": { tee: "Blue", rating: "bad", slope: 130 } } }, "0-0").ratingSlope, "130");
  assert.deepEqual(roundBoxInfo({}, "9-9"), { tee: null, ratingSlope: null, comp: null });
});
