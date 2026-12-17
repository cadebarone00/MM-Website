import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { TripRoundScoring } from "./tripScoring.ts";
import { pressSavedFromJson, type PressSave, type PressSaved } from "./tripPress.ts";

/**
 * Server side of Balata Press trip rounds (supabase/golf_trip_press.sql). The member acting is always the signed-in
 * profile. Never import this from a client component.
 */

/** Adds the round's Bank / Press choices to its scores. Not installed yet or failed: the scores come back unchanged. */
export async function withPressDecisions(scoring: TripRoundScoring | null, profileId: string): Promise<TripRoundScoring | null> {
  if (!scoring) return scoring;
  const { data, error } = await createSupabaseServiceRoleClient().rpc("get_golf_trip_press", { p_profile: profileId, p_round: scoring.roundId });
  if (error || data === null) return scoring;
  const press = pressSavedFromJson(data);
  return press.length ? { ...scoring, press } : scoring;
}

/** One round's choices for a member; null = not on the trip, round missing, or not installed yet. */
export async function getPressDecisions(profileId: string, roundId: string): Promise<PressSaved[] | null> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("get_golf_trip_press", { p_profile: profileId, p_round: roundId });
  return error || data === null ? null : pressSavedFromJson(data);
}

type Answer = { ok: true; press: PressSaved[] } | { ok: false; status: number; error: string };

export async function savePressDecision(profileId: string, tripId: string, save: PressSave): Promise<Answer> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("save_golf_trip_press", {
    p_profile: profileId, p_trip: tripId, p_round_number: save.round, p_match_key: save.matchKey, p_hole: save.hole, p_press: save.press, p_scores: save.scores,
  });
  if (error) {
    if (error.code === "P0001" && error.message) return { ok: false, status: 400, error: error.message };
    if (error.code === "42883" || error.code === "42P01" || error.code === "PGRST202") return { ok: false, status: 503, error: "Balata Press isn't set up yet." };
    return { ok: false, status: 500, error: "Couldn't save. Try again." };
  }
  return { ok: true, press: pressSavedFromJson(data) };
}
