import { test } from "node:test";
import assert from "node:assert/strict";
import type { SavedGolfTrip } from "../golfTripCreate.ts";
import type { TripSetupSnapshot } from "../savedTripSetup.ts";
import type { TripRoundScoring } from "../tripScoring.ts";
import { tripSchedule } from "../tripScheduleView.ts";
import { tripFacts } from "./fromTrip.ts";
import { playerStarted, roundFinished, roundStarted } from "./state.ts";

const STAMP = "2027-01-06T15:00:00Z";
const ROUNDS = [{ roundNumber: 1, dayNumber: 1, playDate: "2027-01-06", courseName: "Stadium" }, { roundNumber: 2, dayNumber: 2, playDate: "2027-01-07", courseName: "Dunes" }];
const saved = (over: Record<string, unknown> = {}, withdrawals?: { profileId: string; round: number }[]) =>
  ({ trip: { id: "t", start_date: "2027-01-06", end_date: "2027-01-07", ...over }, rounds: ROUNDS, members: [], ...(withdrawals ? { withdrawals } : {}) }) as unknown as SavedGolfTrip;
const setup = (values: Record<string, unknown> = {}) =>
  ({ values, revision: 1, available: true, basis: { startDate: "2027-01-06", endDate: "2027-01-07", rounds: ROUNDS } }) as unknown as TripSetupSnapshot;
type P = { profileId: string; submittedAt: string | null; startedAt?: string | null };
const scoring = (roundNumber: number, groups: { startedAt?: string | null; players: P[] }[]) =>
  ({ roundId: `r${roundNumber}`, roundNumber, entries: [], groups: groups.map((g, i) => ({ id: `g${i}`, groupNumber: i + 1, lockedAt: null, ...g })) }) as unknown as TripRoundScoring;

test("the schedule's rounds come through with their dates, and the trip's end date", () => {
  const facts = tripFacts(saved(), setup(), []);
  assert.deepEqual(facts.rounds.map((r) => [r.number, r.date, r.seats.length]), [[1, "2027-01-06", 0], [2, "2027-01-07", 0]]);
  assert.equal(facts.endDate, "2027-01-07");
  assert.equal(facts.competitionEndedAt, null);
  assert.deepEqual(facts.withdrawn, {});
});

test("seats and stamps come through; Start not pressed is not started", () => {
  const facts = tripFacts(saved(), setup(), [scoring(1, [{ startedAt: null, players: [{ profileId: "a", submittedAt: STAMP, startedAt: STAMP }, { profileId: "b", submittedAt: null, startedAt: null }] }])]);
  const [a, b] = facts.rounds[0].seats;
  assert.deepEqual([a.id, a.submittedAt, playerStarted(a)], ["a", STAMP, true]);
  assert.deepEqual([b.id, b.submittedAt, playerStarted(b)], ["b", null, false]);
  assert.equal(roundStarted(facts, 1), true);
  assert.equal(roundFinished(facts, 1), false);
});

test("my own Start not pressed but the group started counts as started (today's playerStarted rule)", () => {
  const facts = tripFacts(saved(), setup(), [scoring(1, [{ startedAt: STAMP, players: [{ profileId: "a", submittedAt: null, startedAt: null }] }])]);
  assert.equal(playerStarted(facts.rounds[0].seats[0]), true);
});

test("a database without per-player Start: the group's start counts", () => {
  const started = tripFacts(saved(), setup(), [scoring(1, [{ startedAt: STAMP, players: [{ profileId: "a", submittedAt: null }] }])]);
  const notYet = tripFacts(saved(), setup(), [scoring(1, [{ startedAt: null, players: [{ profileId: "a", submittedAt: null }] }])]);
  const oldDb = tripFacts(saved(), setup(), [scoring(1, [{ players: [{ profileId: "a", submittedAt: null }] }])]); // no Start round at all = treated as started
  assert.equal(playerStarted(started.rounds[0].seats[0]), true);
  assert.equal(playerStarted(notYet.rounds[0].seats[0]), false);
  assert.equal(playerStarted(oldDb.rounds[0].seats[0]), true);
});

test("players from every group of the round are seats", () => {
  const facts = tripFacts(saved(), setup(), [scoring(2, [{ startedAt: STAMP, players: [{ profileId: "a", submittedAt: STAMP }] }, { startedAt: STAMP, players: [{ profileId: "b", submittedAt: STAMP }] }])]);
  assert.deepEqual(facts.rounds[1].seats.map((s) => s.id), ["a", "b"]);
  assert.equal(roundFinished(facts, 2), true);
  assert.throws(() => roundFinished(facts, 1), /round 1/i); // not loaded = not known, never a silent "not finished"
});

test("withdrawals become the round they left the competition in", () => {
  const facts = tripFacts(saved({}, [{ profileId: "b", round: 2 }]), setup(), [scoring(2, [{ startedAt: STAMP, players: [{ profileId: "a", submittedAt: STAMP }, { profileId: "b", submittedAt: null }] }])]);
  assert.deepEqual(facts.withdrawn, { b: 2 });
  assert.equal(roundFinished(facts, 2), true);
});

test("a round the organizer ended early is marked", () => {
  const key = tripSchedule({}, setup().basis).slots.find((s) => s.number === 1)!.key;
  const facts = tripFacts(saved(), setup({ endedEarly: { [key]: true } }), [scoring(1, [{ startedAt: STAMP, players: [{ profileId: "a", submittedAt: null }] }])]);
  assert.equal(facts.rounds[0].endedEarly, true);
  assert.equal(facts.rounds[1].endedEarly, undefined);
  assert.equal(roundFinished(facts, 1), true);
});

test("the competition's end stamp is read when the trip has one", () => {
  assert.equal(tripFacts(saved({ competition_ended_at: "2027-01-07T23:00:00Z" }), setup(), []).competitionEndedAt, "2027-01-07T23:00:00Z");
  assert.equal(tripFacts(saved({ competition_ended_at: null }), setup(), []).competitionEndedAt, null);
});

test("a round with no groups yet is known (nothing has happened); a round that wasn't loaded is unknown", () => {
  const facts = tripFacts(saved(), setup(), [scoring(1, [])]);
  assert.equal(facts.rounds[0].unknown, undefined);
  assert.equal(roundFinished(facts, 1), false);
  assert.equal(facts.rounds[1].unknown, true);
});

test("a round switched out of the competition is marked", () => {
  const key = tripSchedule({}, setup().basis).slots.find((s) => s.number === 2)!.key;
  const facts = tripFacts(saved(), setup({ compRounds: { [key]: false } }), []);
  assert.equal(facts.rounds[1].inCompetition, false);
  assert.equal(facts.rounds[0].inCompetition, undefined);
});
