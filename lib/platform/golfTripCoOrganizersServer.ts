import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

/** Missing or inaccessible role storage fails closed. */
export async function coOrganizerIds(tripId: string): Promise<string[] | null> {
  const { data, error } = await createSupabaseServiceRoleClient().from("golf_trip_co_organizers").select("member_id").eq("golf_trip_id", tripId);
  return error ? null : (data ?? []).map((row: { member_id: string }) => row.member_id);
}
