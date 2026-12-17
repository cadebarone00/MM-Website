import { test } from "node:test";
import assert from "node:assert/strict";
import { canStartMyRound, canTurnOnRound, compLocked, groupCountsStarted, holeComplete, momentLabel, mostRelevant, roundMoment, turnOnBlockedText, type MomentRound, type MomentsInput } from "./roundMoments.ts";

/** A 2-day, 4-round trip: rounds 1 + 2 on day 1 (8:00, 13:40), 3 + 4 on day 2 (8:10, 13:30). My tee times. */
const DAY1 = "2027-04-22", DAY2 = "2027-04-23";
const round = (number: number, date: string, tee: string | null, over: Partial<MomentRound> = {}, me: Partial<NonNullable<MomentRound["me"]>> = {}): MomentRound =>
  ({ number, date, turnedOnAt: null, finalAt: null, me: { teeAt: tee ? `${date}T${tee}` : null, startedAt: null, submittedAt: null, groupDoneAt: null, ...me }, ...over });
const trip = (now: string, rounds: MomentRound[], over: Partial<MomentsInput> = {}): MomentsInput => ({ now, rounds, tripEndDate: DAY2, ...over });
const fresh = () => [round(1, DAY1, "08:00"), round(2, DAY1, "13:40"), round(3, DAY2, "08:10"), round(4, DAY2, "13:30")];
const kind = (input: MomentsInput) => roundMoment(input).kind;

test("Pre-Trip before the first round's day; Pre-Round on the day; Starting 30 min before MY tee", () => {
  assert.equal(kind(trip("2027-04-20T12:00", fresh())), "preTrip");
  assert.equal(kind(trip(`${DAY1}T06:00`, fresh())), "preRound");
  assert.equal(kind(trip(`${DAY1}T07:29`, fresh())), "preRound");
  const m = roundMoment(trip(`${DAY1}T07:30`, fresh()));
  assert.deepEqual([m.kind, m.round, m.teeAt], ["starting", 1, `${DAY1}T08:00`]);
});

test("tee-time reminders are per player: the 8:10 player opens Starting 10 min after the 8:00 player", () => {
  const at = (tee: string) => kind(trip(`${DAY1}T07:35`, [round(1, DAY1, tee)]));
  assert.deepEqual([at("08:00"), at("08:10")], ["starting", "preRound"]);
});

test("A1 early start: the organizer turns it on at 7:42, I press Start at 7:55: Live right away", () => {
  const on = [round(1, DAY1, "08:00", { turnedOnAt: `${DAY1}T07:42` })];
  assert.equal(kind(trip(`${DAY1}T07:43`, on)), "starting"); // turned on = Starting, whatever the clock says
  const started = [round(1, DAY1, "08:10", { turnedOnAt: `${DAY1}T07:42` }, { startedAt: `${DAY1}T07:55` })];
  assert.equal(kind(trip(`${DAY1}T07:56`, started)), "live");
});

test("A2 late start: tee time passed, nobody started: still Starting (never skipped); pressing Start = Live", () => {
  assert.equal(kind(trip(`${DAY1}T08:40`, fresh())), "starting");
  assert.equal(kind(trip(`${DAY1}T09:40`, fresh())), "starting");
});

test("rule 1: a round I'm playing stays Live however long it runs (no hard stop, even past the next tee time)", () => {
  const rs = fresh();
  rs[0] = round(1, DAY1, "08:00", { turnedOnAt: `${DAY1}T07:50` }, { startedAt: `${DAY1}T08:00` });
  rs[1] = round(2, DAY1, "13:40", { turnedOnAt: `${DAY1}T13:30` });
  const m = roundMoment(trip(`${DAY1}T14:30`, rs));
  // C2: Round 2 was turned on while I'm still on Round 1: it waits until I submit.
  assert.deepEqual([m.kind, m.round, m.waiting], ["live", 1, 2]);
  assert.deepEqual(canStartMyRound(trip(`${DAY1}T14:30`, rs), 2), { ok: false, why: "submitPrevious", round: 1 });
  // The moment I submit, Round 2 is ready to start (Starting, skipping Post Round's hold).
  rs[0] = { ...rs[0], me: { ...rs[0].me!, submittedAt: `${DAY1}T14:40` } };
  const after = roundMoment(trip(`${DAY1}T14:41`, rs));
  assert.deepEqual([after.kind, after.round], ["starting", 2]);
  assert.deepEqual(canStartMyRound(trip(`${DAY1}T14:41`, rs), 2), { ok: true });
});

test("Post Round shows 60 min after I submit, then Between Rounds until the next round's Starting window", () => {
  const rs = fresh();
  rs[0] = round(1, DAY1, "08:00", { turnedOnAt: `${DAY1}T07:50` }, { startedAt: `${DAY1}T08:00`, submittedAt: `${DAY1}T12:00` });
  assert.deepEqual([kind(trip(`${DAY1}T12:30`, rs)), roundMoment(trip(`${DAY1}T12:30`, rs)).next], ["postRound", 2]);
  const between = roundMoment(trip(`${DAY1}T13:00`, rs));
  assert.deepEqual([between.kind, between.round, between.teeAt], ["between", 2, `${DAY1}T13:40`]);
  assert.equal(kind(trip(`${DAY1}T13:10`, rs)), "starting");
});

test("C3: finished early with Round 2 hours later = Post Round, then Between Rounds; C5: next day = Between overnight, then Pre-Round that morning", () => {
  const rs = fresh();
  rs[0] = round(1, DAY1, "08:00", {}, { startedAt: `${DAY1}T08:00`, submittedAt: `${DAY1}T11:50` });
  rs[1] = round(2, DAY1, "13:40", {}, { startedAt: `${DAY1}T13:40`, submittedAt: `${DAY1}T18:00` });
  assert.equal(kind(trip(`${DAY1}T18:30`, rs)), "postRound");
  assert.equal(kind(trip(`${DAY1}T22:00`, rs)), "between");
  // Day 2 morning: I played yesterday, not today, so it's Pre-Round for Round 3.
  assert.deepEqual([kind(trip(`${DAY2}T06:00`, rs)), roundMoment(trip(`${DAY2}T06:00`, rs)).round], ["preRound", 3]);
});

test("C6: Round 1 goes final (the last slow group submits) while I'm Live in Round 2: I stay on Round 2, Round 1 shows final", () => {
  const rs = fresh();
  rs[0] = round(1, DAY1, "08:00", { finalAt: `${DAY1}T14:10` }, { startedAt: `${DAY1}T08:00`, submittedAt: `${DAY1}T12:00` });
  rs[1] = round(2, DAY1, "13:40", { turnedOnAt: `${DAY1}T13:30` }, { startedAt: `${DAY1}T13:40` });
  const m = roundMoment(trip(`${DAY1}T14:15`, rs));
  assert.deepEqual([m.kind, m.round, m.finals], ["live", 2, [1]]);
});

test("C7 / B4: a card still out keeps the round outstanding (not final) and me Live, even at night", () => {
  const rs = fresh();
  rs[0] = round(1, DAY1, "08:00", {}, { startedAt: `${DAY1}T08:00` });
  const m = roundMoment(trip(`${DAY1}T23:30`, rs));
  assert.deepEqual([m.kind, m.round, m.finals], ["live", 1, []]);
});

test("B1: a delay puts the round on hold: still Live (or Starting), shown as suspended", () => {
  const delay = { kind: "rain" as const, since: `${DAY1}T10:00` };
  const rs = [round(1, DAY1, "08:00", { turnedOnAt: `${DAY1}T07:50`, delay }, { startedAt: `${DAY1}T08:00` })];
  const m = roundMoment(trip(`${DAY1}T10:30`, rs));
  assert.deepEqual([m.kind, m.suspended?.kind], ["live", "rain"]);
  assert.equal(momentLabel(m), "Live Round, Round 1, play suspended (rain delay)");
  const frost = [round(1, DAY1, "08:00", { turnedOnAt: `${DAY1}T07:30`, delay: { kind: "frost", since: `${DAY1}T07:30` } })];
  assert.equal(roundMoment(trip(`${DAY1}T07:45`, frost)).suspended?.kind, "frost");
});

test("D1 / D2: a deleted round is skipped by everything", () => {
  const rs = fresh();
  rs[0] = { ...rs[0], deleted: true };
  assert.deepEqual([kind(trip(`${DAY1}T07:40`, rs)), roundMoment(trip(`${DAY1}T07:40`, rs)).round], ["preRound", 2]);
  assert.deepEqual(canTurnOnRound(rs, 2), { ok: true });
});

test("rounds go in order: the organizer can't turn on Round 2 while Round 1 is still off", () => {
  const rs = fresh();
  assert.deepEqual(canTurnOnRound(rs, 2), { ok: false, blockedBy: 1 });
  assert.equal(turnOnBlockedText(1, 2), "It looks like Round 1 hasn't been started yet. You can't start Round 2 until Round 1 has been started.");
  rs[0] = { ...rs[0], turnedOnAt: `${DAY1}T07:50` };
  assert.deepEqual(canTurnOnRound(rs, 2), { ok: true });
  assert.deepEqual(canTurnOnRound(rs, 4), { ok: false, blockedBy: 2 });
});

test("I can press Start only when the round is on, it's mine, and I've submitted what I was playing", () => {
  const rs = fresh();
  assert.deepEqual(canStartMyRound(trip(`${DAY1}T07:40`, rs), 1), { ok: false, why: "notOn" });
  rs[0] = { ...rs[0], turnedOnAt: `${DAY1}T07:50` };
  assert.deepEqual(canStartMyRound(trip(`${DAY1}T07:55`, rs), 1), { ok: true });
  const sitOut = [{ ...rs[0], me: null }];
  assert.deepEqual(canStartMyRound(trip(`${DAY1}T07:55`, sitOut), 1), { ok: false, why: "sittingOut" });
});

test("sitting out a round: it isn't mine (Between Rounds / my next round), and I still see it go final", () => {
  const rs = fresh();
  rs[0] = round(1, DAY1, "08:00", {}, { startedAt: `${DAY1}T08:00`, submittedAt: `${DAY1}T12:00` });
  rs[1] = { ...round(2, DAY1, "13:40", { turnedOnAt: `${DAY1}T13:30`, finalAt: `${DAY1}T18:00` }), me: null };
  const m = roundMoment(trip(`${DAY1}T18:30`, rs));
  assert.deepEqual([m.kind, m.round, m.finals], ["between", 3, [2]]);
});

test("B3 WD mid-round: that round ends for me when I withdrew; my later rounds aren't mine", () => {
  const rs = fresh();
  rs[0] = round(1, DAY1, "08:00", { turnedOnAt: `${DAY1}T07:50` }, { startedAt: `${DAY1}T08:00` });
  const input = trip(`${DAY1}T10:30`, rs, { withdrawnAt: `${DAY1}T10:00` });
  assert.deepEqual([kind(input), roundMoment(input).next], ["postRound", null]);
  assert.equal(kind(trip(`${DAY1}T12:00`, rs, { withdrawnAt: `${DAY1}T10:00` })), "between"); // waiting for the trip to finish
  assert.deepEqual(canStartMyRound(input, 2), { ok: false, why: "notOn" });
});

test("Post Trip: every round final, or the trip's last day is over", () => {
  const done = (n: number, date: string) => round(n, date, "08:00", { turnedOnAt: `${date}T07:50`, finalAt: `${date}T18:00` }, { startedAt: `${date}T08:00`, submittedAt: `${date}T12:00` });
  const all = [done(1, DAY1), done(2, DAY1), done(3, DAY2), done(4, DAY2)];
  assert.equal(kind(trip(`${DAY2}T19:00`, all)), "postTrip");
  const oneOut = [...all.slice(0, 3), { ...all[3], finalAt: null }];
  assert.equal(kind(trip(`${DAY2}T19:00`, oneOut)), "between"); // someone's card is still out
  assert.equal(kind(trip("2027-04-24T09:00", oneOut)), "postTrip");
});

test("no tee time set: Pre-Round on the day, Starting only when the organizer turns it on", () => {
  const rs = [round(1, DAY1, null)];
  assert.equal(kind(trip(`${DAY1}T09:00`, rs)), "preRound");
  assert.equal(momentLabel(roundMoment(trip(`${DAY1}T09:00`, rs))), "Pre-Round, Round 1, tee time TBD");
  assert.equal(kind(trip(`${DAY1}T09:00`, [round(1, DAY1, null, { turnedOnAt: `${DAY1}T08:55` })])), "starting");
});

test("a group counts as started at all but one; a hole is complete only when everyone entered it", () => {
  assert.deepEqual([groupCountsStarted(2, 4), groupCountsStarted(3, 4), groupCountsStarted(1, 2), groupCountsStarted(0, 1), groupCountsStarted(1, 1)], [false, true, true, false, true]);
  assert.equal(holeComplete(["a", "b", "c"], ["a", "b"]), false);
  assert.equal(holeComplete(["a", "b", "c"], ["c", "b", "a"]), true);
});

test("the competition locks when its first COUNTING round is turned on (a practice round doesn't lock it)", () => {
  const rs = fresh();
  rs[0] = { ...rs[0], turnedOnAt: `${DAY1}T07:50` };
  assert.equal(compLocked(rs, [2, 3, 4]), false);
  assert.equal(compLocked(rs, [1, 2, 3, 4]), true);
});

test("lock screen (E5 / E6): a round I'm playing beats one starting soon, which beats results, which beats later today", () => {
  const now = `${DAY1}T12:00`;
  const live = roundMoment(trip(now, [round(1, DAY1, "08:00", {}, { startedAt: `${DAY1}T08:00` })]));
  const starting = roundMoment(trip(now, [round(1, DAY1, "12:20")]));
  const later = roundMoment(trip(now, [round(1, DAY1, "16:00")]));
  const tomorrow = roundMoment(trip(now, [round(1, DAY2, "08:00")]));
  assert.equal(mostRelevant([{ moment: starting, date: DAY1 }, { moment: live, date: DAY1 }], now), 1);
  assert.equal(mostRelevant([{ moment: later, date: DAY1 }, { moment: starting, date: DAY1 }], now), 1);
  assert.equal(mostRelevant([{ moment: tomorrow, date: DAY2 }], now), null);
});

test("pushes: night before (random 6-7 pm), tee in 30 (skipped if already started), round live, group done, final", async () => {
  const { momentPushes } = await import("./roundMoments.ts");
  const r1 = round(1, DAY1, "08:00", { turnedOnAt: `${DAY1}T07:15`, finalAt: `${DAY1}T12:30`, course: "Pinehurst No. 2" },
    { startedAt: `${DAY1}T07:20`, submittedAt: `${DAY1}T12:10`, groupDoneAt: `${DAY1}T12:10` });
  const pushes = momentPushes({ ...trip(`${DAY1}T13:00`, [r1]), seed: "cade" });
  const kinds = pushes.map((p) => p.kind);
  // No "tee in 30": I started at 7:20, before the 7:30 reminder. Round 1 is the only round, so the trip is final too.
  assert.deepEqual(kinds, ["roundFinal", "tripFinal", "groupDone", "roundLive", "nightBefore"]);
  const night = pushes.find((p) => p.kind === "nightBefore")!;
  assert.ok(night.at >= "2027-04-21T18:00" && night.at <= "2027-04-21T18:59", night.at);
  assert.match(night.text, /Round 1 tees off 8:00 AM at Pinehurst No\. 2\.$/);
  // Not started by 7:30: the reminder goes.
  const late = momentPushes({ ...trip(`${DAY1}T07:31`, [round(1, DAY1, "08:00")]), seed: "cade" });
  assert.deepEqual(late.map((p) => p.kind), ["teeSoon", "nightBefore"]);
});

test("pushes: submit reminders 15 + 30 min after the rest of my group submitted; delay + resume", async () => {
  const { momentPushes } = await import("./roundMoments.ts");
  const r1 = round(1, DAY1, "08:00", { turnedOnAt: `${DAY1}T07:50`, delayLog: [{ kind: "rain", since: `${DAY1}T10:00`, until: `${DAY1}T10:40` }] },
    { startedAt: `${DAY1}T08:00`, othersDoneAt: `${DAY1}T12:00` });
  const kinds = momentPushes({ ...trip(`${DAY1}T12:40`, [r1]), seed: "x" }).map((p) => p.kind);
  assert.deepEqual(kinds.slice(0, 4), ["submitReminder", "submitReminder", "resume", "delay"]);
});

test("withdrawalRound: in today's live round → that round with a match choice; else the next unplayed round", async () => {
  const { withdrawalRound } = await import("./roundMoments.ts");
  const rounds = [{ number: 1, date: "2027-04-22" }, { number: 2, date: "2027-04-22" }, { number: 3, date: "2027-04-23" }];
  const today = "2027-04-22";
  assert.deepEqual(withdrawalRound({ today, rounds, todayRound: { number: 2, turnedOn: true, inIt: true, submitted: false } }), { round: 2, inMatch: true });
  assert.deepEqual(withdrawalRound({ today, rounds, todayRound: { number: 2, turnedOn: true, inIt: true, submitted: true } }), { round: 3, inMatch: false });
  assert.deepEqual(withdrawalRound({ today, rounds, todayRound: { number: 1, turnedOn: false, inIt: true, submitted: false } }), { round: 1, inMatch: false });
  assert.deepEqual(withdrawalRound({ today: "2027-04-24", rounds, todayRound: null }), { round: 4, inMatch: false }, "after the last round");
});
