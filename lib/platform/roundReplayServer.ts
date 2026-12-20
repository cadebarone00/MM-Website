import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getCurrentProfileForRequest, tripProfileId } from "@/lib/profile/currentProfile";
import type { ReplayRow, RoundReplayDeps } from "./roundReplayApi";

/** A table PostgREST cannot find yet (supabase/round_hole_shots.sql not run). */
const MISSING = new Set(["42P01", "PGRST205"]);

/**
 * The replay route's deps (supabase/round_hole_shots.sql, service role only). The query itself is filtered to the
 * signed-in profile, so only the caller's own rows are ever read.
 */
export function replayDeps(request: Request): RoundReplayDeps {
  return {
    profileId: () => getCurrentProfileForRequest(request).then(tripProfileId),
    async latestShots(profileId, hole, limit) {
      const { data, error } = await createSupabaseServiceRoleClient().from("round_hole_shots")
        .select("round_id, shots, updated_at")
        .eq("profile_id", profileId).eq("scope", "play").eq("hole", hole)
        .order("updated_at", { ascending: false }).limit(limit);
      if (error) {
        if (error.code && MISSING.has(error.code)) return "not_set_up";
        console.error("Round replay read failed:", error.code, error.message);
        throw new Error("Round replay read failed.");
      }
      return ((data ?? []) as { round_id?: unknown; shots?: unknown; updated_at?: unknown }[])
        .map((row): ReplayRow => ({ roundId: row.round_id, shots: row.shots, updatedAt: row.updated_at }));
    },
  };
}
