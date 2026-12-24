import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { tripModForCode, tripModForCodes, type TripMod } from "./tripMods";

/**
 * A trip's Mod (owner 2026-12-24): its own assigned Trip ID, or any trip in the same trip folder (supabase/trip_folders.sql),
 * so every Maroon Masters year, played or imported, gets the maroon look. Only a folder's owner can add trips to it.
 * Never throws: a database without trip folders (or a failed read) falls back to the trip's own code.
 */
export async function tripModOf(tripId: string, ownCode: string | null | undefined): Promise<TripMod | null> {
  const own = tripModForCode(ownCode);
  if (own) return own;
  const db = createSupabaseServiceRoleClient();
  const row = await db.from("golf_trips").select("folder_id").eq("id", tripId).maybeSingle();
  const folderId = (row.data as { folder_id?: string | null } | null)?.folder_id;
  if (row.error || !folderId) return null;
  const all = await db.from("golf_trips").select("trip_code").eq("folder_id", folderId);
  if (all.error) return null;
  return tripModForCodes(((all.data ?? []) as { trip_code: string | null }[]).map((r) => r.trip_code));
}
