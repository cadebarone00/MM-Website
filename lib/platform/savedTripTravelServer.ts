import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { SavedGolfTrip, GolfTripViewer } from "./golfTripCreate";
import { privateTripTravel, validPrivateTravel, type SavedTravelSnapshot } from "./savedTripTravel";
import { coOrganizerIds } from "./golfTripCoOrganizersServer";
import { mergeSharedPlan } from "./sharedTripPlans";
import { loadSharedPlans } from "./sharedTripPlansServer";
export async function loadSavedTripTravel(trip: SavedGolfTrip, viewer: GolfTripViewer): Promise<SavedTravelSnapshot> {
  const travel = privateTripTravel(trip, viewer);
  const { data, error } = await createSupabaseServiceRoleClient().from("golf_trip_personal_plans").select("payload,revision").eq("golf_trip_id", trip.trip.id).eq("profile_id", viewer.profileId).maybeSingle();
  if (error) return { travel, revision: 0, available: false };
  const mine = data && validPrivateTravel(data.payload, viewer.memberId) ? { ...travel, ...data.payload } : travel;
  // Shared plans I made or I'm on (invites / assignments; nothing before golf_trip_shared_plans.sql is run).
  const shared = await loadSharedPlans(trip.trip.id, viewer.memberId);
  const coOrganizers = viewer.isOrganizer ? [] : await coOrganizerIds(trip.trip.id);
  return { travel: Array.isArray(shared) ? shared.reduce(mergeSharedPlan, mine) : mine, revision: data?.revision ?? 0, available: true, canAssign: viewer.isOrganizer || !!coOrganizers?.includes(viewer.memberId) };
}
