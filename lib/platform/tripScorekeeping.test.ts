import { test } from "node:test";
import assert from "node:assert/strict";
import type { QueuedOp } from "./scoringQueue.ts";
import type { TripRoundScoring } from "./tripScoring.ts";
import { modeFromOldSwitch, scorekeeperRefusal, scorekeeperRows, scorekeeperSeat, scorekeeperSubmitFromJson, scorekeepingFromJson, type TripScorekeeping } from "./tripScorekeeping.ts";

const player = (profileId: string, displayName: string, playOrder: number, submittedAt: string | null = null) => ({ profileId, displayName, playOrder, side: null, attesterProfileId: null, submittedAt });
const entry = (who: string, hole: number, strokes: number, version = 1) => ({ scoredProfileId: who, enteredByProfileId: who, hole, strokes, putts: null, fairway: null, green: null, penaltyFairway: false, penaltyGreen: false, version });
const scoring = (entries: ReturnType<typeof entry>[] = []): TripRoundScoring => ({ roundId: "r", roundNumber: 1, attestationRequired: false,
  groups: [{ id: "g1", groupNumber: 1, lockedAt: null, players: [player("cam", "Cam Latto", 1), player("me", "Cade Barone", 2), player("jake", "Jake Hill", 3)] }], entries } as unknown as TripRoundScoring);
const keeping = (scorekeeperId: string | null = "cam"): TripScorekeeping => ({ mode: "scorekeeper", groups: [{ groupId: "g1", scorekeeperId }] });
const op = (scored: string, hole: number, strokes: number, status: QueuedOp["status"] = "pending"): QueuedOp => ({ key: `${scored}:${hole}`, opId: `${scored}-${hole}`, profileId: "cam", tripId: "t", roundNumber: 1,
  groupId: "g1", scoredProfileId: scored, kind: "keeper", entry: { hole, strokes }, baseVersion: 0, supersedes: [], clientUpdatedAt: "", status });

test("the mode nobody picked reads from the old attesting switch", () => {
  assert.equal(modeFromOldSwitch(true), "attesting");
  assert.equal(modeFromOldSwitch(undefined), "attesting");
  assert.equal(modeFromOldSwitch(false), "individual");
});

test("scorekeepingFromJson reads the server's answer and refuses anything odd", () => {
  assert.deepEqual(scorekeepingFromJson({ mode: "scorekeeper", groups: [{ groupId: "g1", scorekeeperId: "cam" }, { groupId: "g2" }] }),
    { mode: "scorekeeper", groups: [{ groupId: "g1", scorekeeperId: "cam" }, { groupId: "g2", scorekeeperId: null }] });
  assert.equal(scorekeepingFromJson({ mode: "keeper", groups: [] }), null);
  assert.equal(scorekeepingFromJson({ mode: "attesting" }), null);
  assert.equal(scorekeepingFromJson(null), null);
});

test("my seat in a Scorekeeper round: who keeps score, whether it's me, and who I keep", () => {
  const theirs = scorekeeperSeat(scoring(), keeping(), "me")!;
  assert.deepEqual([theirs.groupId, theirs.keeperId, theirs.iKeep, theirs.keeperName], ["g1", "cam", false, "Cam Latto"]);
  const mine = scorekeeperSeat(scoring(), keeping("me"), "me")!;
  assert.deepEqual([mine.iKeep, mine.others.map((p) => p.profileId)], [true, ["cam", "jake"]]);
  // A group the server hasn't listed yet: the same rule it uses, the first player.
  assert.equal(scorekeeperSeat(scoring(), { mode: "scorekeeper", groups: [] }, "me")!.keeperId, "cam");
  // Not a Scorekeeper round, no answer yet, or I'm not in a group.
  assert.equal(scorekeeperSeat(scoring(), { mode: "attesting", groups: [] }, "me"), null);
  assert.equal(scorekeeperSeat(scoring(), null, "me"), null);
  assert.equal(scorekeeperSeat(scoring(), keeping(), "stranger"), null);
});

test("the scorekeeper's rows: green once saved, grey while a number is still on the phone, never red", () => {
  const saved = Array.from({ length: 18 }, (_, i) => entry("me", i + 1, 4, 2));
  const others = [{ profileId: "me" }, { profileId: "jake" }];
  const all = scorekeeperRows(scoring(saved), others, [], true);
  assert.deepEqual([all.rows.me.done, all.rows.jake.done, all.rows.jake.open.length, all.ready, all.versions.me[0]], [true, false, 18, false, 2]);

  // A number still waiting to send shows on the sheet but is grey; a refused one never shows.
  const queued = scorekeeperRows(scoring(saved), others, [op("me", 3, 6), op("jake", 1, 5), op("jake", 2, 9, "rejected")], true);
  assert.deepEqual([queued.strokes.me[2], queued.rows.me.holes[2], queued.rows.me.holes[3], queued.strokes.jake[0], queued.strokes.jake[1]], [6, "open", "agreed", 5, null]);
  assert.equal(queued.rows.me.mismatch.length, 0);

  // Offline: nothing is green. Everyone saved and online: ready.
  assert.equal(scorekeeperRows(scoring(saved), [{ profileId: "me" }], [], false).rows.me.done, false);
  assert.equal(scorekeeperRows(scoring(saved), [{ profileId: "me" }], [], true).ready, true);
});

test("the group submit's answer is read safely and put in words", () => {
  const names = (id: string) => ({ jake: "Jake", me: "Cade" }[id] ?? "Player");
  const short = scorekeeperSubmitFromJson({ status: "rejected", reason: "incomplete", missing: [{ profileId: "jake", holes: [17, 18] }, { profileId: "me", holes: [4] }], scoring: null });
  assert.equal(short?.status, "rejected");
  assert.equal(scorekeeperRefusal(short as never, names), "Every player needs a score on every hole. Missing: Jake (holes 17 and 18); Cade (hole 4).");
  const stats = scorekeeperSubmitFromJson({ status: "rejected", reason: "stats", holes: [2, 3, 9] });
  assert.equal(scorekeeperRefusal(stats as never, names), "Finish your own stats on holes 2, 3 and 9 before submitting.");
  assert.match(scorekeeperRefusal(scorekeeperSubmitFromJson({ status: "rejected", reason: "inconsistent", holes: [3] }) as never, names), /Score & Putts are not possible on your hole 3/);
  assert.equal(scorekeeperSubmitFromJson({ status: "submitted", players: 3 })?.status, "submitted");
  // Anything this build doesn't know is never a success.
  assert.equal(scorekeeperSubmitFromJson({ status: "rejected", reason: "something-new" }), null);
  assert.equal(scorekeeperSubmitFromJson({ status: "rejected", reason: "incomplete", missing: [{ profileId: "jake", holes: [19] }] }), null);
  assert.equal(scorekeeperSubmitFromJson("ok"), null);
});
