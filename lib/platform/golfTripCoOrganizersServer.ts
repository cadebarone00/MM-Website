import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

/** Missing or inaccessible role storage fails closed. */
export async function coOrganizerIds(tripId: string): Promise<string[] | null> {
  const { data, error } = await createSupabaseServiceRoleClient().from("golf_trip_co_organizers").select("member_id").eq("golf_trip_id", tripId);
  return error ? null : (data ?? []).map((row: { member_id: string }) => row.member_id);
}

/**
 * May this viewer change the trip's settings and round pars? The organizer, and (owner 2026-12-16, project_specs.md
 * "Golf Schedule lives only in the ☰ menu") co-organizers, so they can run the Golf Schedule. Fails closed.
 */
export async function canEditTripSetup(tripId: string, viewer: { isOrganizer: boolean; memberId: string }): Promise<boolean> {
  if (viewer.isOrganizer) return true;
  return !!(await coOrganizerIds(tripId))?.includes(viewer.memberId);
}
