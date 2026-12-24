import { test } from "node:test";
import assert from "node:assert/strict";
import { bestFirst, dayState, groupBets, periodIndex, periodKey, periodLabel, periodTag, splitTag, startsText, tabsOf, tagLabel, type PeriodMarket, type PeriodState } from "./predictPeriods.ts";

const mk = (bet: string, round: number | null, span?: PeriodMarket["span"]): PeriodMarket => ({ bet, round, span });

test("one group per bet, trip first, then days", () => {
  const ctx = { dayOf: (r: number) => r + 1, twoPerDay: false, roundState: () => "upcoming" as const };
  const groups = groupBets([mk("teamWinner", null), mk("teamWinner", 0), mk("teamWinner", 1), mk("birdies", null)], ctx);
  assert.deepEqual(groups.map((g) => g.bet), ["teamWinner", "birdies"]);
  assert.deepEqual(groups[0].periods.map((p) => [p.scope, p.n]), [["trip", 0], ["day", 1], ["day", 2]]);
  assert.equal(groups[0].main.scope, "trip");
  assert.deepEqual(tabsOf(groups[0].periods), ["trip", "day"]);
  assert.deepEqual(tabsOf(groups[1].periods), ["trip"]);
});

test("two rounds on a day: Day and Round tabs; a one-round day's round is also its day", () => {
  // rounds 0 and 1 on day 1, round 2 on day 2
  const ctx = { dayOf: (r: number) => (r < 2 ? 1 : 2), twoPerDay: true, roundState: () => "upcoming" as const };
  const g = groupBets([mk("teamWinner", null, { kind: "day", n: 1 }), mk("teamWinner", 0), mk("teamWinner", 1), mk("teamWinner", 2)], ctx)[0];
  assert.deepEqual(g.periods.map((p) => [p.scope, p.n]), [["day", 1], ["day", 2], ["round", 0], ["round", 1], ["round", 2]]);
  assert.deepEqual(tabsOf(g.periods), ["day", "round"]);
});

test("a session-span bet is its round", () => {
  const ctx = { dayOf: (r: number) => (r < 2 ? 1 : 2), twoPerDay: true, roundState: () => "upcoming" as const, rounds: [0, 1, 2] };
  const g = groupBets([mk("greensLeader", null, { kind: "session", n: 1 })], ctx)[0];
  assert.deepEqual(g.periods.map((p) => [p.scope, p.n]), [["round", 1]]);
});

test("a round-only bet shows the live round on the main screen, else the next, else the last", () => {
  const state = (live: number | null, doneBelow: number) => (r: number) => (r === live ? "live" : r < doneBelow ? "done" : "upcoming") as PeriodState;
  const ms = [mk("roundScore", 0), mk("roundScore", 1), mk("roundScore", 2)];
  const main = (rs: (r: number) => PeriodState) => groupBets(ms, { dayOf: (r) => r + 1, twoPerDay: false, roundState: rs })[0].main.n;
  assert.equal(main(state(1, 1)), 2); // day 2 live
  assert.equal(main(state(null, 1)), 2); // day 1 done, day 2 next
  assert.equal(main(state(null, 3)), 3); // all done: the last
});

test("tags: FINAL, LIVE, UPCOMING only on the next one on deck", () => {
  const rs = (r: number) => (["done", "live", "upcoming", "upcoming"] as const)[r];
  const g = groupBets([0, 1, 2, 3].map((r) => mk("roundScore", r)), { dayOf: (r) => r + 1, twoPerDay: false, roundState: rs })[0];
  assert.deepEqual(g.periods.map((p) => periodTag(g.periods, p)), ["FINAL", "LIVE", "UPCOMING", null]);
});

test("labels and day state", () => {
  assert.equal(periodLabel({ scope: "trip", n: 0 }), "Trip");
  assert.equal(periodLabel({ scope: "day", n: 2 }), "Day 2");
  assert.equal(periodLabel({ scope: "round", n: 2 }), "Round 3");
  assert.equal(dayState([0, 1], (r) => (r ? "upcoming" : "done")), "live");
  assert.equal(dayState([0, 1], () => "done"), "done");
  assert.equal(dayState([], () => "done"), "upcoming");
});

test("a label's tag: Net / Lowest versions of a bet sit beside it on the pick page", () => {
  assert.equal(tagLabel("Cam", "Net"), "Cam (Net)");
  assert.deepEqual(splitTag("Cam (Net)"), { label: "Cam", tag: "Net" });
  assert.deepEqual(splitTag("Round Score (Lowest Net)"), { label: "Round Score", tag: "Lowest Net" });
  assert.deepEqual(splitTag("Cam"), { label: "Cam", tag: undefined });
  assert.deepEqual(splitTag("Over 72.5"), { label: "Over 72.5", tag: undefined });
});

test("the open row is found by what it is, not where it sits in the list", () => {
  const list = [{ scope: "trip" as const, n: 0 }, { scope: "round" as const, n: 2 }];
  assert.equal(periodIndex(list, periodKey({ scope: "round", n: 2 })), 1);
  // Round 2's bets arrive and are listed ahead of Round 3: the open row is still Round 3.
  assert.equal(periodIndex([list[0], { scope: "round" as const, n: 1 }, list[1]], periodKey({ scope: "round", n: 2 })), 2);
  assert.equal(periodIndex(list, "day:9"), 0);
});

test("when a bet starts, written out: Wednesday, Jan. 6 at 7:26 AM", () => {
  assert.equal(startsText("2027-01-06", "7:26 AM"), "Wednesday, Jan. 6 at 7:26 AM");
  assert.equal(startsText("2027-05-01", ""), "Saturday, May 1");
  assert.equal(startsText("", "7:26 AM"), "");
  assert.equal(startsText("not a date", "7:26 AM"), "");
});

test("picks are listed best odds first; equal odds keep their order", () => {
  assert.deepEqual(bestFirst([0.1, 0.4, 0.2, 0.3]), [1, 3, 2, 0]);
  assert.deepEqual(bestFirst([0.25, 0.5, 0.25]), [1, 0, 2]);
  assert.deepEqual(bestFirst([]), []);
});
