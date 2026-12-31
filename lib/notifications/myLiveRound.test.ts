/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { GOLF_MATCH_PREVIEW_SINGLES } from "@/lib/platform/golfTripPreviewFixture";
import type { HoleScoreEntry, TripRoundScoring } from "@/lib/platform/tripScoring";
import { pillStatus } from "./format.ts";
import { myLiveRound, pickLiveRound, startPromptDue, type MyLiveRoundInput } from "./myLiveRound.ts";
import { myTripRounds, tripPlaceIds } from "./reminders.ts";

// Round 2 of 4 is today (2027-04-23) at Canyon Ridge; I'm "A. Organizer" (profile p1), in a match vs J. Parker (p5).
const rounds = [
  { number: 1, date: "2027-04-22", course: "Desert Pines", teeAt: "2027-04-22T08:30" },
  { number: 2, date: "2027-04-23", course: "Canyon Ridge", teeAt: "2027-04-23T08:30" },
  { number: 3, date: "2027-04-24", course: "Mesa Links", teeAt: "2027-04-24T09:10" },
  { number: 4, date: "2027-04-25", course: "Palm Valley", teeAt: "2027-04-25T08:00" },
];
const entry = (scoredProfileId: string, hole: number, strokes: number | null = 4): HoleScoreEntry => ({
  scoredProfileId, enteredByProfileId: scoredProfileId, hole, strokes, putts: null, fairway: null, green: null,
  penaltyFairway: false, penaltyGreen: false, clientUpdatedAt: `2027-04-23T15:${String(hole).padStart(2, "0")}:00.000Z`, version: 1,
});
const sheet = (entries: HoleScoreEntry[] = [], submittedAt: (string | null)[] = [null, null], roundNumber = 2): TripRoundScoring => ({
  roundId: "r2", roundNumber, entries, groups: [
    { id: "g1", groupNumber: 1, lockedAt: null, players: [
      { profileId: "p1", displayName: "A. Organizer", playOrder: 1, side: null, attesterProfileId: "p5", submittedAt: submittedAt[0] },
      { profileId: "p5", displayName: "J. Parker", playOrder: 2, side: null, attesterProfileId: "p1", submittedAt: submittedAt[1] },
    ] },
    { id: "g2", groupNumber: 2, lockedAt: null, players: [
      { profileId: "p3", displayName: "M. Chen", playOrder: 3, side: null, attesterProfileId: "p4", submittedAt: null },
      { profileId: "p4", displayName: "D. Romero", playOrder: 4, side: null, attesterProfileId: "p3", submittedAt: null },
    ] },
  ],
});
// Trip-local clock is Chicago (UTC−5 in April): 08:30 local = 13:30Z.
const at = (local: string, over: Partial<MyLiveRoundInput> = {}): MyLiveRoundInput => ({
  tripId: "t1", tripName: "Desert Classic", meId: "p1", me: "A. Organizer", rounds, scoring: sheet(), startRound: false,
  match: GOLF_MATCH_PREVIEW_SINGLES, structure: { individual: true, team: true }, setup: {},
  now: new Date(Date.parse(`${local}:00Z`) + 5 * 3600000), nowLocal: local, ...over,
});

test("nothing more than 60 minutes before my tee time, or on a day with no round", () => {
  assert.equal(myLiveRound(at("2027-04-23T07:29")), null);
  assert.equal(myLiveRound(at("2027-04-26T08:00")), null);
  assert.equal(myLiveRound(at("2027-04-23T08:00", { me: null })), null);
});

test("pops up 60 minutes before my tee time with a countdown", () => {
  const found = myLiveRound(at("2027-04-23T07:30"))!;
  assert.equal(found.key, "t1:2");
  assert.equal(found.activity.state, "pre");
  assert.equal(found.activity.teeTime, "2027-04-23T08:30");
  assert.equal(found.activity.toPar, 0);
  assert.equal(found.activity.match?.status, "AS");
  assert.deepEqual(found.activity.match?.opponents, ["J. Parker"]);
  assert.deepEqual(pillStatus(found.activity, found.nowLocal), { kind: "countdown", minutes: "60m", clock: "8:30", tiny: "60m" });
});

test("goes live at my tee time, or earlier once my group saves a score", () => {
  assert.equal(myLiveRound(at("2027-04-23T08:30"))!.activity.state, "live");
  const early = myLiveRound(at("2027-04-23T08:10", { scoring: sheet([entry("p5", 1)]) }))!;
  assert.equal(early.activity.state, "live");
  assert.equal(early.activity.updatedAt, "2027-04-23T15:01:00.000Z");
  // Another group's score doesn't count, and neither does a cleared one.
  assert.equal(myLiveRound(at("2027-04-23T08:10", { scoring: sheet([entry("p3", 1), entry("p1", 1, null)]) }))!.activity.state, "pre");
});

test("live shows my score, thru, match and the teams", () => {
  const live = myLiveRound(at("2027-04-23T11:00", { scoring: sheet([entry("p1", 1)]) }))!.activity;
  assert.equal(live.toPar, -5); // gross and net both count: net shows, like the board (owner 2026-12-31; gross is −1)
  assert.equal(live.thru, 12);
  assert.equal(live.position, "4"); // my place on the net board (1st on gross)
  assert.equal(live.match?.status, "1 UP"); // a handicap round with no scoring set is "Both": the net standing decides (was the gross "2 UP" before 2026-12-30)
  assert.equal(live.teams?.mine.name, "Team Alex");
  assert.equal(live.leaderboard?.length, 8);
  assert.equal(live.course, "Canyon Ridge");
});

test("no tee time: no countdown, but it shows live once my group scores", () => {
  const noTee = rounds.map((r) => ({ ...r, teeAt: null }));
  assert.equal(myLiveRound(at("2027-04-23T08:00", { rounds: noTee })), null);
  assert.equal(myLiveRound(at("2027-04-23T08:00", { rounds: noTee, scoring: sheet([entry("p1", 1)]) }))!.activity.state, "live");
});

test("over when my whole group has submitted, with the next round; gone 60 minutes later", () => {
  const done = sheet([entry("p1", 18)], ["2027-04-23T18:00:00.000Z", "2027-04-23T18:20:00.000Z"]);
  const over = myLiveRound(at("2027-04-23T13:50", { scoring: done }))!.activity; // 18:50Z: 30 min after the last submit
  assert.equal(over.state, "over");
  assert.equal(over.teeTime, "2027-04-24T09:10");
  assert.equal(over.nextCourse, "Mesa Links");
  assert.equal(over.result, "W 1 UP"); // net, as above
  assert.equal(myLiveRound(at("2027-04-23T14:20", { scoring: done })), null); // 19:20Z: an hour after
  // Only one of us submitted: still live.
  assert.equal(myLiveRound(at("2027-04-23T13:50", { scoring: sheet([entry("p1", 18)], ["2027-04-23T18:00:00.000Z", null]) }))!.activity.state, "live");
});

test("the trip's last round ends as final", () => {
  const last = rounds.map((r) => (r.number === 2 ? r : { ...r, date: "2027-04-20" })).filter((r) => r.number <= 2);
  const done = sheet([], ["2027-04-23T18:00:00.000Z", "2027-04-23T18:00:00.000Z"]);
  assert.equal(myLiveRound(at("2027-04-23T13:10", { rounds: last, scoring: done }))!.activity.state, "final");
});

test("I'm not in any scoring group: nothing, even with a tee time", () => {
  assert.equal(myLiveRound(at("2027-04-23T08:30", { meId: "p9" })), null);
});

test("two rounds in one day: the afternoon one replaces the morning one once it pops up", () => {
  const twoToday = [...rounds.slice(0, 2), { number: 3, date: "2027-04-23", course: "Mesa Links", teeAt: "2027-04-23T14:00" }, rounds[3]];
  const morningDone = sheet([], ["2027-04-23T17:30:00.000Z", "2027-04-23T17:30:00.000Z"]); // 12:30 local
  assert.equal(myLiveRound(at("2027-04-23T12:50", { rounds: twoToday, scoring: morningDone }))!.activity.state, "over");
  const afternoon = myLiveRound(at("2027-04-23T13:10", { rounds: twoToday, scoring: morningDone }))!;
  assert.equal(afternoon.key, "t1:3");
  assert.equal(afternoon.activity.state, "pre");
  assert.equal(afternoon.activity.course, "Mesa Links");
});

test("two rounds in one day: my morning card is in and I've been moved to the afternoon round, so no countdown to the morning tee time", () => {
  const twoToday = [...rounds.slice(0, 2), { number: 3, date: "2027-04-23", course: "Mesa Links", teeAt: "2027-04-23T14:00" }, rounds[3]];
  // 12:20, the afternoon tee is 1 h 40 away: the server now sends the AFTERNOON round's sheet (nobody has started it).
  const afternoon = (): TripRoundScoring => { const s = sheet([], [null, null], 3); return { ...s, groups: s.groups.map((g) => ({ ...g, startedAt: null })) }; };
  const shown = myLiveRound(at("2027-04-23T12:20", { rounds: twoToday, scoring: afternoon(), startRound: true }))!;
  assert.equal(shown.key, "t1:3");
  assert.equal(shown.activity.state, "pre");
  assert.equal(shown.activity.teeTime, "2027-04-23T14:00");
  // Sitting out the afternoon (no seat in its groups): nothing, and still never the morning countdown.
  const notIn = afternoon();
  notIn.groups = notIn.groups.slice(1);
  assert.equal(myLiveRound(at("2027-04-23T12:20", { rounds: twoToday, scoring: notIn, startRound: true })), null);
  // Before the morning tee time nothing has changed: the morning countdown.
  assert.equal(myLiveRound(at("2027-04-23T08:00", { rounds: twoToday, scoring: { ...sheet(), groups: sheet().groups.map((g) => ({ ...g, startedAt: null })) }, startRound: true }))!.key, "t1:2");
});

test("pickLiveRound: live beats pre beats over, then the soonest tee time", () => {
  const live = myLiveRound(at("2027-04-23T09:00"))!;
  const pre = myLiveRound(at("2027-04-23T08:00"))!;
  assert.equal(pickLiveRound([pre, live]), live);
  assert.equal(pickLiveRound([]), null);
});

test("myTripRounds finds my group's tee time from the organizer's setup", () => {
  const basis = { startDate: "2027-04-23", endDate: "2027-04-23", rounds: [{ roundNumber: 1, dayNumber: 1, playDate: "2027-04-23", courseName: "Canyon Ridge" }] };
  const values = { dayCount: 1, teeTimes: { "0-0": ["08:30", "08:40"] }, teePlayers: { "0-0": { 0: [1], 1: [0] } } };
  const ids = tripPlaceIds([
    { profile_id: "p1", invitation_status: "accepted", role: "organizer" },
    { profile_id: "p2", invitation_status: "accepted", role: "member" },
    { profile_id: "p3", invitation_status: "pending", role: "member" },
  ]);
  assert.deepEqual(ids, ["p1", "p2", null]);
  const mine = myTripRounds(values, basis as never, ids, "p1");
  assert.equal(mine.length, 1);
  assert.equal(mine[0].teeAt, "2027-04-23T08:40");
  assert.equal(myTripRounds(values, basis as never, ids, "p9")[0].teeAt, null);
});

// Start round (supabase/golf_trip_start_round.sql installed): live only once my group has started.
const startedSheet = (startedAt: string | null, entries: HoleScoreEntry[] = []) => {
  const s = sheet(entries);
  return { ...s, groups: s.groups.map((g) => ({ ...g, startedAt: g.id === "g1" ? startedAt : null, startedBy: g.id === "g1" && startedAt ? "p5" : null })) };
};

test("Start round: the countdown stays up past the tee time until my group starts; then it's live", () => {
  const waiting = { startRound: true, scoring: startedSheet(null) };
  assert.equal(myLiveRound(at("2027-04-23T08:10", waiting))!.activity.state, "pre");
  assert.equal(myLiveRound(at("2027-04-23T08:50", waiting))!.activity.state, "pre", "tee time passed, not started");
  assert.equal(myLiveRound(at("2027-04-23T08:50", { startRound: true, scoring: null }))!.activity.state, "pre", "no groups yet");
  assert.equal(myLiveRound(at("2027-04-23T08:20", { startRound: true, scoring: startedSheet("2027-04-23T13:20:00.000Z") }))!.activity.state, "live");
  // No tee time: nothing until the group starts.
  const noTee = rounds.map((r) => ({ ...r, teeAt: null }));
  assert.equal(myLiveRound(at("2027-04-23T08:20", { ...waiting, rounds: noTee })), null);
  assert.equal(myLiveRound(at("2027-04-23T08:20", { startRound: true, rounds: noTee, scoring: startedSheet("2027-04-23T13:20:00.000Z") }))!.activity.state, "live");
});

test("Start round prompt: 5 minutes before my tee time until my group starts", () => {
  const input = (local: string, over: Partial<MyLiveRoundInput> = {}) => at(local, { startRound: true, scoring: startedSheet(null), ...over });
  assert.equal(startPromptDue(input("2027-04-23T08:24")), null, "6 minutes out");
  assert.deepEqual(startPromptDue(input("2027-04-23T08:25")), { tripId: "t1", round: 2, teeAt: "2027-04-23T08:30" });
  assert.ok(startPromptDue(input("2027-04-23T09:15")), "late, still not started");
  assert.ok(startPromptDue(input("2027-04-23T08:26", { scoring: null })), "no groups yet");
  assert.equal(startPromptDue(input("2027-04-23T08:26", { scoring: startedSheet("2027-04-23T13:25:00.000Z") })), null, "started");
  assert.equal(startPromptDue(input("2027-04-23T08:26", { meId: "p9" })), null, "not in a group");
  assert.equal(startPromptDue(input("2027-04-23T08:26", { startRound: false })), null, "Start round not installed");
  assert.equal(startPromptDue(input("2027-04-23T08:26", { rounds: rounds.map((r) => ({ ...r, teeAt: null })) })), null, "no tee time: start from the trip");
});

// Round Moments Step 3: Up next. After the morning round's 60 min Post Round, the afternoon round shows right away.
test("Up next: after Post Round, today's next round shows with its countdown even hours before its tee", () => {
  const twoToday = [...rounds.slice(0, 2), { number: 3, date: "2027-04-23", course: "Mesa Links", teeAt: "2027-04-23T16:30" }, rounds[3]];
  const morningDone = sheet([], ["2027-04-23T16:30:00.000Z", "2027-04-23T16:30:00.000Z"]); // 11:30 local
  assert.equal(myLiveRound(at("2027-04-23T12:00", { rounds: twoToday, scoring: morningDone }))!.activity.state, "over", "Post Round first");
  const next = myLiveRound(at("2027-04-23T12:40", { rounds: twoToday, scoring: morningDone }))!;
  assert.equal(next.key, "t1:3");
  assert.equal(next.activity.state, "pre");
  assert.deepEqual(pillStatus(next.activity, "2027-04-23T12:40"), { kind: "countdown", minutes: "3h 50m", clock: "4:30", tiny: "3h" });
  // No round later today: nothing after Post Round.
  assert.equal(myLiveRound(at("2027-04-23T12:40", { scoring: morningDone })), null);
});

test("the Maroon Masters trip's Live Activity uses its colors; every other trip is Balata", () => {
  const live = (tripCode: string | null) => myLiveRound(at("2027-04-23T08:30", { tripCode }))!.activity.look;
  assert.equal(live("6538AE5A"), "maroonMasters");
  assert.equal(live("ABCDEF12"), "balata");
  assert.equal(live(null), "balata");
  // Another year in the Maroon Masters folder (its own code isn't assigned): the server passes the folder's Mod.
  assert.equal(myLiveRound(at("2027-04-23T08:30", { tripCode: "ABCDEF12", mod: "maroon-masters" }))!.activity.look, "maroonMasters");
});

// Owner 2026-12-31: the drive to the trip's first round and the drive home from its last one.
test("the trip's first round pops up 2 hours before its tee time; later rounds keep 60 minutes", () => {
  const firstToday = rounds.map((r, i) => ({ ...r, date: `2027-04-${23 + i}`, teeAt: `2027-04-${23 + i}T08:30` }));
  assert.equal(myLiveRound(at("2027-04-23T06:29", { rounds: firstToday })), null, "121 minutes before");
  const early = myLiveRound(at("2027-04-23T06:30", { rounds: firstToday }))!;
  assert.equal(early.activity.state, "pre");
  assert.equal(early.key, "t1:1");
  // Round 2 (not the first): still 60 minutes.
  assert.equal(myLiveRound(at("2027-04-23T07:00")), null);
  assert.equal(myLiveRound(at("2027-04-23T07:30"))!.activity.state, "pre");
});

test("the trip's last round stays 2 hours after the last submit; earlier rounds keep 60 minutes", () => {
  const last = rounds.map((r) => (r.number === 2 ? r : { ...r, date: "2027-04-20" })).filter((r) => r.number <= 2);
  const done = sheet([], ["2027-04-23T18:00:00.000Z", "2027-04-23T18:00:00.000Z"]); // 13:00 local
  assert.equal(myLiveRound(at("2027-04-23T14:59", { rounds: last, scoring: done }))!.activity.state, "final");
  assert.equal(myLiveRound(at("2027-04-23T15:00", { rounds: last, scoring: done })), null);
  // Not the last round: gone after 60 minutes.
  assert.equal(myLiveRound(at("2027-04-23T14:00", { scoring: done })), null);
});

// Owner 2026-12-31: after the round the result is a fresh Live Activity with its own number (round + 31).
test("after the round: a different key and number from the round's own Live Activity", () => {
  const live = myLiveRound(at("2027-04-23T09:00", { scoring: sheet([entry("p1", 1)]) }))!;
  assert.equal(live.key, "t1:2");
  assert.equal(live.activity.activityNumber, undefined);
  const done = sheet([entry("p1", 18)], ["2027-04-23T18:00:00.000Z", "2027-04-23T18:20:00.000Z"]);
  const over = myLiveRound(at("2027-04-23T13:50", { scoring: done }))!;
  assert.equal(over.activity.state, "over");
  assert.equal(over.key, "t1:33");
  assert.equal(over.activity.activityNumber, 33);
  assert.equal(over.activity.round, 2, "the words still say Round 2");
});
