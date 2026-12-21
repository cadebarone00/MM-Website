import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getCurrentProfileForRequest, tripProfileId } from "@/lib/profile/currentProfile";
import type { GpsSimDeps } from "./gpsSimRoundApi";

/** A table or function PostgREST cannot find yet (supabase/gps_sim_rounds.sql not run). */
const MISSING = new Set(["42P01", "PGRST205", "PGRST202", "42883"]);

/**
 * The simulator round on the server (supabase/gps_sim_rounds.sql, service role only). Every call is for the signed-in
 * person's own row: the profile id comes from the session, never from the request body.
 */
export function gpsSimDeps(request: Request): GpsSimDeps {
  const db = () => createSupabaseServiceRoleClient();
  const failed = (what: string, error: { code?: string; message?: string }): "not_set_up" => {
    if (error.code && MISSING.has(error.code)) return "not_set_up";
    console.error(`Simulator round ${what} failed:`, error.code, error.message);
    throw new Error(`Simulator round ${what} failed.`);
  };
  return {
    profileId: () => getCurrentProfileForRequest(request).then(tripProfileId),
    async read(profileId) {
      const { data, error } = await db().from("gps_sim_rounds").select("course_ref, holes, updated_at").eq("profile_id", profileId).maybeSingle();
      if (error) return failed("read", error);
      const row = data as { course_ref?: unknown; holes?: unknown; updated_at?: unknown } | null;
      return row ? { courseRef: row.course_ref, holes: row.holes, updatedAt: row.updated_at } : null;
    },
    async saveHole(profileId, courseRef, hole) {
      const { error } = await db().rpc("save_gps_sim_hole", { p_profile: profileId, p_course: courseRef, p_hole: hole.hole, p_shots: hole });
      return error ? failed("save", error) : "ok";
    },
    async clear(profileId) {
      const { error } = await db().from("gps_sim_rounds").delete().eq("profile_id", profileId);
      return error ? failed("clear", error) : "ok";
    },
  };
}
