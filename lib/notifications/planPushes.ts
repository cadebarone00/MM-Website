import "server-only";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { planName, type SharedPlan } from "@/lib/platform/sharedTripPlans";
import { sendPush } from "./pushServer.ts";
import { inBackground } from "./background.ts";

/**
 * Shared itinerary plan notifications (project_specs.md "Itinerary: real Invite + organizer Save & Assign"): Plan invite,
 * Plan assigned, Plan changed, Plan cancelled. Sent right after the change saved, without waiting (a failure never
 * changes what the sender sees). People are trip member ids; their accounts come from the trip.
 */
const quietly = inBackground; // kept running until sent

function context(trip: SavedGolfTrip, ownerMemberId: string, plan: Pick<SharedPlan, "items">) {
  const owner = trip.members.find((m) => m.id === ownerMemberId);
  return { values: { Player: owner?.displayName?.trim() || "Someone", Plan: planName(plan.items), Trip: trip.trip.name, "Trip ID": trip.trip.id }, ownerProfile: owner?.profileId ?? null };
}
const profilesOf = (trip: SavedGolfTrip, memberIds: string[], skip: string | null) =>
  memberIds.map((id) => trip.members.find((m) => m.id === id)?.profileId ?? null).filter((id): id is string => !!id && id !== skip);

/** Save & Send / Save & Assign: the newly invited get Plan invite, the newly assigned get Plan assigned. */
export function pushPlanShared(trip: SavedGolfTrip, plan: SharedPlan, invited: string[], assigned: string[]) {
  const { values, ownerProfile } = context(trip, plan.ownerMemberId, plan);
  const groupId = `plan:${plan.id}`;
  const inv = profilesOf(trip, invited, ownerProfile), asg = profilesOf(trip, assigned, ownerProfile);
  if (inv.length) quietly(() => sendPush({ to: inv, kind: "planInvite", values, groupId }));
  if (asg.length) quietly(() => sendPush({ to: asg, kind: "planAssigned", values, groupId }));
}

/** The owner edited it: everyone still on it hears what changed. */
export function pushPlanChanged(trip: SavedGolfTrip, plan: SharedPlan, people: string[], change: string) {
  const { values, ownerProfile } = context(trip, plan.ownerMemberId, plan);
  const to = profilesOf(trip, people, ownerProfile);
  if (to.length) quietly(() => sendPush({ to, kind: "planChanged", values: { ...values, Change: change }, groupId: `plan:${plan.id}` }));
}

/** The owner deleted it: everyone still on it hears it's off their itinerary. */
export function pushPlanCancelled(trip: SavedGolfTrip, plan: SharedPlan, people: string[]) {
  const { values, ownerProfile } = context(trip, plan.ownerMemberId, plan);
  const to = profilesOf(trip, people, ownerProfile);
  if (to.length) quietly(() => sendPush({ to, kind: "planCancelled", values, groupId: `plan:${plan.id}` }));
}
