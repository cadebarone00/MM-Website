import { test } from "node:test";
import assert from "node:assert/strict";
import { anyMatchChoice, boxesFromLegacy, newBoxId, roundMatchChoice, savedBoxes, validBoxes, type MatchSelectionBox } from "./matchSelectionBoxes.ts";
import { validSetup } from "./savedTripSetup.ts";

const box = (extra: Partial<MatchSelectionBox> = {}): MatchSelectionBox => ({ id: "b1", method: "Match Draft", draftType: "Response", rounds: ["0-0", "1-0"], date: "2027-04-20", time: "18:00", ...extra });

test("boxes: a round can only be in one box, and Manual has no pick type", () => {
  assert.equal(validBoxes([box()]), true);
  assert.equal(validBoxes([box(), box({ id: "b2", rounds: ["1-0"] })]), false);
  assert.equal(validBoxes([box(), box({ id: "b1", rounds: ["2-0"] })]), false);
  assert.equal(validBoxes([box({ method: "Manual", draftType: "Ranks" })]), false);
  assert.equal(validBoxes([box({ method: "Manual", draftType: null })]), true);
  assert.equal(validBoxes([box({ draftType: null })]), false);
  assert.equal(validBoxes([box({ rounds: [] })]), false);
  assert.equal(validBoxes([box({ firstTeam: 1 })]), true);
  assert.equal(validBoxes([box({ responseMinutes: 0 })]), false);
});

test("boxes: saved trip setup accepts boxes and the server's started list", () => {
  assert.equal(validSetup({ matchSelectionBoxes: [box()] }), true);
  assert.equal(validSetup({ matchSelectionBoxes: [box(), box({ id: "b2" })] }), false);
  assert.equal(validSetup({ startedMatchBoxes: { b1: { rounds: ["0-0"], type: "Response" } } }), true);
  assert.equal(validSetup({ startedMatchBoxes: { b1: { rounds: ["bad"], type: "Response" } } }), false);
});

test("roundMatchChoice: boxes are the only source once saved", () => {
  const setup = { matchSelectionBoxes: [box({ firstTeam: 1, putForwardMinutes: 4 })], allRoundsMatch: { method: "Manual" } };
  assert.deepEqual(roundMatchChoice(setup, "1-0"), { method: "Match Draft", draftType: "Response", date: "2027-04-20", time: "18:00", rankMinutes: undefined, putForwardMinutes: 4, responseMinutes: undefined, box: "b1", firstTeam: 1 });
  assert.equal(roundMatchChoice(setup, "2-0").method, null);
  assert.equal(anyMatchChoice({ matchSelectionBoxes: [] }), false);
  assert.equal(anyMatchChoice(setup), true);
});

test("roundMatchChoice: old settings keep the old precedence (own date over the all-rounds date)", () => {
  const all = { allRoundsMatch: { method: "Match Draft", draftType: "Ranks", date: "2027-04-20", time: "18:00" }, matchSelections: { "0-1": { date: "2027-04-21", time: "", method: "Manual" } } };
  assert.equal(roundMatchChoice(all, "0-1").method, "Match Draft");
  assert.equal(roundMatchChoice(all, "0-1").date, "2027-04-21");
  assert.equal(roundMatchChoice(all, "0-1").time, "18:00");
  const per = { matchPerRound: true, matchSelections: { "0-0": { method: "Manual", date: "", time: "" } } };
  assert.equal(roundMatchChoice(per, "0-0").method, "Manual");
  assert.equal(roundMatchChoice(per, "1-0").method, null);
  assert.equal(anyMatchChoice(per), true);
  assert.equal(anyMatchChoice({}), false);
});

test("boxesFromLegacy: all rounds = one box; per round = one box per chosen round", () => {
  const all = { allRoundsMatch: { method: "Match Draft", draftType: "Ranks", date: "2027-04-20", time: "18:00", rankMinutes: 7 } };
  assert.deepEqual(boxesFromLegacy(all, ["0-0", "1-0"]), [{ id: "b1", method: "Match Draft", draftType: "Ranks", rounds: ["0-0", "1-0"], date: "2027-04-20", time: "18:00", rankMinutes: 7 }]);
  const per = { matchPerRound: true, matchSelections: { "0-0": { method: "Manual", date: "", time: "" }, "1-0": { method: "Match Draft", draftType: "Response", date: "2027-04-21", time: "09:00" } } };
  const boxes = boxesFromLegacy(per, ["0-0", "1-0", "2-0"]);
  assert.deepEqual(boxes.map(b => [b.id, b.method, b.draftType, b.rounds]), [["b1", "Manual", null, ["0-0"]], ["b2", "Match Draft", "Response", ["1-0"]]]);
  assert.equal(validBoxes(boxes), true);
  assert.deepEqual(boxesFromLegacy({}, ["0-0"]), []);
  assert.equal(newBoxId(boxes), "b3");
});

// Round Robin removed as a method (2026-12-06 mock-selection spec): old saved data still reads, its rounds just have no method.
test("savedBoxes drops Round Robin boxes but keeps the rest", () => {
  const setup = { matchSelectionBoxes: [
    { id: "b1", method: "Round Robin", draftType: null, rounds: ["1-0"], date: "", time: "" },
    { id: "b2", method: "Manual", draftType: null, rounds: ["1-1"], date: "", time: "" },
  ] };
  assert.deepEqual(savedBoxes(setup)?.map(b => b.id), ["b2"]);
  assert.equal(roundMatchChoice(setup, "1-0").method, null);
  assert.equal(roundMatchChoice(setup, "1-1").box, "b2");
});

test("legacy Round Robin choice reads as no method", () => {
  const all = { matchPerRound: false, allRoundsMatch: { method: "Round Robin" } };
  assert.equal(roundMatchChoice(all, "1-0").method, null);
  assert.equal(anyMatchChoice(all), false);
  assert.deepEqual(boxesFromLegacy(all, ["1-0"]), []);
  const per = { matchPerRound: true, matchSelections: { "1-0": { method: "Round Robin" } } };
  assert.equal(roundMatchChoice(per, "1-0").method, null);
  assert.equal(anyMatchChoice(per), false);
  assert.deepEqual(boxesFromLegacy(per, ["1-0"]), []);
});
