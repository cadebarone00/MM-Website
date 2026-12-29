import assert from "node:assert/strict";
import test from "node:test";
import { statsBetCancelled } from "./predictStats";

test("a stat bet is cancelled (coins back) once its round's stats are off (owner 2026-12-09)", () => {
  const rounds = [{ day: 1 }, { day: 1, stats: false as const }, { day: 2, stats: false as const }];
  assert.equal(statsBetCancelled("roundStats:1:putts:a:30.5", rounds), true);
  assert.equal(statsBetCancelled("roundStats:0:putts:a:30.5", rounds), false);
  assert.equal(statsBetCancelled("roundStats:s2:gir:a:8.5", rounds), true);
  assert.equal(statsBetCancelled("roundStats:d2:gir:a:8.5", rounds), true);
  assert.equal(statsBetCancelled("roundStats:d1:gir:a:8.5", rounds), false, "day 1 still has a round with stats");
  assert.equal(statsBetCancelled("tripStats:putts:a:60.5", rounds), false);
  assert.equal(statsBetCancelled("tripStats:putts:a:60.5", rounds.map((r) => ({ ...r, stats: false as const }))), true);
  assert.equal(statsBetCancelled("roundScore:1:a:80.5", rounds), false, "other bets never");
});

test("rounds at the trip round's course count 3x, but other rounds still count (owner 2026-12-17)", async () => {
  const { playerRates } = await import("./predictStats");
  const { sameCourse, SAME_COURSE_WEIGHT } = await import("./predictModel");
  assert.equal(SAME_COURSE_WEIGHT, 3);
  // 18 holes, every hole `putts` putts, at `course`.
  const round = (course: string, putts: number) => ({ id: course + putts, datePlayed: "2026-12-01", source: "app", holesPlayed: 18, total: 90, tee: null,
    course: { ref: null, name: course, place: "" }, holes: Array.from({ length: 18 }, (_, h) => ({ number: h + 1, par: 4, strokes: 5, putts })) }) as never;
  const rounds = [round("Course X", 3), round("Course Y", 2), round("Course Y", 2), round("Course Y", 2)];
  const asOf = Date.parse("2026-12-02T12:00:00Z");
  const plain = playerRates(rounds, 10, asOf), atX = playerRates(rounds, 10, asOf, { course: { ref: null, name: "course  x" } });
  const atY = playerRates(rounds, 10, asOf, { course: { ref: null, name: "Course Y" } });
  assert.ok(atX.putts[2] > plain.putts[2] + 0.05, "more 3-putts at the course they 3-putt");
  assert.ok(atX.putts[2] < 0.75, "not course-only: the other rounds still pull it back");
  assert.ok(atY.putts[2] < plain.putts[2], "fewer at the course they 2-putt");
  assert.equal(sameCourse(rounds[0], { ref: null, name: "Nowhere" }), false);
  assert.equal(sameCourse({ course: { ref: "lib:1", name: "A", place: "" } } as never, { ref: "lib:1", name: "B" }), true, "same library course");
});

test("rounds from past trips count 2x a casual round, less than this trip's (owner 2026-12-29)", async () => {
  const { PAST_TRIP_WEIGHT, roundWeightAt } = await import("./predictModel");
  assert.equal(PAST_TRIP_WEIGHT, 2);
  const asOf = Date.parse("2026-12-02T12:00:00Z"), focus = { tripId: "now" };
  const weight = (source: string, tripId?: string) => Math.round(roundWeightAt({ datePlayed: "2026-12-02", source, tripId, course: { ref: null, name: "A", place: "" } } as never, asOf, focus) * 100) / 100;
  assert.deepEqual(["personal", "league", "tourney"].map((s) => weight(s)), [1, 1, 1], "everyday golf as before");
  assert.deepEqual([weight("trip", "before"), weight("tournament"), weight("history"), weight("legacy")], [2, 2, 2, 2], "every kind of past trip");
  assert.equal(weight("trip", "now"), 3, "this trip's own rounds still count most");
});

test("this trip's submitted rounds count 3x for its later rounds (owner 2026-12-17)", async () => {
  const { playerRates } = await import("./predictStats");
  const { TRIP_ROUND_WEIGHT } = await import("./predictModel");
  assert.equal(TRIP_ROUND_WEIGHT, 3);
  const round = (tripId: string | undefined, putts: number) => ({ id: `${tripId}${putts}${Math.random()}`, datePlayed: "2026-12-01", source: tripId ? "trip" : "app", tripId, holesPlayed: 18, total: 90, tee: null,
    course: { ref: null, name: "A", place: "" }, holes: Array.from({ length: 18 }, (_, h) => ({ number: h + 1, par: 4, strokes: 5, putts })) }) as never;
  const rounds = [round("trip-1", 3), round(undefined, 2), round(undefined, 2), round(undefined, 2)];
  const asOf = Date.parse("2026-12-02T12:00:00Z");
  const plain = playerRates(rounds, 10, asOf), onTrip = playerRates(rounds, 10, asOf, { tripId: "trip-1" });
  assert.ok(onTrip.putts[2] > plain.putts[2] + 0.05, "the trip's 3-putts count more");
  assert.equal(playerRates(rounds, 10, asOf, { tripId: "other" }).putts[2], plain.putts[2], "another trip's rounds don't");
});
