import type { SavedGolfTrip } from "./golfTripCreate";
import { planTripRegroup, regroupChanges, regroupSnapshot } from "./tripRegroup";
import { getTripRoundScoring, teeGroupsFor } from "./tripScoringServer";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

/**
 * Playing groups follow the round's groups and pairings by themselves (owner 2026-12-31). A round's playing groups are
 * made the first time anyone opens it (the roster in fours when nothing is set yet) and used to stay that way until the
 * organizer tapped Regroup. Now, whenever the round's groups, tee times or matches are saved, playing groups that exist
 * and haven't started are rebuilt from them: the same plan and the same database step as Trip Settings → Regroup.
 *
 * Never changes a round that has started: the database refuses once any group has pressed Start, has a score in or a
 * card submitted, and so does this. A round with no playing groups yet is left alone (they are made from the same
 * groups when it opens). Best effort: a failure changes nothing and never fails the save that called it; the organizer's
 * Regroup button still works. `actorId` must be the organizer (or a co-organizer the database lets regroup).
 */
export async function followRoundGroups(actorId: string, trip: SavedGolfTrip, roundNumbers: number[]): Promise<void> {
  for (const roundNumber of [...new Set(roundNumbers)]) {
    try {
      const scoring = await getTripRoundScoring(actorId, trip.trip.id, roundNumber);
      if (!scoring || scoring === "failed" || !scoring.groups.length) continue;
      if (scoring.entries.length || scoring.groups.some(group => group.startedAt !== null || group.lockedAt !== null || group.players.some(player => !!player.submittedAt))) continue;
      const tees = await teeGroupsFor(trip, roundNumber, true);
      const plan = planTripRegroup(trip.members, tees.map(tee => tee.players), scoring.groups);
      if (!regroupChanges(plan)) continue;
      const { error } = await createSupabaseServiceRoleClient().rpc("apply_trip_regroup", { p_actor: actorId, p_trip: trip.trip.id,
        p_round: roundNumber, p_expected: regroupSnapshot(scoring.groups), p_groups: plan.groups });
      if (error) console.error("followRoundGroups: regroup refused:", roundNumber, error.code, error.message);
    } catch (error) {
      console.error("followRoundGroups failed:", roundNumber, error instanceof Error ? error.message : error);
    }
  }
}
