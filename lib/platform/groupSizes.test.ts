import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultRoundComp, fillOpenPlaces, groupOfMatch, matchesInGroup, playersForTeeSlots, roundMatchCount, roundPointsAvailable } from "./roundCompetition.ts";
import { boxStartError, type BoxSession } from "./matchSelectionBox.ts";
import { selectionStartError } from "./matchSelection.ts";
import { roundTeeGroups } from "../notifications/reminders.ts";
import { tripTeeSheet } from "./tripTeeSheet.ts";

// Owner 2026-12-31 (project_specs.md "Trip rounds: groups decide the matches"): 2-somes, 3-somes and 4-somes.
const singles = { ...defaultRoundComp(0), format: "Singles" as const };
const fourball = { ...defaultRoundComp(0), format: "Fourball" as const };

test("a group's matches: Singles 2-some 1, 3-some 1, 4-some 2; two-a-side only from a 4-some", () => {
  assert.deepEqual([2, 3, 4].map((size) => matchesInGroup("Singles", size)), [1, 1, 2]);
  assert.deepEqual([2, 3, 4].map((size) => matchesInGroup("Alternate Shot", size)), [0, 0, 1]);
  // The organizer's − / + goes from 1 to 5: a player alone has no match; a 5-some is a 4-some plus one extra player.
  assert.deepEqual([1, 5].map((size) => [matchesInGroup("Singles", size), matchesInGroup("Fourball", size)]), [[0, 0], [2, 1]]);
  assert.equal(roundMatchCount(singles, ["", ""], [5, 1]), 2);
  assert.equal(roundMatchCount(singles, [""], [9]), 2, "a size outside 1 to 5 reads as a 4-some");
});

test("a round's matches and points add up its groups; no saved sizes = 4-somes, exactly as before", () => {
  assert.equal(roundMatchCount(singles, ["", ""]), 4);
  assert.equal(roundMatchCount(singles, ["", ""], [4, 4]), 4);
  assert.equal(roundMatchCount(singles, ["08:00"], [2]), 1, "a two-player trip: one 2-some = one match");
  assert.equal(roundMatchCount(singles, ["", "", ""], [2, 3, 4]), 4);
  assert.equal(roundMatchCount(fourball, ["", "", ""], [2, 3, 4]), 1);
  assert.equal(roundPointsAvailable({ ...singles, pointsPerMatch: 2 }, ["", ""], [3, 4]), 6);
  assert.equal(playersForTeeSlots(singles, ["", ""], [3, 4]), 7);
  assert.equal(playersForTeeSlots(singles, []), null);
});

test("which group a match plays in follows the sizes", () => {
  assert.deepEqual([0, 1, 2, 3].map((m) => groupOfMatch("Singles", m)), [0, 0, 1, 1], "no sizes = two per 4-some");
  assert.deepEqual([0, 1, 2, 3].map((m) => groupOfMatch("Singles", m, [2, 3, 4])), [0, 1, 2, 2]);
  assert.deepEqual([0, 1].map((m) => groupOfMatch("Fourball", m, [2, 4, 4])), [1, 2], "a 2-some holds no Fourball match");
  assert.deepEqual([0, 1, 2].map((m) => groupOfMatch("Counting Scores", m, [2, 3, 4])), [0, 1, 2], "a group pairing is a whole group");
});

test("a group's open places go to players in no group, only once sizes are saved and someone is placed", () => {
  assert.deepEqual(fillOpenPlaces([[0, 1], [2, 3]], [4, 3], [0, 1, 2, 3, 4]), [[0, 1, 4], [2, 3]], "first open place first");
  assert.deepEqual(fillOpenPlaces([[0, 1, 2, 3], [4, 5]], [4, 3], [0, 1, 2, 3, 4, 5, 6]), [[0, 1, 2, 3], [4, 5, 6]]);
  assert.deepEqual(fillOpenPlaces([[0, 1], [2, 3]], undefined, [0, 1, 2, 3, 4]), [[0, 1], [2, 3]], "no sizes saved: unchanged");
  assert.deepEqual(fillOpenPlaces([[], []], [2, 2], [0, 1, 2, 3]), [[], []], "nobody placed yet: unchanged");
});

test("Start asks for a round's groups when it has none", () => {
  const round = { key: "0-0", number: 2, course: "C", format: "Singles", type: "Response" as const, matches: 0, perSide: 1, rankMinutes: 1, putForwardMinutes: 1, responseMinutes: 1 };
  assert.match(selectionStartError(round, [["a"], ["b"]])!, /Set Round 2's groups first/);
  const session = { id: "b", type: "Response", firstTeam: 0, timer: true, rounds: [{ ...round, number: 1, matches: 1 }, round], rankMinutes: 1, putForwardMinutes: 1, responseMinutes: 1 } as unknown as BoxSession;
  assert.match(boxStartError(session, [["a"], ["b"]])!, /Set Round 2's groups first/, "one round without groups holds the whole box");
});

test("playing groups: a 4-some and a 3-some in Singles; the 3-some's third player plays with it, with no match", () => {
  const basis = { startDate: "2027-04-22", endDate: "2027-04-22", rounds: [] } as never;
  const ids = ["a", "b", "c", "d", "e", "f", "g"];
  const values = { roundsPerDay: { 0: 1 }, pickedCourses: { "0-0": { name: "Course" } }, teeTimes: { "0-0": ["08:00", ""] }, groupSizes: { "0-0": [4, 3] },
    compFormats: { "0-0": singles }, teeMatches: { "0-0": { 0: { a: [0], b: [1] }, 1: { a: [2], b: [3] }, 2: { a: [4], b: [5] } } },
    matchSelectionResults: { "0-0": [{ a: [0], b: [1] }, { a: [2], b: [3] }, { a: [4], b: [5] }] }, completedMatchDrafts: ["0-0"] };
  const groups = roundTeeGroups(values, basis, ids, 1);
  assert.deepEqual(groups.map((g) => g.players), [["a", "b", "c", "d"], ["e", "f", "g"]]);
  assert.deepEqual(groups.map((g) => g.at), ["2027-04-22T08:00", null], "a group needs no tee time");
  // The same round with no saved sizes is read the old way: matches two to a group, nobody added.
  assert.deepEqual(roundTeeGroups({ ...values, groupSizes: undefined }, basis, ids, 1).map((g) => g.players), [["a", "b", "c", "d"], ["e", "f"]]);
  // The tee sheet players see shows the same groups.
  const sheet = tripTeeSheet(values, basis, ids, true);
  assert.deepEqual(sheet[0].groups.map((g) => g.players), [["a", "b", "c", "d"], ["e", "f", "g"]]);
});
