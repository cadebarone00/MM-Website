import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { opResultsFromJson, type HoleOpInput } from "./tripScoring.ts";
import { scoringFailure } from "./tripScoringServer.ts";
import { getTripRoundScoring } from "./tripScoringServer.ts";
import { withPressDecisions } from "./tripPressServer";
import type { SavedGolfTrip } from "./golfTripCreate.ts";
import { memberPlaceIds } from "./predictFromSaved.ts";
import { loadSavedTripSetup } from "./savedTripSetupServer.ts";
import { ballSubmitFromJson, tripBallFormat, tripBallSides, withEditors, type BallSubmit, type TripBallSide, type TripSharedBall } from "./sharedBall.ts";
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

/**
 * A playing group's round mode and scorekeeper, for the ordinary score and submit routes: in a Scorekeeper round only
 * the group's scorekeeper writes (their own card there, everyone else's through the scorekeeping route), and nobody
 * submits a single card. null = not a Scorekeeper round, or the Scorekeeper SQL isn't installed: the round is scored
 * the way it always was. "unknown" = the read failed for another reason: the caller answers "try again" (the phone
 * keeps the score and resends it) rather than risk letting a non-scorekeeper write during a blip.
 */
export async function scorekeeperOfGroup(groupId: string): Promise<string | null | "unknown"> {
  try {
    const { data, error } = await createSupabaseServiceRoleClient().rpc("trip_group_scorekeeping", { p_group: groupId });
    if (error) return missing(error) ? null : "unknown";
    if (!data || typeof data !== "object") return null;
    const v = data as { mode?: unknown; scorekeeperId?: unknown };
    return v.mode === "scorekeeper" && typeof v.scorekeeperId === "string" ? v.scorekeeperId : null;
  } catch { return "unknown"; }
}

type Answer<T> = ({ ok: true } & T) | { ok: false; status: number; error: string; reason?: "locked" };
const refusal = (error: { code?: string; message?: string }): { ok: false; status: number; error: string; reason?: "locked" } =>
  missing(error) ? { ok: false, status: 503, error: "Scorekeeper rounds aren't set up yet." }
    // The organizer handed the scorecard to someone else: these scores can never apply (the phone keeps them, stops sending).
    : error.code === "42501" && error.message === "Only your group's scorekeeper can enter scores." ? { ok: false, status: 403, error: error.message, reason: "locked" }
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

/** Whether supabase/golf_trip_shared_ball.sql has been run. Until then one-ball rounds are scored the old way (a card each). */
let ballReady = false;
export async function sharedBallReady(): Promise<boolean> {
  if (!ballReady) ballReady = !(await createSupabaseServiceRoleClient().rpc("trip_shared_ball_ready")).error;
  return ballReady;
}

/**
 * The round's shared-ball sides and who enters each one's score (project_specs.md "One shared score per side"), for a
 * trip member. null = everyone plays their own ball, no matchup or team is set, or the SQL file hasn't been run.
 */
export async function tripSharedBall(profileId: string, tripId: string, trip: SavedGolfTrip, roundNumber: number, keeping: TripScorekeeping | null): Promise<TripSharedBall | null> {
  const setup = await loadSavedTripSetup(trip);
  const values = setup.values as Record<string, unknown>;
  const format = tripBallFormat(values, setup.basis, roundNumber);
  if (!format || !keeping || !(await sharedBallReady())) return null;
  const scoring = await getTripRoundScoring(profileId, tripId, roundNumber);
  if (!scoring || scoring === "failed" || !scoring.groups.length) return null;
  const shapes = tripBallSides(values, setup.basis, roundNumber, memberPlaceIds(trip.members), scoring.groups);
  if (!shapes.length) return null;
  const { data, error } = await createSupabaseServiceRoleClient().from("trip_ball_editors").select("group_id, side_id, editor_profile_id").in("group_id", scoring.groups.map((g) => g.id));
  if (error) throw new Error(error.message);
  const picked = ((data ?? []) as { group_id: string; side_id: string; editor_profile_id: string }[]).map((r) => ({ groupId: r.group_id, sideId: r.side_id, editorId: r.editor_profile_id }));
  return { format, mode: keeping.mode, sides: withEditors(shapes, keeping.mode, (id) => keeping.groups.find((g) => g.groupId === id)?.scorekeeperId ?? null, picked) };
}

/** One side's holes. `keeper` = Attesting: the side keeping `side`'s score (null = the side's own score). */
export async function saveBallOps(profileId: string, format: string, side: TripBallSide, keeper: TripBallSide | null, ops: HoleOpInput[]) {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("save_trip_ball_ops", { p_profile: profileId, p_group: side.groupId, p_format: format, p_players: side.players, p_keeper_side: keeper?.players ?? null, p_ops: ops });
  if (error) return refusal(error);
  const answer = opResultsFromJson(data);
  if (answer?.scoring) answer.scoring = (await withPressDecisions(answer.scoring, profileId)) ?? answer.scoring;
  return answer ? { ok: true as const, ...answer } : { ok: false as const, status: 500, error: "Couldn't save the score. Try again." };
}

export async function setBallEditor(profileId: string, tripId: string, side: TripBallSide, editorId: string): Promise<Answer<{ editorId: string }>> {
  const { error } = await createSupabaseServiceRoleClient().rpc("set_trip_ball_editor", { p_profile: profileId, p_trip: tripId, p_group: side.groupId, p_players: side.players, p_editor: editorId });
  return error ? refusal(error) : { ok: true, editorId };
}

/** One submit for the side (a scorekeeper's: every side in the group). */
export async function submitBallSide(profileId: string, ball: TripSharedBall, side: TripBallSide): Promise<Answer<{ result: BallSubmit }>> {
  const playersOf = (id: string | null) => ball.sides.find((s) => s.groupId === side.groupId && s.id === id)?.players ?? null;
  const players = ball.mode === "scorekeeper" ? ball.sides.filter((s) => s.groupId === side.groupId).flatMap((s) => s.players) : side.players;
  const { data, error } = await createSupabaseServiceRoleClient().rpc("submit_trip_ball_side", { p_profile: profileId, p_group: side.groupId, p_format: ball.format, p_players: players, p_keeps: playersOf(side.keepsId), p_kept_by: playersOf(side.keptById) });
  if (error) return refusal(error);
  const result = ballSubmitFromJson(data);
  return result ? { ok: true, result } : { ok: false, status: 500, error: "Couldn't submit the round. Try again." };
}
