import { test } from "node:test";
import assert from "node:assert/strict";
import { planTripRegroup } from "./tripRegroup.ts";
import type { SavedGolfTrip } from "./golfTripCreate.ts";
import type { TripScoringGroup } from "./tripScoring.ts";

const members = ["a", "b", "c", "d", "e"].map(id => ({ id, profileId: id, displayName: id, email: null, role: "member", invitationStatus: "accepted" })) as SavedGolfTrip["members"];
const player = (id: string, attester: string, playOrder: number) => ({ profileId: id, displayName: id, playOrder, attesterProfileId: attester, side: null, submittedAt: null });
const existing: TripScoringGroup[] = [{ id: "old", groupNumber: 1, lockedAt: null, startHole: 7, players: [player("a", "b", 1), player("b", "a", 2)] },
  { id: "second", groupNumber: 2, lockedAt: null, startHole: 10, players: [player("c", "d", 1), player("d", "c", 2)] }];

test("regroup preserves exact groups, custom start holes and organizer assignments despite player order", () => {
  const plan = planTripRegroup(members.slice(0, 4), [["d", "c"], ["b", "a"]], existing);
  assert.deepEqual(plan.groups.map(g => [g.existingGroupId, g.startHole]), [["second", 10], ["old", 7]]);
  assert.deepEqual(plan.groups[0].players.map(p => [p.profileId, p.attesterProfileId]), [["d", "c"], ["c", "d"]]);
  assert.deepEqual(plan.removedGroupIds, []);
});

test("a changed roster makes a new valid assignment and identifies replaced groups", () => {
  const plan = planTripRegroup(members, [["a", "b"], ["c", "d", "e"]], existing);
  assert.equal(plan.groups[0].existingGroupId, "old");
  assert.equal(plan.groups[1].existingGroupId, null);
  assert.deepEqual(plan.removedGroupIds, ["second"]);
  const players = plan.groups[1].players;
  assert.equal(new Set(players.map(p => p.attesterProfileId)).size, 3);
  assert.ok(players.every(p => p.profileId !== p.attesterProfileId));
});

// Owner 2026-12-31: playing groups made early (the roster in order) follow the pairings once they are set.
test("automatic regroup: nothing to do when the groups already match; a change when the pairings differ", async () => {
  const { regroupChanges, regroupSnapshot } = await import("./tripRegroup.ts");
  const four = members.slice(0, 4);
  assert.equal(regroupChanges(planTripRegroup(four, [["b", "a"], ["d", "c"]], existing)), false, "same groups, any order: left alone");
  assert.equal(regroupChanges(planTripRegroup(four, [], [{ id: "all", groupNumber: 1, lockedAt: null, players: ["a", "b", "c", "d"].map((id, i) => player(id, "a", i + 1)) }])), false, "nothing set yet: the roster as it is");
  const plan = planTripRegroup(four, [["a", "c"], ["b", "d"]], existing);
  assert.equal(regroupChanges(plan), true);
  assert.deepEqual(plan.groups.map(g => g.players.map(p => p.profileId).sort()), [["a", "c"], ["b", "d"]]);
  assert.deepEqual(regroupSnapshot([existing[1], existing[0]]).map(g => [g.id, g.number, g.startHole, g.players.map(p => p.profileId)]), [["old", 1, 7, ["a", "b"]], ["second", 2, 10, ["c", "d"]]]);
});
