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

test("trip rounds fade over 3 years, casual ones over 1 (owner 2026-12-29)", async () => {
  const { roundWeightAt } = await import("./predictModel");
  const asOf = Date.parse("2026-12-02T12:00:00Z");
  const weight = (source: string, datePlayed: string) => roundWeightAt({ datePlayed, source, course: { ref: null, name: "A", place: "" } } as never, asOf);
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.01, `${a} is about ${b}`);
  near(weight("personal", "2025-12-02"), 0.5);
  near(weight("legacy", "2023-12-02"), 1);
  near(weight("tournament", "2024-12-02"), 2 * 0.5 ** (2 / 3));
});

test("a rookie keeps half the gap to the group, all of it at 6 trip rounds, both ways; net goes by the gap after handicap (owner 2026-12-29)", async () => {
  const { buildPlayerModel, profileMean, rookieGapKept, rookieShifts, shifted } = await import("./predictModel");
  const trips = (n: number, holesPlayed = 18, source = "trip") => Array.from({ length: n }, () => ({ source, holesPlayed })) as never[];
  assert.deepEqual([rookieGapKept([]), rookieGapKept(trips(10, 18, "personal")), rookieGapKept(trips(3)), rookieGapKept(trips(6)), rookieGapKept(trips(40)), rookieGapKept(trips(6, 9))], [0.5, 0.5, 0.75, 1, 1, 0.75]);
  const at = (index: number, rounds: never[]) => ({ model: buildPlayerModel("x", "x", [], index), rounds });
  const strokes = (m: ReturnType<typeof at>["model"]) => 4 * profileMean(m.byPar[3]) + 10 * profileMean(m.byPar[4]) + 4 * profileMean(m.byPar[5]);
  const group = [at(2, trips(0)), at(10, trips(6)), at(10, trips(6)), at(18, trips(0))];
  const average = group.reduce((a, p) => a + strokes(p.model), 0) / 4, now = group.map((p, i) => strokes(shifted(p.model, rookieShifts(group)[i])));
  for (const i of [0, 3]) assert.ok(Math.abs((now[i] - average) - (strokes(group[i].model) - average) / 2) < 0.05, `player ${i} is half as far from the group`);
  for (const i of [1, 2]) assert.equal(now[i], strokes(group[i].model), "not a rookie: unchanged");
  assert.ok(rookieShifts(group, true).every((x) => Math.abs(x) < 0.02), "net: everyone plays to their handicap, so there's no gap to close");
  assert.deepEqual(rookieShifts([group[0]]), [0], "alone: nothing to compare with");
});
