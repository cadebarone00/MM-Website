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
