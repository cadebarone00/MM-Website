import assert from "node:assert/strict";
import test from "node:test";
import { matchDraftRounds } from "./matchDraft";
import { plannedMatchBoxes } from "./plannedMatchBoxes";

const setup = { localCompetitionType: { team: "2 Teams" }, playerTotal: 8, teeTimes: { "0-0": ["08:00", "08:10"] } };
const rounds = [{ number: 1, date: "2027-04-01", course: "Course", format: "Singles" }];
test("configured singles show two empty match boxes per tee time before players join", () => {
  const boxes = plannedMatchBoxes(matchDraftRounds(setup, rounds, 0)[0]);
  assert.equal(boxes.length, 4);
  assert.deepEqual(boxes.map((b) => b.status), ["08:00", "08:00", "08:10", "08:10"].map((time) => ({ kind: "tee", time })));
  for (const box of boxes) {
    assert.deepEqual(box.left, { names: [], fallback: "TBD", score: "" });
    assert.equal(box.winPct, null);
    assert.equal(box.stats, null);
  }
});
test("fourball shows one box per tee time; completed and group selections produce no placeholders", () => {
  const round = matchDraftRounds(setup, [{ ...rounds[0], format: "Fourball" }], 0)[0];
  assert.equal(plannedMatchBoxes(round).length, 2);
  assert.equal(plannedMatchBoxes({ ...round, selected: true }).length, 0);
  assert.equal(plannedMatchBoxes({ ...round, groups: true }).length, 0);
  assert.equal(plannedMatchBoxes(undefined).length, 0);
});
