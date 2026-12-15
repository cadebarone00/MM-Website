import { test } from "node:test";
import assert from "node:assert/strict";
import { momentLabel, roundStatus, simCalendar, simMoments, simTeeTimes, stepMoment, SIM_SCHEDULE, type SimMoment } from "./simTimeline.ts";

const R = (round: number, phase: "before" | "live" | "after"): SimMoment => ({ kind: "round", round, phase });

test("schedule: 1 round on day 1, 2 on days 2 and 3, 1 on day 4", () => {
  assert.deepEqual(SIM_SCHEDULE.map((r) => [r.round, r.day, r.slot]), [[1, 0, 0], [2, 1, 0], [3, 1, 1], [4, 2, 0], [5, 2, 1], [6, 3, 0]]);
});

test("22 stops in the owner's order", () => {
  const s = simMoments();
  assert.equal(s.length, 22);
  assert.equal(momentLabel(s[0]), "Week before");
  assert.equal(momentLabel(s[1]), "Day before");
  assert.equal(momentLabel(s[2]), "Day 1 · Round 1 · Before");
  assert.equal(momentLabel(s[12]), "Day 3 · Round 4 · Live");
  assert.equal(momentLabel(s[19]), "Day 4 · Round 6 · After");
  assert.equal(momentLabel(s[20]), "Day after");
  assert.equal(momentLabel(s[21]), "Week after");
});

test("step moves one stop and clamps at both ends", () => {
  const s = simMoments();
  assert.deepEqual(stepMoment(s[0], -1), s[0]);
  assert.deepEqual(stepMoment(s[21], 1), s[21]);
  assert.deepEqual(stepMoment(R(1, "after"), 1), R(2, "before"));
  assert.deepEqual(stepMoment(R(2, "before"), -1), R(1, "after"));
});

test("round status at Day 2 · Round 3 · Live", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((r) => roundStatus(r, R(3, "live"))), ["final", "final", "live", "unplayed", "unplayed", "unplayed"]);
  assert.equal(roundStatus(3, R(3, "after")), "final");
  assert.equal(roundStatus(3, R(3, "before")), "before");
  assert.ok([1, 6].every((r) => roundStatus(r, { kind: "dayBefore" }) === "unplayed"));
  assert.ok([1, 6].every((r) => roundStatus(r, { kind: "weekAfter" }) === "final"));
});

test("calendar: where the trip sits around today", () => {
  const today = "2027-04-20";
  assert.deepEqual(simCalendar({ kind: "weekBefore" }, today), { start: "2027-04-27", todayDay: null });
  assert.deepEqual(simCalendar({ kind: "dayBefore" }, today), { start: "2027-04-21", todayDay: null });
  assert.deepEqual(simCalendar(R(1, "before"), today), { start: "2027-04-20", todayDay: 0 });
  assert.deepEqual(simCalendar(R(3, "live"), today), { start: "2027-04-19", todayDay: 1 });
  assert.deepEqual(simCalendar({ kind: "dayAfter" }, today), { start: "2027-04-16", todayDay: null });
  assert.deepEqual(simCalendar({ kind: "weekAfter" }, today), { start: "2027-04-10", todayDay: null });
});

test("tee times follow the clock: Before = 30 minutes out, groups 10 apart, the other round 5 hours away", () => {
  assert.deepEqual(simTeeTimes(R(2, "before"), "10:00", 2), { 2: ["10:30", "10:40"], 3: ["15:30", "15:40"] });
  assert.deepEqual(simTeeTimes(R(3, "live"), "18:05", 1), { 2: ["11:00"], 3: ["16:00"] });
  assert.deepEqual(simTeeTimes(R(1, "after"), "14:00", 1), { 1: ["09:00"] });
  assert.deepEqual(simTeeTimes({ kind: "weekBefore" }, "10:00", 2), {});
});

test("tee times stay on the day and in order late at night and early in the morning", () => {
  const late = simTeeTimes(R(3, "before"), "23:40", 3);
  const early = simTeeTimes(R(2, "after"), "00:20", 3);
  for (const day of [late, early]) {
    const all = [...day[2], ...day[3]];
    assert.ok(all.every((t) => t >= "00:00" && t <= "23:50"), JSON.stringify(day));
    assert.deepEqual(all, [...all].sort(), "morning round before afternoon, groups in order");
  }
});
