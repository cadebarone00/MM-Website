import assert from "node:assert/strict";
import test from "node:test";
import { roundCompParts, tripTeeSheet } from "./tripTeeSheet.ts";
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

test("format line follows the competition settings", () => {
  const line = (values: Record<string, unknown>, competitive = true) => tripTeeSheet(values, basis, names, competitive)[0].formatLine;
  assert.equal(line({}, false), null);
  assert.equal(line({ localCompetitionType: { team: null, individual: null } }), null);
  assert.equal(line({ localCompetitionType: { team: "2 Teams", individual: null } }), "Singles");
  assert.equal(line({ localCompetitionType: { team: "2 Teams", individual: null }, compFormats: { "0-0": { format: "Fourball" } } }), "Fourball");
  assert.equal(line({ localCompetitionType: { team: null, individual: "Stroke Play" }, compFormats: { "0-0": { format: "Fourball" } } }), "Stroke Play");
  assert.equal(line({ localCompetitionType: { team: "2 Teams", individual: "Stableford" }, compFormats: { "0-0": { format: "Fourball" } } }), "Fourball · Stableford");
  assert.equal(line({ localCompetitionType: { team: "2 Teams", individual: "Stroke Play" }, compRounds: { "0-0": false } }), "Not in the competition");
});

test("an unsaved default format does not change how groups are built", () => {
  const values = { localCompetitionType: { team: "2 Teams", individual: null }, teeTimes: { "0-0": ["08:00"] }, completedMatchDrafts: ["0-0"], matchSelectionResults: { "0-0": [{ a: [0], b: [1] }] } };
  const round = tripTeeSheet(values, basis, names, true)[0];
  assert.equal(round.format, undefined);
  assert.deepEqual(round.groups[0].players, []);
});

test("comp parts give the team and individual lines separately", () => {
  assert.equal(roundCompParts({}, "0-0"), null);
  assert.deepEqual(roundCompParts({ localCompetitionType: { team: "2 Teams", individual: "Stroke Play" } }, "0-0"), { team: "Singles", indi: "Stroke Play", out: false });
  assert.deepEqual(roundCompParts({ localCompetitionType: { team: null, individual: "Stableford" }, compRounds: { "0-0": false } }, "0-0"), { team: null, indi: "Stableford", out: true });
});
