import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
export type CoCaptain = { team: number; profileId: string };
/** The database validates current captain, membership and team on every read. */
export async function loadCoCaptains(tripId: string): Promise<CoCaptain[] | null> {
  const db = createSupabaseServiceRoleClient();
  const { data, error } = await db.from("golf_trip_co_captains").select("team_index,profile_id").eq("golf_trip_id", tripId);
  if (error) return null;
  const rows = (data ?? []) as { team_index: number; profile_id: string }[];
  const checked = await Promise.all(rows.map(async row => ({ row, result: await db.rpc("golf_trip_valid_co_captain", { p_trip: tripId, p_team: row.team_index, p_profile: row.profile_id }) })));
  if (checked.some(c => c.result.error)) return null;
  return checked.filter(c => c.result.data === true).map(({ row }) => ({ team: row.team_index, profileId: row.profile_id }));
}
