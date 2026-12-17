import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { sideDistancesFromJson, type SideDistance, type SideSave } from "./tripSideGames.ts";

/**
 * Server side of Longest Drive / Closest to the Pin (supabase/golf_trip_side_distances.sql). The player acting is always
 * the signed-in profile; the database decides what they may change. Never import this from a client component.
 */
type Answer = { ok: true; distances: SideDistance[] } | { ok: false; status: number; error: string };

function answer(data: unknown, error: { code?: string; message?: string } | null): Answer {
  if (error) {
    if (error.code === "P0001" && error.message) return { ok: false, status: 400, error: error.message };
    if (error.code === "42883" || error.code === "42P01") return { ok: false, status: 503, error: "Longest Drive and Closest to the Pin aren't set up yet." };
    return { ok: false, status: 500, error: "Couldn't save. Try again." };
  }
  if (data === null) return { ok: false, status: 404, error: "Trip not found." };
  const distances = sideDistancesFromJson(data);
  return distances ? { ok: true, distances } : { ok: false, status: 500, error: "Couldn't load the distances." };
}

export async function getSideDistances(profileId: string, tripId: string): Promise<Answer> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("get_golf_trip_side_distances", { p_profile: profileId, p_trip: tripId });
  return answer(data, error);
}

export async function saveSideDistance(profileId: string, tripId: string, save: SideSave): Promise<Answer> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("save_golf_trip_side_distance", {
    p_profile: profileId, p_trip: tripId, p_round: save.round, p_hole: save.hole, p_kind: save.kind, p_player: save.playerId, p_distance: save.distance,
  });
  return answer(data, error);
}
