import { test } from "node:test";
import assert from "node:assert/strict";
import { anyMatchChoice, boxesFromLegacy, matchSelectionLockError, newBoxId, roundMatchChoice, runningBoxIds, savedBoxes, validBoxes, type MatchSelectionBox } from "./matchSelectionBoxes.ts";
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
  // Timer switch (owner 2026-12-09): on / off, missing = on.
  assert.equal(validBoxes([box({ timer: false })]), true);
  assert.equal(validBoxes([box({ timer: "no" as never })]), false);
  assert.equal(roundMatchChoice({ matchSelectionBoxes: [box({ timer: false })] }, "0-0").timer, false);
  assert.equal(roundMatchChoice({ matchSelectionBoxes: [box()] }, "0-0").timer, true);
});

test("boxes: saved trip setup accepts boxes and the server's started list", () => {
  assert.equal(validSetup({ matchSelectionBoxes: [box()] }), true);
  assert.equal(validSetup({ matchSelectionBoxes: [box(), box({ id: "b2" })] }), false);
  assert.equal(validSetup({ startedMatchBoxes: { b1: { rounds: ["0-0"], type: "Response" } } }), true);
  assert.equal(validSetup({ startedMatchBoxes: { b1: { rounds: ["bad"], type: "Response" } } }), false);
});

test("roundMatchChoice: boxes are the only source once saved", () => {
  const setup = { matchSelectionBoxes: [box({ firstTeam: 1, putForwardMinutes: 4 })], allRoundsMatch: { method: "Manual" } };
  assert.deepEqual(roundMatchChoice(setup, "1-0"), { method: "Match Draft", draftType: "Response", date: "2027-04-20", time: "18:00", rankMinutes: undefined, putForwardMinutes: 4, responseMinutes: undefined, box: "b1", firstTeam: 1, timer: true });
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

// ── Hardening (owner 2026-12-09) ──────────────────────────────────────────────

const startedSetup = (extra: Record<string, unknown> = {}) => ({
  matchSelectionBoxes: [box({ firstTeam: 0 }), box({ id: "b2", rounds: ["2-0"] })],
  startedMatchBoxes: { b1: { rounds: ["0-0", "1-0"], type: "Response" } },
  submittedTeams: [[0, 1], [2, 3]],
  ...extra,
});

test("runningBoxIds: started and not every round confirmed", () => {
  assert.deepEqual(runningBoxIds(startedSetup()), ["b1"]);
  assert.deepEqual(runningBoxIds(startedSetup({ completedMatchDrafts: ["0-0"] })), ["b1"]);
  assert.deepEqual(runningBoxIds(startedSetup({ completedMatchDrafts: ["0-0", "1-0"] })), []);
  assert.deepEqual(runningBoxIds({}), []);
});

test("matchSelectionLockError: a started box keeps its rounds, method, type and first team, and can't be deleted", () => {
  const before = startedSetup();
  assert.match(matchSelectionLockError(before, { ...before, teamNames: ["New", "Names"] }) ?? "", /teams are locked/);
  assert.match(matchSelectionLockError(before, { ...before, teamColors: ["green", "white"] }) ?? "", /teams are locked/);
  assert.match(matchSelectionLockError({ ...before, teamsSaved: true }, { ...before, teamsSaved: false }) ?? "", /teams are locked/);
  const withB1 = (patch: Partial<MatchSelectionBox>) => ({ ...before, matchSelectionBoxes: [box({ firstTeam: 0, ...patch }), box({ id: "b2", rounds: ["2-0"] })] });
  assert.equal(matchSelectionLockError(before, before), null);
  // Day, time and timers can still change.
  assert.equal(matchSelectionLockError(before, withB1({ date: "2027-04-21", time: "19:00", responseMinutes: 5 })), null);
  // Same rounds in another order is fine.
  assert.equal(matchSelectionLockError(before, withB1({ rounds: ["1-0", "0-0"] })), null);
  assert.match(matchSelectionLockError(before, withB1({ rounds: ["0-0"] })) ?? "", /locked/);
  assert.match(matchSelectionLockError(before, withB1({ draftType: "Ranks" })) ?? "", /locked/);
  assert.match(matchSelectionLockError(before, withB1({ method: "Manual", draftType: null })) ?? "", /locked/);
  assert.match(matchSelectionLockError(before, withB1({ firstTeam: 1 })) ?? "", /locked/);
  assert.match(matchSelectionLockError(before, { ...before, matchSelectionBoxes: [box({ id: "b2", rounds: ["2-0"] })] }) ?? "", /can't be deleted/);
  // The phone can't unlock it by sending its own startedMatchBoxes: the saved one is what counts.
  assert.match(matchSelectionLockError(before, { ...withB1({ draftType: "Ranks" }), startedMatchBoxes: {} }) ?? "", /locked/);
  // A box that hasn't started (b2) can change or go.
  assert.equal(matchSelectionLockError(before, { ...before, matchSelectionBoxes: [box({ firstTeam: 0 })] }), null);
});

test("matchSelectionLockError: teams are locked while a box runs, free once it's confirmed or reset", () => {
  const before = startedSetup();
  assert.match(matchSelectionLockError(before, { ...before, submittedTeams: [[0, 2], [1, 3]] }) ?? "", /teams are locked/);
  const confirmed = startedSetup({ completedMatchDrafts: ["0-0", "1-0"] });
  assert.equal(matchSelectionLockError(confirmed, { ...confirmed, submittedTeams: [[0, 2], [1, 3]] }), null);
  const reset = startedSetup({ startedMatchBoxes: {} });
  assert.equal(matchSelectionLockError(reset, { ...reset, submittedTeams: [[0, 2], [1, 3]] }), null);
});

import { groupingOf, putBox, regroupBoxes, setGroups } from "./matchSelectionBoxes";
const D = { method: "Match Draft" as const, draftType: "Response" as const, date: "", time: "" };
const bx = (id: string, rounds: string[], extra = {}) => ({ ...D, id, rounds, ...extra });

test("Pick Matches: reads the grouping from the boxes", () => {
  const open = ["r1", "r2", "r3", "r4"];
  assert.equal(groupingOf([], open), "one");
  assert.equal(groupingOf([bx("b1", open)], open), "all");
  assert.equal(groupingOf([bx("b1", ["r1", "r2"]), bx("b2", ["r3", "r4"])], open), "two");
  assert.equal(groupingOf([bx("b1", ["r1", "r3"])], open), "custom");
  assert.equal(groupingOf([bx("b1", ["r1", "r2", "r3"])], open), "custom");
});

test("Pick Matches: regroups open rounds, keeps settings and locked boxes", () => {
  const started = bx("b9", ["r0"], { date: "2026-12-01" });
  const old = bx("b1", ["r1", "r2", "r3"], { date: "2026-12-20", time: "19:00" });
  const two = regroupBoxes([started, old], ["r1", "r2", "r3"], "two", D);
  assert.deepEqual(two.map(b => b.rounds), [["r0"], ["r1", "r2"], ["r3"]]);
  assert.equal(two[1].date, "2026-12-20");
  assert.equal(new Set(two.map(b => b.id)).size, 3);
  assert.deepEqual(regroupBoxes(two, ["r1", "r2", "r3"], "all", D).map(b => b.rounds), [["r0"], ["r1", "r2", "r3"]]);
});

test("Pick Matches: ticking a round pulls it out of its old box", () => {
  const list = [bx("b1", ["r1"]), bx("b2", ["r2", "r3"])];
  const moved = putBox(list, bx("b1", ["r1", "r2"]));
  assert.deepEqual(moved.map(b => [b.id, b.rounds]), [["b1", ["r1", "r2"]], ["b2", ["r3"]]]);
  assert.deepEqual(putBox(moved, bx("b1", ["r1", "r2", "r3"])).map(b => b.id), ["b1"]);
});

test("Pick Matches: custom groups", () => {
  const out = setGroups([bx("b1", ["r1", "r2", "r3"])], [["r1", "r3"], ["r2"]], D);
  assert.deepEqual(out.map(b => b.rounds), [["r1", "r3"], ["r2"]]);
  assert.equal(groupingOf(out, ["r1", "r2", "r3"]), "custom");
});
