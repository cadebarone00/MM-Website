import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { opResultsFromJson, type HoleOpInput } from "./tripScoring.ts";
import { scoringFailure } from "./tripScoringServer.ts";
import { withPressDecisions } from "./tripPressServer";
import { scorekeeperSubmitFromJson, scorekeepingFromJson, type ScoringMode, type TripScorekeeping } from "./tripScorekeeping.ts";

/**
 * Scorekeeper on trips, server side (owner 2026-12-30; supabase/golf_trip_scorekeeper.sql). Service-role key, always
 * as the signed-in profile; the database decides who may do what. Never import this from a client component.
 * "not_installed" = that SQL file hasn't been run yet: the app then offers only Individual and Attesting.
 */
const missing = (error: { code?: string } | null) => error?.code === "PGRST202" || error?.code === "42883";

/** How the round is scored and each group's scorekeeper. null = not on the trip / no such round. */
export async function getTripScorekeeping(profileId: string, tripId: string, roundNumber: number): Promise<TripScorekeeping | null | "not_installed" | "failed"> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("get_trip_scorekeeping", { p_profile: profileId, p_trip: tripId, p_round_number: roundNumber });
  if (error) { if (missing(error)) return "not_installed"; console.error("get_trip_scorekeeping failed:", error.message); return "failed"; }
  return data === null ? null : scorekeepingFromJson(data) ?? "failed";
}

type Answer<T> = ({ ok: true } & T) | { ok: false; status: number; error: string; reason?: "locked" };
const refusal = (error: { code?: string; message?: string }): { ok: false; status: number; error: string; reason?: "locked" } =>
  missing(error) ? { ok: false, status: 503, error: "Scorekeeper rounds aren't set up yet." }
    // The function's own messages are written for the player ("Choose Scorekeeper, Individual or Attesting." …).
    : error.code === "22023" ? { ok: false, status: 409, error: error.message ?? "That can't be changed now." }
    : { ok: false, ...scoringFailure(error) };

/** The organizer picks how a round is scored (until it starts). */
export async function setTripScoringMode(profileId: string, tripId: string, roundNumber: number, mode: ScoringMode): Promise<Answer<{ mode: ScoringMode }>> {
  const { error } = await createSupabaseServiceRoleClient().rpc("set_trip_scoring_mode", { p_actor: profileId, p_trip: tripId, p_round: roundNumber, p_mode: mode });
  return error ? refusal(error) : { ok: true, mode };
}

/** The organizer picks a group's scorekeeper. */
export async function setTripGroupScorekeeper(profileId: string, tripId: string, groupId: string, keeperId: string): Promise<Answer<{ scorekeeperId: string }>> {
  const { error } = await createSupabaseServiceRoleClient().rpc("set_trip_group_scorekeeper", { p_actor: profileId, p_trip: tripId, p_group: groupId, p_keeper: keeperId });
  return error ? refusal(error) : { ok: true, scorekeeperId: keeperId };
}

/** The scorekeeper's queued scores for another player in their group (the same answer shape as saveTripHoleOps). */
export async function saveScorekeeperHoleOps(profileId: string, groupId: string, scoredProfileId: string, ops: HoleOpInput[]) {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("save_scorekeeper_hole_ops", { p_profile: profileId, p_group: groupId, p_scored: scoredProfileId, p_ops: ops });
  if (error) return refusal(error);
  const answer = opResultsFromJson(data);
  if (answer?.scoring) answer.scoring = (await withPressDecisions(answer.scoring, profileId)) ?? answer.scoring;
  return answer ? { ok: true as const, ...answer } : { ok: false as const, status: 500, error: "Couldn't save the score. Try again." };
}

/** The scorekeeper submits the round for the whole group. */
export async function submitScorekeeperGroup(profileId: string, groupId: string) {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("submit_scorekeeper_group", { p_profile: profileId, p_group: groupId });
  if (error) return refusal(error);
  const result = scorekeeperSubmitFromJson(data);
  return result ? { ok: true as const, result } : { ok: false as const, status: 500, error: "Couldn't submit the round. Try again." };
}
