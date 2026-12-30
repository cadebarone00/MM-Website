import { test } from "node:test";
import assert from "node:assert/strict";
import type { SavedGolfTrip } from "../golfTripCreate.ts";
import type { TripSetupSnapshot } from "../savedTripSetup.ts";
import { tripSchedule } from "../tripScheduleView.ts";
import { roundsFinished, type SeatLoad } from "./finished.ts";

const S = "2027-01-06T20:00:00Z";
const ROUNDS = [{ roundNumber: 1, dayNumber: 1, playDate: "2027-01-06", courseName: "Stadium" }, { roundNumber: 2, dayNumber: 2, playDate: "2027-01-07", courseName: "Dunes" }];
const saved = (withdrawals?: { profileId: string; round: number }[]) =>
  ({ trip: { id: "t", start_date: "2027-01-06", end_date: "2027-01-07" }, rounds: ROUNDS, members: [], ...(withdrawals ? { withdrawals } : {}) }) as unknown as SavedGolfTrip;
const setup = (values: Record<string, unknown> = {}) =>
  ({ values, revision: 1, available: true, basis: { startDate: "2027-01-06", endDate: "2027-01-07", rounds: ROUNDS } }) as unknown as TripSetupSnapshot;
const seat = (round: number, id: string, submitted: boolean): SeatLoad => ({ round, id, submittedAt: submitted ? S : null });

test("one answer per scheduled round, in round order", () => {
  assert.deepEqual(roundsFinished(saved(), setup(), [seat(1, "a", true), seat(1, "b", true), seat(2, "a", false)]), [true, false]);
});

test("a round nobody is seated in yet is not finished (and is never an error)", () => {
  assert.deepEqual(roundsFinished(saved(), setup(), []), [false, false]);
});

test("a sit-out has no seat, so the round finishes without them", () => {
  assert.deepEqual(roundsFinished(saved(), setup(), [seat(1, "a", true), seat(1, "b", true)]), [true, false]); // "c" plays round 2 only
});

test("a withdrawn player's open card never holds the round", () => {
  const seats = [seat(1, "a", true), seat(1, "b", false)];
  assert.deepEqual(roundsFinished(saved(), setup(), seats), [false, false]);
  assert.deepEqual(roundsFinished(saved([{ profileId: "b", round: 1 }]), setup(), seats), [true, false]);
});

test("a round the organizer ended early is finished", () => {
  const key = tripSchedule({}, setup().basis).slots.find((s) => s.number === 2)!.key;
  assert.deepEqual(roundsFinished(saved(), setup({ endedEarly: { [key]: true } }), [seat(2, "a", false)]), [false, true]);
});

test("seats for a round that isn't on the schedule are ignored", () => {
  assert.deepEqual(roundsFinished(saved(), setup(), [seat(9, "a", true)]), [false, false]);
});
