import { test } from "node:test";
import assert from "node:assert/strict";
import { dayBadge, dayLine, localDate, roundDay, stillToday } from "./liveRoundDay.ts";

const r = (sourceId: string, finishedAt: string | null, kind: "trip" | "tourney" | "league" | "play" = "tourney") => ({ kind, sourceId, finishedAt });
const done = "2026-12-07T18:00:00Z";
const day34 = { date: "2026-12-07", numbers: [3, 4] };

test("live: playing round 4, round 3 done earlier → live, normal line (no day line)", () => {
  const current = { ...r("t:4", null), schedule: day34 };
  const day = roundDay(current, [r("t:3", done), current]);
  assert.equal(day.state, "live");
  assert.deepEqual(day.rounds, [{ number: 3, status: "final" }, { number: 4, status: "live" }]);
  assert.equal(dayLine(day), null);
});

test("between: round 3 done, round 4 not started → stays live with 'Round 3 Final, Round 4 Upcoming'", () => {
  const current = { ...r("t:3", done), schedule: day34 };
  const day = roundDay(current, [current]);
  assert.equal(day.state, "between");
  assert.equal(dayLine(day), "Round 3 Final, Round 4 Upcoming");
});

test("final: both of today's rounds done → final with both listed", () => {
  const current = { ...r("t:4", done), schedule: day34 };
  const day = roundDay(current, [r("t:3", done), current]);
  assert.equal(day.state, "final");
  assert.equal(dayLine(day), "Round 3 Final, Round 4 Final");
});

test("only that day's rounds are listed, and another event's round 4 doesn't count", () => {
  const current = { ...r("t:3", done), schedule: day34 };
  const day = roundDay(current, [current, r("other:4", done), r("t:1", done)]);
  assert.deepEqual(day.rounds.map((x) => x.number), [3, 4]);
  assert.equal(day.rounds[1].status, "upcoming");
});

test("one round that day / Play / League: plain live → final, no round list", () => {
  assert.deepEqual(roundDay({ ...r("t:2", done), schedule: { date: "2026-12-07", numbers: [2] } }, []), { state: "final", date: "2026-12-07", rounds: [] });
  assert.deepEqual(roundDay(r("abc", null, "play"), []), { state: "live", date: null, rounds: [] });
  assert.equal(roundDay({ ...r("lg", done, "league"), schedule: { date: "2026-12-07", numbers: [] } }, []).state, "final");
  assert.equal(dayLine(roundDay(r("abc", done, "play"), [])), null);
});

test("stillToday: playing always; final only on the round's day on this phone", () => {
  const now = new Date(2026, 11, 7, 21, 0); // 9pm local, Dec 7
  const today = localDate(now);
  assert.equal(stillToday({ status: "live", finishedAt: null }, now), true);
  assert.equal(stillToday({ status: "final", finishedAt: null, day: { state: "final", date: today, rounds: [] } }, now), true);
  assert.equal(stillToday({ status: "final", finishedAt: null, day: { state: "final", date: "2026-12-06", rounds: [] } }, now), false);
  assert.equal(stillToday({ status: "final", finishedAt: new Date(2026, 11, 7, 13, 0).toISOString() }, now), true);
  assert.equal(stillToday({ status: "final", finishedAt: new Date(2026, 11, 6, 23, 0).toISOString() }, now), false);
});

test("dayBadge: between shows red live, final shows gold, yesterday shows nothing", () => {
  const now = new Date(2026, 11, 7, 21, 0);
  const today = localDate(now);
  assert.equal(dayBadge({ status: "final", finishedAt: null, day: { state: "between", date: today, rounds: [] } }, now), "live");
  assert.equal(dayBadge({ status: "final", finishedAt: null, day: { state: "final", date: today, rounds: [] } }, now), "final");
  assert.equal(dayBadge({ status: "final", finishedAt: null, day: { state: "final", date: "2026-12-06", rounds: [] } }, now), null);
  assert.equal(dayBadge({ status: "live", finishedAt: null }, now), "live");
  assert.equal(dayBadge(null, now), null);
});
