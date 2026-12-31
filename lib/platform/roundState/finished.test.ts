import { test } from "node:test";
import assert from "node:assert/strict";
import type { SavedGolfTrip } from "../golfTripCreate.ts";
import type { TripSetupSnapshot } from "../savedTripSetup.ts";
import { tripSchedule } from "../tripScheduleView.ts";
import { finishQueue, roundStamped, roundsFinished, type SeatLoad } from "./finished.ts";

const S = "2027-01-06T20:00:00Z";
const ROUNDS = [{ roundNumber: 1, dayNumber: 1, playDate: "2027-01-06", courseName: "Stadium" }, { roundNumber: 2, dayNumber: 2, playDate: "2027-01-07", courseName: "Dunes" }];
const MEMBERS = [{ profileId: "a", displayName: "Ann" }, { profileId: "b", displayName: "Bo" }];
const saved = (withdrawals?: { profileId: string; round: number }[]) =>
  ({ trip: { id: "t", start_date: "2027-01-06", end_date: "2027-01-07" }, rounds: ROUNDS, members: MEMBERS, ...(withdrawals ? { withdrawals } : {}) }) as unknown as SavedGolfTrip;
const setup = (values: Record<string, unknown> = {}) =>
  ({ values, revision: 1, available: true, basis: { startDate: "2027-01-06", endDate: "2027-01-07", rounds: ROUNDS } }) as unknown as TripSetupSnapshot;
const seat = (round: number, id: string, submitted: boolean, at = S): SeatLoad => ({ round, id, submittedAt: submitted ? at : null });
const keyOf = (round: number) => tripSchedule({}, setup().basis).slots.find((s) => s.number === round)!.key;
/** The organizer pressed Finish Round on these rounds. */
const finishedBy = (...rounds: number[]) => ({ roundsFinal: Object.fromEntries(rounds.map((r) => [keyOf(r), true])) });
const allIn = [seat(1, "a", true), seat(1, "b", true), seat(2, "a", false)];

test("every card in is not enough: the round is official only once the organizer finishes it", () => {
  assert.deepEqual(roundsFinished(saved(), setup(), allIn), [false, false]);
  assert.deepEqual(roundsFinished(saved(), setup(finishedBy(1)), allIn), [true, false]);
});

test("a round reopened by the organizer is not official again", () => {
  assert.deepEqual(roundsFinished(saved(), setup({ roundsFinal: { [keyOf(1)]: false } }), allIn), [false, false]);
});

test("the organizer's mark alone is not enough while a card is still out", () => {
  assert.deepEqual(roundsFinished(saved(), setup(finishedBy(1)), [seat(1, "a", true), seat(1, "b", false)]), [false, false]);
});

test("a round whose cards were all in before the rule existed stays official, so old trips keep their results", () => {
  const old = "2026-11-02T20:00:00Z";
  assert.deepEqual(roundsFinished(saved(), setup(), [seat(1, "a", true, old), seat(1, "b", true, old)]), [true, false]);
  assert.deepEqual(roundsFinished(saved(), setup(), [seat(1, "a", true, old), seat(1, "b", true)]), [false, false]);
});

test("a round nobody is seated in yet is not official (and is never an error)", () => {
  assert.deepEqual(roundsFinished(saved(), setup(finishedBy(1, 2)), []), [false, false]);
});

test("a sit-out has no seat, so the round is finished without them", () => {
  assert.deepEqual(roundsFinished(saved(), setup(finishedBy(1)), [seat(1, "a", true), seat(1, "b", true)]), [true, false]); // "c" plays round 2 only
});

test("a withdrawn player's open card never holds the round", () => {
  const seats = [seat(1, "a", true), seat(1, "b", false)];
  assert.deepEqual(roundsFinished(saved([{ profileId: "b", round: 1 }]), setup(finishedBy(1)), seats), [true, false]);
});

test("finished with a card still out (ended early) is official once the organizer finishes it", () => {
  assert.deepEqual(roundsFinished(saved(), setup({ endedEarly: { [keyOf(2)]: true } }), [seat(2, "a", false)]), [false, false]);
  assert.deepEqual(roundsFinished(saved(), setup({ endedEarly: { [keyOf(2)]: true }, ...finishedBy(2) }), [seat(2, "a", false)]), [false, true]);
});

test("seats for a round that isn't on the schedule are ignored", () => {
  assert.deepEqual(roundsFinished(saved(), setup(), [seat(9, "a", true)]), [false, false]);
});

test("the finish list: turned-on rounds the organizer has not finished, with who is still out", () => {
  const on = new Set([1, 2]);
  assert.deepEqual(finishQueue(saved(), setup(), allIn, on), [
    { roundNumber: 1, slotKey: keyOf(1), waiting: [], step: "day" },
    { roundNumber: 2, slotKey: keyOf(2), waiting: ["Ann"], step: "day" },
  ]);
  // Round 1 finished: only round 2 is left, and finishing it finishes the trip.
  assert.deepEqual(finishQueue(saved(), setup(finishedBy(1)), allIn, on), [{ roundNumber: 2, slotKey: keyOf(2), waiting: ["Ann"], step: "trip" }]);
});

test("the finish list leaves out a round that is not turned on or has nobody in it", () => {
  assert.deepEqual(finishQueue(saved(), setup(), allIn, new Set([1])).map((r) => r.roundNumber), [1]);
  assert.deepEqual(finishQueue(saved(), setup(), [], new Set([1, 2])), []);
});

test("marked finished but a card never closed: it stays in the list so Finish can be pressed again", () => {
  const stuck = setup({ endedEarly: { [keyOf(1)]: true }, ...finishedBy(1) });
  assert.deepEqual(finishQueue(saved(), stuck, [seat(1, "a", true), seat(1, "b", false)], new Set([1])).map((r) => [r.roundNumber, r.waiting]), [[1, ["Bo"]]]);
});

test("roundStamped reads the organizer's mark by round number", () => {
  assert.equal(roundStamped(finishedBy(2), setup().basis, 2), true);
  assert.equal(roundStamped(finishedBy(2), setup().basis, 1), false);
  assert.equal(roundStamped({}, setup().basis, 9), false);
});
