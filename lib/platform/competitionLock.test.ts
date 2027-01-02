import { test } from "node:test";
import assert from "node:assert/strict";
import { compLocks, competitionLockError, competitionRundown, locksOnTurnOn, newCompetitionPatch } from "./competitionLock.ts";
import { tripSchedule } from "./tripScheduleView.ts";

// Round Moments Step 5d: the competition lock.
const basis = { startDate: "2027-04-22", endDate: "2027-04-24", rounds: [1, 2, 3].map((n) => ({ roundNumber: n, dayNumber: n, playDate: `2027-04-2${n + 1}`, courseName: `Course ${n}` })) } as never;
const keys = tripSchedule({ dayCount: 3 }, basis).slots.map((s) => s.key);
const singles = { format: "Singles", matchType: "Match Play", pointsPerMatch: 1, nassau: false, scoring: "Gross", players: 4 };
const base = (over: Record<string, unknown> = {}) => ({ dayCount: 3, localCompetitionType: { team: "2 Teams", individual: "Stroke Play" }, teamWinBy: "points",
  submittedTeams: [[0, 1], [2, 3]], teamNames: ["Maroon", "Gold"], compFormats: Object.fromEntries(keys.map((k) => [k, singles])), ...over });

test("locks once a counting round is turned on; a round left out of the comp doesn't lock it", () => {
  assert.deepEqual(compLocks(base(), basis, []), { team: false, individual: false });
  assert.deepEqual(compLocks(base(), basis, [1]), { team: true, individual: true });
  assert.deepEqual(compLocks(base({ compRounds: { [keys[0]]: false } }), basis, [1]), { team: false, individual: false }, "practice round");
  assert.deepEqual(compLocks(base({ localCompetitionType: { team: null, individual: "Stroke Play" } }), basis, [1]), { team: false, individual: true });
  assert.equal(locksOnTurnOn(base(), basis, [], 1), true, "Round 1 → rundown first");
  assert.equal(locksOnTurnOn(base(), basis, [1], 2), false, "already locked");
  assert.equal(locksOnTurnOn(base({ compRounds: { [keys[0]]: false } }), basis, [], 1), false, "practice round");
});

test("after the lock: type, teams, how it's won and started rounds' formats are refused; later rounds stay editable", () => {
  const before = base();
  assert.equal(competitionLockError(before, base(), basis, []), null, "nothing locked before Round 1");
  assert.match(competitionLockError(before, base({ submittedTeams: [[0, 2], [1, 3]] }), basis, [1])!, /teams are locked/);
  assert.match(competitionLockError(before, base({ teamWinBy: "strokes" }), basis, [1])!, /how it's won/);
  assert.match(competitionLockError(before, base({ localCompetitionType: { team: "Pairs", individual: "Stroke Play" } }), basis, [1])!, /type can't change/);
  assert.match(competitionLockError(before, base({ localCompetitionType: { team: "2 Teams", individual: "Stableford" } }), basis, [1])!, /individual competition/);
  const formats = (k: string, over: object) => base({ compFormats: { ...before.compFormats, [k]: { ...singles, ...over } } });
  assert.match(competitionLockError(before, formats(keys[0], { pointsPerMatch: 2 }), basis, [1])!, /Round 1 has started/);
  assert.equal(competitionLockError(before, formats(keys[2], { format: "Fourball" }), basis, [1]), null, "Round 3 not started: editable");
  assert.match(competitionLockError(before, base({ teamNames: ["Maroon", "Gold Rush"] }), basis, [1])!, /names and colors are locked/);
  assert.match(competitionLockError(before, base({ teamColors: ["green", "white"] }), basis, [1])!, /names and colors are locked/);
  assert.match(competitionLockError(base({ teamsSaved: true }), base({ teamsSaved: false }), basis, [1])!, /teams are locked/);
  assert.equal(competitionLockError(before, base({ teamNames: ["New", "Names"], teamColors: ["green", "white"] }), basis, []), null);
  assert.equal(competitionLockError(before, base({ compRounds: { [keys[0]]: false } }), basis, [1]), null, "Don't count it is allowed");
  // Individual comp per round (owner 2026-12-29): locked on a started round, free on a later one.
  assert.match(competitionLockError(before, base({ indiRounds: { [keys[0]]: false } }), basis, [1])!, /counts for the Individual is locked/);
  assert.equal(competitionLockError(before, base({ indiRounds: { [keys[2]]: false } }), basis, [1]), null, "Round 3 not started: editable");
  assert.equal(competitionLockError(before, base({ indiRounds: { [keys[0]]: true } }), basis, [1]), null, "same thing saved again");
});

test("switching type after the lock: the new-competition patch takes started rounds out, so it's allowed", () => {
  const before = base();
  const patch = newCompetitionPatch(before, basis, [1, 2], "team", "Pairs");
  assert.deepEqual(patch.compRounds, { [keys[0]]: false, [keys[1]]: false });
  assert.equal(competitionLockError(before, { ...before, ...patch }, basis, [1, 2]), null);
});

test("rundown: type, teams with players, how it's won, each counting round", () => {
  const r = competitionRundown(base({ compRounds: { [keys[2]]: false } }), basis, ["a", "b", "c", "d"], new Map([["a", "Cade"], ["b", "Cam"], ["c", "Jake"], ["d", "Drew"]]));
  assert.deepEqual(r.team, { type: "Teams", teams: [{ name: "Maroon", players: ["Cade", "Cam"] }, { name: "Gold", players: ["Jake", "Drew"] }], wonBy: "Points per match" });
  assert.deepEqual(r.individual, { type: "Stroke Play" });
  assert.deepEqual(r.rounds.map((x) => [x.number, x.format, x.detail]), [[1, "Singles", "1 point a match, Gross"], [2, "Singles", "1 point a match, Gross"]]);
});

test("a withdrawal that left a team short (owner 2027-01-02): a started Counting Scores round may drop its count, and only that", () => {
  const counting = { format: "Counting Scores", matchType: "Stroke Play", pointsPerMatch: 1, nassau: false, scoring: "Gross", players: 4, count: 2 };
  const before = base({ compFormats: { ...base().compFormats, [keys[0]]: counting } });
  const down = base({ compFormats: { ...base().compFormats, [keys[0]]: { ...counting, count: 1 } } });
  assert.match(competitionLockError(before, down, basis, [1])!, /format and points are locked/, "no withdrawal: still locked");
  assert.equal(competitionLockError(before, down, basis, [1], { [keys[0]]: 1 }), null, "the count both teams can still post");
  const other = base({ compFormats: { ...base().compFormats, [keys[0]]: { ...counting, count: 1, scoring: "Net" } } });
  assert.match(competitionLockError(before, other, basis, [1], { [keys[0]]: 1 })!, /locked/, "nothing else may change with it");
  assert.match(competitionLockError(before, base({ compFormats: { ...base().compFormats, [keys[0]]: { ...counting, count: 3 } } }), basis, [1], { [keys[0]]: 1 })!, /locked/, "only down to that count");
});
