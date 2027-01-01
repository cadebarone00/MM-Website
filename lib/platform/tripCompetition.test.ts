import { test } from "node:test";
import assert from "node:assert/strict";
import { compButton, tripHasCompetition, type CompState } from "./tripCompetition.ts";

const state = (over: Partial<CompState> = {}): CompState => ({ has: true, started: false, complete: false, ended: false, ...over });

test("a trip has a competition when it was made with one and a Team or Individual type is set", () => {
  assert.equal(tripHasCompetition("yes", { localCompetitionType: { team: "2 Teams", individual: null } }), true);
  assert.equal(tripHasCompetition("yes", { localCompetitionType: { team: null, individual: "Stroke Play" } }), true);
  assert.equal(tripHasCompetition("yes", { localCompetitionType: { team: null, individual: null } }), false);
  assert.equal(tripHasCompetition("yes", {}), true); // nothing saved yet: the trip's own answer stands
  assert.equal(tripHasCompetition("no", { localCompetitionType: { team: "2 Teams", individual: null } }), false);
});

test("the organizer's row, in order: Start Trip Comp, then the rounds, then End Trip Comp, then nothing", () => {
  assert.equal(compButton(state()), "start");
  assert.equal(compButton(state({ started: true })), null, "started: the rounds' own Turn On / End buttons");
  assert.equal(compButton(state({ started: true, complete: true })), "end");
  assert.equal(compButton(state({ started: true, complete: true, ended: true })), null);
});

test("a trip with no competition has neither button; an unknown state shows nothing", () => {
  assert.equal(compButton(state({ has: false })), null);
  assert.equal(compButton(null), null);
});

test("every round ended but the comp never started (a trip under way before this existed counts as started)", () => {
  assert.equal(compButton(state({ started: true, complete: true })), "end");
});

test("the competition lock starts at Start Trip Comp, before any round is turned on", async () => {
  const { compLocks } = await import("./competitionLock.ts");
  const basis = { startDate: "2027-01-06", endDate: "2027-01-07", rounds: [{ roundNumber: 1, dayNumber: 1, playDate: "2027-01-06", courseName: "Stadium" }] } as never;
  const values = { localCompetitionType: { team: "2 Teams", individual: "Stroke Play" } };
  assert.deepEqual(compLocks(values, basis, []), { team: false, individual: false });
  assert.deepEqual(compLocks({ ...values, compStarted: true }, basis, []), { team: true, individual: true });
});
