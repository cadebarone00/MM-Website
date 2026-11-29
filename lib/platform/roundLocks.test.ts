import { test } from "node:test";
import assert from "node:assert/strict";
import { roundLocks } from "./roundLocks.ts";
import { groupsFromTees, withTeeTimes, type TripRoundScoring } from "./tripScoring.ts";

const slot = { key: "1-0", number: 2, date: "2027-04-23" };
const player = (profileId: string, playOrder: number) => ({ profileId, displayName: profileId, playOrder, side: null, attesterProfileId: null, submittedAt: null });
const scoring = (starts: (string | null)[]): TripRoundScoring => ({
  roundId: "r", roundNumber: 2, entries: [],
  groups: starts.map((startedAt, i) => ({ id: `g${i}`, groupNumber: i + 1, lockedAt: null, players: [player(`a${i}`, 1), player(`b${i}`, 2)], startedAt, startedBy: startedAt ? `a${i}` : null, teeIndex: i, teeAt: null })),
});

test("before its day nothing is locked; after its day everything is", () => {
  assert.equal(roundLocks(slot, "2027-04-22", null, {}).round, false);
  const past = roundLocks(slot, "2027-04-24", null, {});
  assert.equal(past.round, true);
  assert.equal(past.tee(0), true);
  assert.equal(past.lockable, true);
});

test("on its day: nothing until a group starts (no more 'locked once its day has come')", () => {
  const locks = roundLocks(slot, "2027-04-23", scoring([null, null]), {});
  assert.equal(locks.round, false);
  assert.equal(locks.tee(0), false);
  assert.equal(locks.reason, null);
});

test("a group starting locks its own tee time and the round's shared settings; other groups keep theirs", () => {
  const locks = roundLocks(slot, "2027-04-23", scoring(["2027-04-23T15:40:00Z", null]), {});
  assert.equal(locks.round, true);
  assert.equal(locks.tee(0), true);
  assert.equal(locks.tee(1), false);
  assert.equal(locks.reason, "Locked: Group 1 has started.");
});

test("the organizer's unlock opens everything until Lock again", () => {
  const locks = roundLocks(slot, "2027-04-23", scoring(["2027-04-23T15:40:00Z", "2027-04-23T15:50:00Z"]), { "1-0": true });
  assert.equal(locks.round, false);
  assert.equal(locks.tee(1), false);
  assert.equal(locks.unlocked, true);
  assert.equal(locks.lockable, true);
});

test("a database without Start round: groups count as started (old rule kept: locked once scoring is set up)", () => {
  const old = scoring([null]);
  delete old.groups[0].startedAt;
  assert.equal(roundLocks(slot, "2027-04-23", old, {}).round, true);
});

test("scoring groups follow the tee times; a lone player joins the group before", () => {
  const ids = ["o", "p1", "p2", "p3", "p4", "p5"];
  assert.deepEqual(groupsFromTees(ids, [["p1", "p2"], ["p3", "o", "p4"]]), [["p1", "p2"], ["p3", "o", "p4", "p5"]], "a lone leftover joins the last group");
  assert.deepEqual(groupsFromTees(ids, []), [["o", "p1", "p2", "p3"], ["p4", "p5"]], "no tee times: member order in fours");
  assert.deepEqual(groupsFromTees(ids, [["p1"], ["p2", "p3", "p4", "p5", "o"]]), [["p2", "p3", "p4", "p5", "o", "p1"]], "a lone first group joins the next");
  assert.deepEqual(groupsFromTees(["o", "p1"], [["x", "o", "p1"]]), [["o", "p1"]], "people not on the trip are skipped");
  const tees = [{ at: "2027-04-23T10:44", players: ["b0", "a0"] }, { at: "2027-04-23T10:54", players: ["a1", "b1"] }];
  const marked = withTeeTimes(scoring([null, null]), tees);
  assert.deepEqual(marked.groups.map((g) => [g.teeIndex, g.teeAt]), [[0, "2027-04-23T10:44"], [1, "2027-04-23T10:54"]]);
});
