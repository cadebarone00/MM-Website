import { test } from "node:test";
import assert from "node:assert/strict";
import { dueDraft, dueSetupChecks, netRoundsToCheck, roundSetupGaps, setupGapsText, dueGroupWaiting, dueMatchReminders, dueNightBefore, dueQuiet, dueTeeTimes, isTimeZone, localNow, nightBeforeMinute } from "./reminders.ts";

const basis = { startDate: "2027-04-22", endDate: "2027-04-24", rounds: [
  { roundNumber: 1, dayNumber: 1, playDate: "2027-04-22", courseName: "Pinehurst No. 2" },
] } as never;
const members = ["p0", "p1", null, "p3", "p4"];

test("time zones and the trip's wall clock", () => {
  assert.equal(isTimeZone("America/Phoenix"), true);
  assert.equal(isTimeZone("Mars/Base"), false);
  assert.equal(isTimeZone("drop table"), false);
  // 2027-04-22 15:00 UTC = 08:00 in Phoenix (no daylight saving), 10:00 in Chicago (daylight saving).
  const at = new Date(Date.UTC(2027, 3, 22, 15, 0));
  assert.equal(localNow("America/Phoenix", at), "2027-04-22T08:00");
  assert.equal(localNow("America/Chicago", at), "2027-04-22T10:00");
});

test("a tee time 30 minutes out goes to its group's players (placed + in its matches), skipping no-account places", () => {
  const values = { dayCount: 3, teeTimes: { "0-0": ["08:30", "08:40"] }, teePlayers: { "0-0": { 0: [0, 2], 1: [4] } }, teeMatches: { "0-0": { 0: { a: [1], b: [null] } } } };
  const due = dueTeeTimes("t1", values, basis, members, "2027-04-22T08:00");
  assert.deepEqual(due, [{ key: "t1:0-0:0", players: ["p0", "p1"], round: 1, course: "Pinehurst No. 2", time: "8:30" }].map((d) => ({ ...d, key: `tee:${d.key}:2027-04-22T08:30` })));
});

test("tee times outside the window, or already past, aren't due", () => {
  const values = { dayCount: 3, teeTimes: { "0-0": ["08:30"] }, teePlayers: { "0-0": { 0: [0] } } };
  assert.deepEqual(dueTeeTimes("t1", values, basis, members, "2027-04-22T07:30"), [], "an hour out");
  assert.deepEqual(dueTeeTimes("t1", values, basis, members, "2027-04-22T08:15"), [], "15 minutes out");
  assert.deepEqual(dueTeeTimes("t1", values, basis, members, "2027-04-22T09:00"), [], "past");
  assert.equal(dueTeeTimes("t1", values, basis, members, "2027-04-22T07:56").length, 1, "34 minutes out");
});

test("the draft 15 minutes out", () => {
  const values = { teamSelection: "Draft", draftDate: "2027-04-21", draftTime: "19:00" };
  assert.deepEqual(dueDraft("t1", values, "2027-04-21T18:45"), { key: "draft:t1:2027-04-21T19:00", time: "7:00" });
  assert.equal(dueDraft("t1", values, "2027-04-21T18:30"), null, "30 minutes out");
  assert.equal(dueDraft("t1", values, "2027-04-21T19:05"), null, "started");
  assert.equal(dueDraft("t1", { ...values, teamSelection: "Random" }, "2027-04-21T18:45"), null, "no draft");
  assert.equal(dueDraft("t1", { draftDate: "2027-04-21" }, "2027-04-21T18:45"), null, "no time");
});

test("Start round: 'Tee time in 5 minutes' goes to the group 0–5 minutes before, never after", async () => {
  const { dueStartPrompts } = await import("./reminders.ts");
  const values = { dayCount: 3, teeTimes: { "0-0": ["08:30"] }, teePlayers: { "0-0": { 0: [0, 1] } } };
  assert.deepEqual(dueStartPrompts("t1", values, basis, members, "2027-04-22T08:25").map((d) => [d.key, d.players]), [["start:t1:0-0:0:2027-04-22T08:30", ["p0", "p1"]]]);
  assert.deepEqual(dueStartPrompts("t1", values, basis, members, "2027-04-22T08:24"), [], "6 minutes out");
  assert.deepEqual(dueStartPrompts("t1", values, basis, members, "2027-04-22T08:30"), [], "tee time now");
  assert.equal(dueTeeTimes("t1", values, basis, members, "2027-04-22T08:00")[0].key, "tee:t1:0-0:0:2027-04-22T08:30", "30-minute reminder unchanged");
});

test("matches not picked: 6 PM the night before, then 3 hours before the first tee time; none once picked or started", () => {
  const values = { dayCount: 3, localCompetitionType: { team: "2 Teams" }, teeTimes: { "0-0": ["08:40", "08:30"] } };
  assert.deepEqual(dueMatchReminders("t1", values, basis, "2027-04-21T17:55"), []);
  assert.deepEqual(dueMatchReminders("t1", values, basis, "2027-04-21T18:00"), [{ key: "matches:t1:0-0:tomorrow", round: 1, course: "Pinehurst No. 2", when: "tomorrow" }]);
  assert.equal(dueMatchReminders("t1", values, basis, "2027-04-22T05:30")[0].key, "matches:t1:0-0:today");
  assert.deepEqual(dueMatchReminders("t1", values, basis, "2027-04-22T08:30"), [], "round started");
  assert.deepEqual(dueMatchReminders("t1", { ...values, completedMatchDrafts: ["0-0"] }, basis, "2027-04-22T06:00"), [], "matches picked");
  assert.deepEqual(dueMatchReminders("t1", { ...values, localCompetitionType: { team: null } }, basis, "2027-04-22T06:00"), [], "no teams");
  assert.deepEqual(dueMatchReminders("t1", { ...values, compFormats: { "0-0": { matchType: "Stroke Play" } } }, basis, "2027-04-22T06:00"), [], "not match play");
  // No tee time: 8:00 AM that day.
  const noTee = { dayCount: 3, localCompetitionType: { team: "2 Teams" } };
  assert.equal(dueMatchReminders("t1", noTee, basis, "2027-04-22T07:55")[0].when, "tomorrow");
  assert.equal(dueMatchReminders("t1", noTee, basis, "2027-04-22T08:00")[0].when, "today");
});

test("matches not picked: nothing when the team is won on strokes (no matches)", () => {
  const values = { dayCount: 3, localCompetitionType: { team: "2 Teams" }, teeTimes: { "0-0": ["08:30"] } };
  assert.equal(dueMatchReminders("t1", values, basis, "2027-04-21T18:00").length, 1);
  assert.deepEqual(dueMatchReminders("t1", { ...values, teamWinBy: "strokes" }, basis, "2027-04-21T18:00"), []);
});

// Round Moments Step 4 (owner 2026-12-16): one night-before push between 6 and 7 pm, and "your group is waiting".
test("night before: a random minute 6-7 pm, the group's tee time, each player once, until 8 pm", () => {
  const values = { dayCount: 3, teeTimes: { "0-0": ["08:30", "08:40"] }, teePlayers: { "0-0": { 0: [0, 1], 1: [3, 4] } } };
  const minute = nightBeforeMinute("t1", "2027-04-22");
  assert.ok(minute >= 0 && minute < 60);
  const at = (hhmm: string) => dueNightBefore("t1", values, basis, members, `2027-04-21T${hhmm}`);
  assert.deepEqual(at("17:59"), [], "before 6 pm");
  if (minute > 0) assert.deepEqual(at(`18:${String(minute - 1).padStart(2, "0")}`), [], "before its minute");
  const due = at(`18:${String(minute).padStart(2, "0")}`);
  assert.deepEqual(due.map((d) => [d.players, d.time]), [[["p0", "p1"], "8:30"], [["p3", "p4"], "8:40"]]);
  assert.equal(due[0].key, "night:t1:2027-04-22:1:0");
  assert.equal(at("19:55").length, 2, "a late timer still catches it");
  assert.deepEqual(at("20:00"), [], "not after 8 pm");
  assert.deepEqual(dueNightBefore("t1", values, basis, members, "2027-04-22T18:30"), [], "no round the next day");
  // No groups placed yet: everyone on the trip.
  assert.deepEqual(dueNightBefore("t1", { dayCount: 3 }, basis, members, "2027-04-21T19:30")[0].players, ["p0", "p1", "p3", "p4"]);
});

test("group waiting: 15 and 30 minutes after everyone else submitted, never before or after", () => {
  const group = (cade: string | null) => [{ id: "g1", round: 2, players: [
    { profileId: "cade", submittedAt: cade }, { profileId: "cam", submittedAt: "2027-04-22T17:00:00Z" }, { profileId: "jake", submittedAt: "2027-04-22T17:10:00Z" }] }];
  const at = (iso: string, cade: string | null = null) => dueGroupWaiting(group(cade), new Date(iso));
  assert.deepEqual(at("2027-04-22T17:20:00Z"), [], "10 min after the last other card");
  assert.deepEqual(at("2027-04-22T17:26:00Z"), [{ key: "waiting:g1:cade:15", profileId: "cade", round: 2, minutes: 15 }]);
  assert.deepEqual(at("2027-04-22T17:41:00Z").map((d) => d.minutes), [30]);
  assert.deepEqual(at("2027-04-22T17:55:00Z"), [], "after 30 min: the card reminder takes over");
  assert.deepEqual(at("2027-04-22T17:26:00Z", "2027-04-22T17:25:00Z"), [], "already submitted");
  assert.deepEqual(dueGroupWaiting([{ id: "g1", round: 2, players: [{ profileId: "a", submittedAt: null }, { profileId: "b", submittedAt: null }] }], new Date("2027-04-22T18:00:00Z")), [], "others still playing");
});

// Round Moments Step 5a: gone quiet.
test("gone quiet: the whole round 30 quiet minutes → organizers (again each 30); one quiet group → that group", () => {
  const round = (over: Record<string, unknown> = {}) => ({ tripId: "t1", round: 2, turnedOnAt: "2027-04-22T13:00:00Z", delayOn: false, lastResumeAt: null, groups: [
    { id: "g1", startedAt: "2027-04-22T13:05:00Z", lastScoreAt: "2027-04-22T14:00:00Z", players: [{ profileId: "a", submittedAt: null }, { profileId: "b", submittedAt: null }] },
    { id: "g2", startedAt: "2027-04-22T13:15:00Z", lastScoreAt: "2027-04-22T13:20:00Z", players: [{ profileId: "c", submittedAt: null }, { profileId: "d", submittedAt: "2027-04-22T13:50:00Z" }] },
  ], ...over });
  const at = (iso: string, over: Record<string, unknown> = {}) => dueQuiet(round(over) as never, new Date(iso));
  // 14:10: g1 scored 10 min ago, g2 quiet 50 min → only g2's player still out.
  assert.deepEqual(at("2027-04-22T14:10:00Z"), { round: null, groups: [{ key: "group-quiet:g2:2027-04-22T13:20:00Z", players: ["c"] }] });
  // 14:35: nobody for 35 min → organizers, bucket 1; 15:05 → bucket 2 (asks again).
  assert.deepEqual(at("2027-04-22T14:35:00Z").round, { key: "quiet:t1:2:2027-04-22T14:00:00Z:1" });
  assert.equal(at("2027-04-22T15:05:00Z").round?.key, "quiet:t1:2:2027-04-22T14:00:00Z:2");
  assert.deepEqual(at("2027-04-22T14:35:00Z", { delayOn: true }), { round: null, groups: [] }, "paused during a delay");
  assert.deepEqual(at("2027-04-22T14:35:00Z", { lastResumeAt: "2027-04-22T14:20:00Z" }).round, null, "a resume restarts the clock");
  assert.deepEqual(at("2027-04-22T14:35:00Z", { turnedOnAt: null }), { round: null, groups: [] }, "not turned on");
});

// Round Moments A4 / A5 / E7 / E8.
test("tee time changes: today / tomorrow only; bundled 5 min; round day needs 10+ minutes", async () => {
  const { teeTimeChanges, teeChangeDue, dueTripDayReminder } = await import("./reminders.ts");
  const before = { dayCount: 3, teeTimes: { "0-0": ["08:10", "08:20"] } };
  const after = { dayCount: 3, teeTimes: { "0-0": ["08:30", "08:20"] } };
  assert.deepEqual(teeTimeChanges(before, after, basis, "2027-04-21"), [{ slotKey: "0-0", group: 0, round: 1, date: "2027-04-22", old: "08:10", next: "08:30" }]);
  assert.deepEqual(teeTimeChanges(before, after, basis, "2027-04-19"), [], "days away: the night-before push has the new time");
  const row = (over: Record<string, string>) => ({ round_date: "2027-04-22", old_time: "08:10", new_time: "08:30", changed_at: "2027-04-22T12:00:00Z", ...over });
  assert.equal(teeChangeDue(row({}), new Date("2027-04-22T12:03:00Z"), "2027-04-21"), "wait");
  assert.equal(teeChangeDue(row({}), new Date("2027-04-22T12:06:00Z"), "2027-04-21"), "send");
  assert.equal(teeChangeDue(row({ new_time: "08:15" }), new Date("2027-04-22T12:06:00Z"), "2027-04-22"), "drop", "5 min on round day");
  assert.equal(teeChangeDue(row({ new_time: "08:15" }), new Date("2027-04-22T12:06:00Z"), "2027-04-21"), "send", "the night before, any move");
  assert.equal(teeChangeDue(row({ new_time: "08:10" }), new Date("2027-04-22T12:06:00Z"), "2027-04-21"), "drop", "moved back");
  // Open spots / invites: 9 AM-9 PM the day before the first round and on round days.
  assert.equal(dueTripDayReminder("open", "t1", { dayCount: 3 }, basis, "2027-04-21T08:59"), null);
  assert.deepEqual(dueTripDayReminder("open", "t1", { dayCount: 3 }, basis, "2027-04-21T09:05"), { key: "open:t1:2027-04-21" });
  assert.deepEqual(dueTripDayReminder("invite", "t1", { dayCount: 3 }, basis, "2027-04-22T15:00"), { key: "invite:t1:2027-04-22" });
  assert.equal(dueTripDayReminder("open", "t1", { dayCount: 3 }, basis, "2027-04-20T10:00"), null, "two days before");
});

// "Not set up right" (owner 2026-12-21).
test("setup gaps: course, tee times, players not in a group, teams", () => {
  const ready = { dayCount: 3, teeTimes: { "0-0": ["08:30", "08:40"] }, teePlayers: { "0-0": { 0: [0, 1], 1: [3, 4] } } };
  assert.deepEqual(roundSetupGaps(ready, basis, members, 1), []);
  assert.deepEqual(roundSetupGaps({ ...ready, teePlayers: { "0-0": { 0: [0, 1] } } }, basis, members, 1), ["2 players aren't in a group"]);
  assert.deepEqual(roundSetupGaps({ dayCount: 3 }, basis, members, 1), ["tee times missing", "no one is in a group yet"]);
  assert.deepEqual(roundSetupGaps({ ...ready, localCompetitionType: { team: "2 Teams" } }, basis, members, 1), ["teams not set"]);
  assert.deepEqual(roundSetupGaps({ ...ready, localCompetitionType: { team: "2 Teams" }, submittedTeams: [[0, 1], [3, 4]] }, basis, members, 1), []);
  assert.deepEqual(roundSetupGaps({ ...ready, localCompetitionType: { team: "2 Teams" }, compRounds: { "0-0": false } }, basis, members, 1), [], "round not in the comp");
  const noCourse = { startDate: "2027-04-22", endDate: "2027-04-24", rounds: [{ roundNumber: 1, dayNumber: 1, playDate: "2027-04-22", courseName: "" }] } as never;
  assert.ok(roundSetupGaps(ready, noCourse, members, 1).includes("no course picked"));
  assert.deepEqual(roundSetupGaps(ready, basis, members, 9), [], "not on the schedule");
});

test("setup checks: the night before (6-8 pm) and about an hour before the first tee time, only with gaps", () => {
  const gappy = { dayCount: 3, teeTimes: { "0-0": ["08:30"] } };
  const at = (local: string, values: Record<string, unknown> = gappy) => dueSetupChecks("t1", values, basis, members, local);
  assert.deepEqual(at("2027-04-21T17:55"), []);
  assert.deepEqual(at("2027-04-21T18:00").map((c) => [c.key, c.when, c.gaps]), [["setup:t1:0-0:tomorrow", "tomorrow", ["no one is in a group yet"]]]);
  assert.deepEqual(at("2027-04-21T20:00"), []);
  assert.deepEqual(at("2027-04-22T07:20"), [], "70 minutes out");
  assert.equal(at("2027-04-22T07:30")[0].key, "setup:t1:0-0:soon");
  assert.deepEqual(at("2027-04-22T07:50"), [], "40 minutes out: past the window");
  const ready = { ...gappy, teePlayers: { "0-0": { 0: [0, 1, 3, 4] } } };
  assert.deepEqual(at("2027-04-22T07:30", ready), [], "all set: nothing");
  assert.equal(at("2027-04-22T07:05", { dayCount: 3 })[0].when, "soon", "no tee time: 7 AM that day");
});

test("net setup: only net rounds in a check window are looked at, and their gaps join the same message (owner 2026-12-30)", () => {
  const net = { dayCount: 3, teeTimes: { "0-0": ["08:30", "08:40"] }, teePlayers: { "0-0": { 0: [0, 1], 1: [3, 4] } }, compFormats: { "0-0": { scoring: "Net" } } };
  assert.deepEqual(netRoundsToCheck(net, basis, "2027-04-21T18:05"), [1], "the night before, first run");
  assert.deepEqual(netRoundsToCheck(net, basis, "2027-04-21T19:30"), [], "later in the evening window: already sent");
  assert.deepEqual(netRoundsToCheck(net, basis, "2027-04-22T07:35"), [1], "about an hour before the first tee time");
  assert.deepEqual(netRoundsToCheck(net, basis, "2027-04-22T12:00"), [], "outside the windows");
  assert.deepEqual(netRoundsToCheck({ ...net, compFormats: { "0-0": { scoring: "Gross" } } }, basis, "2027-04-21T18:05"), [], "a gross round is never looked at");
  assert.deepEqual(netRoundsToCheck({ ...net, compFormats: {}, skinsOn: true, skinsScoring: "Net" }, basis, "2027-04-21T18:05"), [1], "net skins count");
  // A round with nothing else missing still warns when the server found net gaps.
  const due = dueSetupChecks("t", net, basis, members, "2027-04-21T18:05", { 1: ["2 players have no handicap, so they get no strokes"] });
  assert.deepEqual(due.map((c) => [c.round, c.when, c.gaps]), [[1, "tomorrow", ["2 players have no handicap, so they get no strokes"]]]);
  assert.deepEqual(dueSetupChecks("t", net, basis, members, "2027-04-21T18:05"), []);
});

test("setup gaps read as one sentence", () => {
  assert.equal(setupGapsText(["tee times missing"]), "Tee times missing");
  assert.equal(setupGapsText(["tee times missing", "2 players aren't in a group", "teams not set"]), "Tee times missing, 2 players aren't in a group and teams not set");
});
