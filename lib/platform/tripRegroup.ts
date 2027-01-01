import { validateScoringAssignments } from "./scoringAssignments.ts";
import { tripGroupsPayload, type TripScoringGroup } from "./tripScoring.ts";
import type { SavedGolfTrip } from "./golfTripCreate.ts";

/** A reviewable group change. Identical player sets keep their existing group and assignments. */
export function planTripRegroup(members: SavedGolfTrip["members"], teeGroups: string[][], saved: TripScoringGroup[]) {
  const proposed = tripGroupsPayload(members, teeGroups);
  const unused = new Set(saved.map(group => group.id));
  const groups = proposed.map(group => {
    const ids = new Set(group.players.map(player => player.profileId));
    const old = saved.find(candidate => unused.has(candidate.id) && candidate.players.length === ids.size && candidate.players.every(player => ids.has(player.profileId)));
    if (!old) return { existingGroupId: null, startHole: 1, players: group.players, preserved: false };
    unused.delete(old.id);
    const assignments = old.players.map(player => ({ playerId: player.profileId, attesterId: player.attesterProfileId ?? "" }));
    const valid = validateScoringAssignments([...ids], assignments).ok;
    const byId = new Map(old.players.map(player => [player.profileId, player]));
    return { existingGroupId: old.id, startHole: old.startHole ?? 1, preserved: true,
      players: group.players.map(player => ({ ...player, side: byId.get(player.profileId)?.side ?? null,
        attesterProfileId: valid ? byId.get(player.profileId)!.attesterProfileId : player.attesterProfileId })) };
  });
  return { groups, removedGroupIds: [...unused] };
}

/** The saved groups exactly as the database compares them before a regroup (apply_trip_regroup's p_expected). */
export function regroupSnapshot(saved: TripScoringGroup[]) {
  return [...saved].sort((a, b) => a.groupNumber - b.groupNumber).map(group => ({ id: group.id, number: group.groupNumber, startHole: group.startHole ?? 1,
    players: [...group.players].sort((a, b) => a.playOrder - b.playOrder).map(player => ({ profileId: player.profileId, attesterProfileId: player.attesterProfileId, side: player.side })) }));
}

/** Would this plan change anything? No: every group is kept as it is and none is removed. */
export function regroupChanges(plan: ReturnType<typeof planTripRegroup>): boolean {
  return plan.removedGroupIds.length > 0 || plan.groups.some(group => !group.preserved);
}
