import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getCurrentProfileForRequest, tripProfileId } from "@/lib/profile/currentProfile";
import { parseHoleShots } from "./golfGps/shots/parse";
import type { HoleShots } from "./golfGps/shots/model";
import type { MarkerScope } from "./golfGps/shots/markers";
import { markerDeps, markerFailure } from "./roundMarkersServer";
import { loadSharedRound } from "./sharedRoundSave";
import type { RoundShotsDeps } from "./roundShotsApi";

/**
 * A golfer's dropped GPS shots on a round, on the server (supabase/round_hole_shots.sql). The database decides who may
 * save; this file calls its two functions with the signed-in person's id (never one from the request body). A table or
 * function the owner has not installed yet is "not_set_up", never a crash. Same error mapping as tees and pins.
 */

type ShotsRow = { hole?: unknown; shots?: unknown };

/** My saved shots on this round, by hole. Rows that fail parseHoleShots (or name another hole) are skipped. A round I may not see is an empty list. */
export async function listRoundShots(profileId: string, scope: MarkerScope, roundId: string): Promise<HoleShots[] | "not_set_up"> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("round_hole_shots_for", { p_profile: profileId, p_scope: scope, p_round: roundId });
  if (error) {
    const failure = markerFailure(error);
    return failure === "not_set_up" ? failure : [];
  }
  return ((data ?? []) as ShotsRow[]).flatMap((row) => {
    const hole = parseHoleShots(row.shots);
    return hole && hole.hole === row.hole ? [hole] : [];
  });
}

export async function saveRoundShots(profileId: string, scope: MarkerScope, roundId: string, hole: HoleShots): ReturnType<RoundShotsDeps["save"]> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("save_round_hole_shots", {
    p_profile: profileId, p_scope: scope, p_round: roundId, p_hole: hole.hole, p_shots: hole,
  });
  if (error) return markerFailure(error);
  if ((data as { status?: unknown } | null)?.status === "saved") return "saved";
  console.error("Round shots save answered something unexpected.");
  throw new Error("Round shots call failed.");
}

/** The handler's deps for one request on one Play round. */
export function playShotsDeps(request: Request, roundId: string): RoundShotsDeps {
  let who: Promise<string | null> | null = null;
  const profileId = () => (who ??= getCurrentProfileForRequest(request).then(tripProfileId));
  return {
    profileId,
    async roundVisible() {
      const me = await profileId();
      // loadSharedRound refuses an id that is not a round id.
      return me ? (await loadSharedRound(me, roundId)) !== null : false;
    },
    list: (me) => listRoundShots(me, "play", roundId),
    save: (me, hole) => saveRoundShots(me, "play", roundId, hole),
  };
}

/** The handler's deps for one request on one trip round: the round must be on a trip this golfer is on. */
export function tripShotsDeps(request: Request, tripId: string, roundId: string): RoundShotsDeps {
  const round = markerDeps(request, { scope: "trip", tripId, roundId });
  return {
    profileId: round.profileId,
    roundVisible: async () => (await round.course()) !== null,
    list: (me) => listRoundShots(me, "trip", roundId),
    save: (me, hole) => saveRoundShots(me, "trip", roundId, hole),
  };
}
