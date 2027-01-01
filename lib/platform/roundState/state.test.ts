import { test } from "node:test";
import assert from "node:assert/strict";
import { competitionComplete, competitionFinal, dayFinished, finishStep, liveRound, myRound, roundOfficial, playersIn, roundFinished, roundStarted, roundsComplete, roundsOn, tripPast, waitingOn,
  type RoundFacts, type SeatFacts, type TripFacts } from "./state.ts";

const STAMP = "2027-01-06T15:00:00Z";
const seat = (id: string, started = false, submitted = false): SeatFacts => ({ id, startedAt: started ? STAMP : null, submittedAt: submitted ? STAMP : null });
const trip = (rounds: RoundFacts[], over: Partial<TripFacts> = {}): TripFacts => ({ rounds, withdrawn: {}, competitionEndedAt: null, endDate: "2027-01-07", ...over });

const oneOut = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, true), seat("b")] }]);
const withDeleted = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, true)] }, { number: 2, date: "2027-01-06", deleted: true, seats: [seat("a")] }]);
const twoADay = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, true)] }, { number: 2, date: "2027-01-06", seats: [seat("a", true, false)] }]);

test("a sit-out is never waited on", () => {
  const t = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, true), seat("b", true, true)] }]); // "c" has no seat
  assert.equal(roundFinished(t, 1), true);
});

test("a seated no-show is waited on", () => {
  assert.equal(roundFinished(oneOut, 1), false);
  assert.deepEqual(waitingOn(oneOut, 1), ["b"]);
});

test("marking them withdrawn in that round finishes it", () => {
  assert.equal(roundFinished({ ...oneOut, withdrawn: { b: 1 } }, 1), true);
});

test("a withdrawn player's later card is never waited on", () => {
  const t = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, true), seat("b", true, true)] },
    { number: 2, date: "2027-01-07", seats: [seat("a", true, true), seat("b", true, false)] }], { withdrawn: { b: 2 } });
  assert.equal(roundFinished(t, 2), true);
  assert.deepEqual(playersIn(t, 1).map((s) => s.id), ["a", "b"]); // still in the round before they withdrew
  assert.deepEqual(playersIn(t, 2).map((s) => s.id), ["a"]);
});

test("holes in but not submitted is not finished", () => {
  assert.equal(roundFinished(trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, false)] }]), 1), false);
});

test("ended early finishes a round with cards out, and nobody is waited on", () => {
  const t = trip([{ number: 1, date: "2027-01-06", endedEarly: true, seats: [seat("a", true, false)] }]);
  assert.equal(roundFinished(t, 1), true);
  assert.deepEqual(waitingOn(t, 1), []);
});

test("no groups yet: not started, not finished", () => {
  const t = trip([{ number: 1, date: "2027-01-06", seats: [] }]);
  assert.equal(roundStarted(t, 1), false);
  assert.equal(roundFinished(t, 1), false);
});

test("a submitted card counts as started", () => {
  const t = trip([{ number: 1, date: "2027-01-06", seats: [{ id: "a", startedAt: null, submittedAt: STAMP }, seat("b")] }]);
  assert.equal(roundStarted(t, 1), true);
});

test("every seat withdrawn: not finished until ended early", () => {
  const t = trip([{ number: 1, date: "2027-01-06", seats: [seat("a")] }], { withdrawn: { a: 1 } });
  assert.equal(roundFinished(t, 1), false);
  assert.equal(roundFinished({ ...t, rounds: [{ ...t.rounds[0], endedEarly: true }] }, 1), true);
});

test("a deleted round is skipped by everything", () => {
  assert.equal(dayFinished(withDeleted, "2027-01-06"), true);
  assert.equal(roundsComplete(withDeleted), true);
  assert.equal(roundFinished(withDeleted, 2), false);
  assert.deepEqual(playersIn(withDeleted, 2), []);
});

test("an unknown round is nothing", () => {
  assert.equal(roundFinished(oneOut, 9), false);
  assert.equal(roundStarted(oneOut, 9), false);
  assert.deepEqual(waitingOn(oneOut, 9), []);
});

test("two rounds in a day: the day waits for both", () => {
  assert.equal(dayFinished(twoADay, "2027-01-06"), false);
  assert.equal(liveRound(twoADay), 2);
  assert.equal(myRound(twoADay, "2027-01-06", "a"), 2);
});

test("a day with no rounds is not finished", () => {
  assert.equal(dayFinished(twoADay, "2027-01-09"), false);
});

test("liveRound is null before anything starts and after everything finishes", () => {
  assert.equal(liveRound(trip([{ number: 1, date: "2027-01-06", seats: [seat("a")] }])), null);
  assert.equal(liveRound(withDeleted), null);
});

test("myRound: all done stays on the last one; not in any is null", () => {
  assert.equal(myRound(withDeleted, "2027-01-06", "a"), 1);
  assert.equal(myRound(withDeleted, "2027-01-06", "zzz"), null);
});

test("myRound: the morning card still out keeps me on the morning round", () => {
  const t = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, false)] }, { number: 2, date: "2027-01-06", seats: [seat("a")] }]);
  assert.equal(myRound(t, "2027-01-06", "a"), 1);
});

test("a round added after the competition was ended: rounds complete flips back, the competition stays final", () => {
  const ended = { ...withDeleted, competitionEndedAt: "2027-01-06T23:00:00Z" };
  const added = { ...ended, rounds: [...ended.rounds, { number: 3, date: "2027-01-07", seats: [seat("a")] }] };
  assert.equal(roundsComplete(ended), true);
  assert.equal(roundsComplete(added), false);
  assert.equal(competitionFinal(added), true);
});

test("trip past is by date only, never by results", () => {
  assert.equal(tripPast(oneOut, "2027-01-07"), false);
  assert.equal(tripPast(oneOut, "2027-01-08"), true);
  assert.equal(competitionFinal(oneOut), false);
  assert.equal(tripPast({ ...oneOut, endDate: null }, "2099-01-01"), false);
});

test("a trip with no rounds is not complete", () => {
  assert.equal(roundsComplete(trip([])), false);
});

// Final review additions (2026-12-30).
test("a player who withdrew in an EARLIER round is not waited on in a later one", () => {
  const t = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, true)] },
    { number: 2, date: "2027-01-07", seats: [seat("a", true, true), seat("b", true, false)] }], { withdrawn: { b: 1 } });
  assert.equal(roundFinished(t, 2), true);
  assert.deepEqual(waitingOn(t, 2), []);
});

test("myRound: a morning card reopened for a correction never pulls me out of an afternoon round I've started", () => {
  const t = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, false)] }, { number: 2, date: "2027-01-06", seats: [seat("a", true, false)] }]);
  assert.equal(myRound(t, "2027-01-06", "a"), 2);
});

test("myRound: a withdrawn player who keeps playing still has a round", () => {
  const t = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, false), seat("b", true, true)] }], { withdrawn: { a: 1 } });
  assert.equal(myRound(t, "2027-01-06", "a"), 1);
  assert.equal(roundFinished(t, 1), true); // and the round never waits for them
});

test("myRound: both cards in stays on the day's last round; a round I'm not in is skipped once it's over", () => {
  const both = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, true)] }, { number: 2, date: "2027-01-06", seats: [seat("a", true, true)] }]);
  assert.equal(myRound(both, "2027-01-06", "a"), 2);
  const satOutMorning = trip([{ number: 1, date: "2027-01-06", seats: [seat("b", true, true)] }, { number: 2, date: "2027-01-06", seats: [seat("a"), seat("b")] }]);
  assert.equal(myRound(satOutMorning, "2027-01-06", "a"), 2);
});

test("rounds listed out of order are read in round order", () => {
  const t = trip([{ number: 2, date: "2027-01-06", seats: [seat("a", true, false)] }, { number: 1, date: "2027-01-06", seats: [seat("a", true, false)] }]);
  assert.equal(liveRound(t), 1); // two live rounds: the lowest
  assert.deepEqual(roundsOn(t, "2027-01-06").map((r) => r.number), [1, 2]);
});

test("a round whose scoring wasn't loaded has no answer: asking is an error, never a silent 'not finished'", () => {
  const t = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, true)] }, { number: 2, date: "2027-01-07", unknown: true, seats: [] }]);
  assert.equal(roundFinished(t, 1), true);
  assert.equal(dayFinished(t, "2027-01-06"), true);
  assert.throws(() => roundFinished(t, 2), /round 2/i);
  assert.throws(() => roundsComplete(t), /round 2/i);
  assert.throws(() => liveRound(t), /round 2/i);
  assert.throws(() => waitingOn(t, 2), /round 2/i);
});

test("the competition is complete when its own rounds are; a practice round outside it doesn't hold it up", () => {
  const t = trip([{ number: 1, date: "2027-01-06", seats: [seat("a", true, true)] }, { number: 2, date: "2027-01-07", inCompetition: false, seats: [seat("a", true, false)] }]);
  assert.equal(competitionComplete(t), true);
  assert.equal(roundsComplete(t), false);
  assert.equal(competitionComplete(trip([{ number: 1, date: "2027-01-06", inCompetition: false, seats: [seat("a", true, true)] }])), false); // no competition rounds
  assert.equal(competitionComplete(oneOut), false);
});

// Finish Round (owner 2026-12-31): the organizer makes a round official; the button's label follows the schedule.
const done = (number: number, date: string, official = false): RoundFacts => ({ number, date, ...(official ? { official: true } : {}), seats: [seat("a", true, true)] });

test("official = the cards are in AND the organizer finished it", () => {
  assert.equal(roundOfficial(trip([done(1, "2027-01-06")]), 1), false);
  assert.equal(roundOfficial(trip([done(1, "2027-01-06", true)]), 1), true);
  assert.equal(roundOfficial(trip([{ number: 1, date: "2027-01-06", official: true, seats: [seat("a", true, false)] }]), 1), false);
});

test("one round a day: Finish Round and Day, and the last one finishes the trip", () => {
  assert.equal(finishStep(trip([done(1, "2027-01-06"), done(2, "2027-01-07")]), 1), "day");
  assert.equal(finishStep(trip([done(1, "2027-01-06", true), done(2, "2027-01-07")]), 2), "trip");
});

test("two rounds a day: the morning is Finish Round, the afternoon is Finish Round and Day", () => {
  assert.equal(finishStep(trip([done(1, "2027-01-06"), done(2, "2027-01-06"), done(3, "2027-01-07")]), 1), "round");
  assert.equal(finishStep(trip([done(1, "2027-01-06", true), done(2, "2027-01-06"), done(3, "2027-01-07")]), 2), "day");
});

test("a round added after the last one: the old last round no longer finishes the trip", () => {
  assert.equal(finishStep(trip([done(1, "2027-01-06", true), done(2, "2027-01-07")]), 2), "trip");
  assert.equal(finishStep(trip([done(1, "2027-01-06", true), done(2, "2027-01-07"), { number: 3, date: "2027-01-08", seats: [] }]), 2), "day");
});

test("a round taken away: the round before it finishes the trip", () => {
  assert.equal(finishStep(trip([done(1, "2027-01-06", true), done(2, "2027-01-07"), { number: 3, date: "2027-01-08", deleted: true, seats: [] }]), 2), "trip");
});
