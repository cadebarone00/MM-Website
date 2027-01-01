import { test } from "node:test";
import assert from "node:assert/strict";
import type { SavedGolfTrip } from "../golfTripCreate.ts";
import type { TripSetupSnapshot } from "../savedTripSetup.ts";
import { tripSchedule } from "../tripScheduleView.ts";
import { tripFlow } from "../tripFlow.ts";
import type { SeatLoad } from "./finished.ts";
import { flowFacts, roundDetail } from "./flow.ts";

const S = "2027-01-06T20:00:00Z";
const ROUNDS = [{ roundNumber: 1, dayNumber: 1, playDate: "2027-01-06", courseName: "Stadium" }, { roundNumber: 2, dayNumber: 2, playDate: "2027-01-07", courseName: "Dunes" }];
const MEMBERS = [{ profileId: "a", displayName: "Ann" }, { profileId: "b", displayName: "Bo" }];
const saved = (withdrawals?: { profileId: string; round: number }[]) =>
  ({ trip: { id: "t", start_date: "2027-01-06", end_date: "2027-01-07", includes_tournament: "yes" }, rounds: ROUNDS, members: MEMBERS, ...(withdrawals ? { withdrawals } : {}) }) as unknown as SavedGolfTrip;
const setup = (values: Record<string, unknown> = {}) =>
  ({ values, revision: 1, available: true, basis: { startDate: "2027-01-06", endDate: "2027-01-07", rounds: ROUNDS } }) as unknown as TripSetupSnapshot;
const slots = tripSchedule({}, setup().basis).slots;
const slot = (round: number) => slots.find((s) => s.number === round)!;
const seat = (round: number, id: string, over: Partial<SeatLoad> = {}): SeatLoad => ({ round, id, submittedAt: null, ...over });

test("the trip's golf days, rounds and players become the flow's facts", () => {
  const facts = flowFacts(saved(), setup({ compStarted: true, daysStarted: { [String(slot(1).day)]: true } }),
    [seat(1, "a", { submittedAt: S }), seat(1, "b", { startedAt: S }), seat(2, "a")], new Set([1]),
    new Map([[1, roundDetail([{ scoredProfileId: "a", enteredByProfileId: "a", hole: 1, strokes: 4 }, { scoredProfileId: "a", enteredByProfileId: "a", hole: 2, strokes: 5 }, { scoredProfileId: "b", enteredByProfileId: "b", hole: 1, strokes: 6 }])]]));
  assert.deepEqual(facts.comp, { has: true, started: true, ended: false });
  assert.equal(facts.days.length, 2);
  const [one, two] = facts.days;
  assert.deepEqual([one.started, one.ended, two.started], [true, false, false]);
  assert.deepEqual(one.rounds[0].players, [
    { id: "a", name: "Ann", state: "submitted", thru: null, score: 9 },
    { id: "b", name: "Bo", state: "live", thru: 1, score: null },
  ]);
  assert.deepEqual(two.rounds[0].players, [{ id: "a", name: "Ann", state: "notStarted", thru: null, score: null }]);
  assert.equal(one.rounds[0].turnedOn, true);
  assert.equal(one.rounds[0].ended, false);
  assert.equal(one.rounds[0].slotKey, slot(1).key);
});

test("a round is ended only once every card is in AND the organizer ended it", () => {
  const both = [seat(1, "a", { submittedAt: S }), seat(1, "b", { submittedAt: S })];
  assert.equal(flowFacts(saved(), setup(), both, new Set([1])).days[0].rounds[0].ended, false);
  assert.equal(flowFacts(saved(), setup({ roundsFinal: { [slot(1).key]: true } }), both, new Set([1])).days[0].rounds[0].ended, true);
  assert.equal(flowFacts(saved(), setup({ roundsFinal: { [slot(1).key]: true } }), [seat(1, "a", { submittedAt: S }), seat(1, "b")], new Set([1])).days[0].rounds[0].ended, false);
});

test("a withdrawn player is not in the round, so it never waits for them", () => {
  const facts = flowFacts(saved([{ profileId: "b", round: 1 }]), setup({ compStarted: true, daysStarted: { [String(slot(1).day)]: true } }), [seat(1, "a", { submittedAt: S }), seat(1, "b")], new Set([1]));
  assert.deepEqual(facts.days[0].rounds[0].players.map((p) => p.name), ["Ann"]);
  assert.equal(tripFlow(facts).days[0].rounds[0].end.allowed, true);
});

test("a day with a round already on counts as started (a trip under way before Start Day existed)", () => {
  assert.equal(flowFacts(saved(), setup(), [seat(1, "a")], new Set([1])).days[0].started, true);
  assert.equal(flowFacts(saved(), setup(), [seat(1, "a")], new Set()).days[0].started, false);
});

test("a day's end is only ever the organizer's own flip", () => {
  const both = [seat(1, "a", { submittedAt: S }), seat(1, "b", { submittedAt: S })];
  const values = { roundsFinal: { [slot(1).key]: true } };
  assert.equal(flowFacts(saved(), setup(values), both, new Set([1])).days[0].ended, false);
  assert.equal(flowFacts(saved(), setup({ ...values, daysEnded: { [String(slot(1).day)]: true } }), both, new Set([1])).days[0].ended, true);
});

test("holes through and score: a player's own entry wins over their attester's; a hole with no strokes does not count", () => {
  const detail = roundDetail([
    { scoredProfileId: "a", enteredByProfileId: "b", hole: 1, strokes: 5 },
    { scoredProfileId: "a", enteredByProfileId: "a", hole: 1, strokes: 4 },
    { scoredProfileId: "a", enteredByProfileId: "b", hole: 2, strokes: 6 },
    { scoredProfileId: "a", enteredByProfileId: "a", hole: 3, strokes: null },
  ]);
  assert.deepEqual(detail.get("a"), { thru: 2, score: 10 });
  assert.equal(detail.get("b"), undefined);
});
