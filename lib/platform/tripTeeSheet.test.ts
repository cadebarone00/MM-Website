import assert from "node:assert/strict";
import test from "node:test";
import { tripTeeSheet } from "./tripTeeSheet.ts";
const basis = { startDate: "2027-04-22", endDate: "2027-04-22", rounds: [{ roundNumber: 1, dayNumber: 1, playDate: "2027-04-22", courseName: "Pinehurst" }] };
const names = ["A", "B", "C", "D"];
test("tee sheet shows saved group assignments and missing players", () => {
  const result = tripTeeSheet({ teeTimes: { "0-0": ["08:00", "08:10"] }, teePlayers: { "0-0": { 0: [1, 0] } } }, basis, names, false);
  assert.deepEqual(result[0].groups, [{ time: "08:00", players: ["B", "A"] }, { time: "08:10", players: [] }]);
});
test("competition matchups are shown only when confirmed and combined by tee time", () => {
  const values = { teeTimes: { "0-0": ["08:00"] }, compFormats: { "0-0": { format: "Singles" } }, matchSelectionResults: { "0-0": [{ a: [0], b: [1] }, { a: [2], b: [3] }] } };
  assert.deepEqual(tripTeeSheet(values, basis, names, true)[0].groups[0].players, []);
  assert.deepEqual(tripTeeSheet({ ...values, completedMatchDrafts: ["0-0"] }, basis, names, true)[0].groups[0].players, names);
});

test("invalid group indexes cannot create an enormous tee sheet", () => {
  const result = tripTeeSheet({ teeTimes: { "0-0": ["08:00"] }, teePlayers: { "0-0": { "99999999": [0] } } }, basis, names, false);
  assert.equal(result[0].groups.length, 1);
});
