import { PlayerRoundSaveError } from "./playerRoundSaveError";
import { refreshPredictOddsForPlayerAfter } from "./predictOddsServer";
import { carryOverLiveSettings } from "./liveRoundSettingsServer.ts";
import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { ProfileId } from "@/lib/profile/profileIdentity";
import type { PlayerRound } from "./playerRounds.ts";
import { DEFAULT_ROUNDS_VISIBILITY, type RoundsVisibility } from "./playerRoundsPrivacy.ts";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { playerRoundPayload, playerRoundsFromJson, profileHistoryFromJson, type ProfileHistoryRound } from "./playerRoundsRows.ts";

/**
 * Server-side player rounds (supabase/player_rounds.sql). Rounds belong to the golfer's PROFILE (player_rounds.profile_id
 * → profiles.id). Callers pass `getCurrentProfile()`'s `profile.profileId` — from the signed-in session, never the request. Never import this from a client component.
 * Reads never throw: until the SQL is run, rounds are "unavailable" and privacy shows the default.
 */

export type MyPlayerRounds = { status: "ok"; rounds: PlayerRound[] } | { status: "unavailable" };

export async function getMyPlayerRounds(profileId: ProfileId): Promise<MyPlayerRounds> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("list_my_player_rounds", { p_profile: profileId });
  if (error) {
    console.error("list_my_player_rounds failed:", error.message);
    return { status: "unavailable" };
  }
  return { status: "ok", rounds: playerRoundsFromJson(data) };
}

export type ProfileHistory = { status: "ok"; isOwner: boolean; rounds: ProfileHistoryRound[] } | { status: "unavailable" };

/**
 * Profile → Rounds for any golfer: every modern finished round (trip, tournament, personal, past trip) as the person
 * looking may see it. The viewer always comes from the session (signed out = a visitor). Privacy is decided in the
 * database (list_profile_rounds); the rounds never carry a profile id.
 */
export async function getProfileRounds(ownerId: ProfileId): Promise<ProfileHistory> {
  const current = await getCurrentProfile();
  const viewerId = current.status === "ok" ? current.profile.profileId : null;
  const { data, error } = await createSupabaseServiceRoleClient().rpc("list_profile_rounds", { p_viewer: viewerId, p_owner: ownerId });
  if (error) {
    console.error("list_profile_rounds failed:", error.message);
    return { status: "unavailable" };
  }
  return { status: "ok", isOwner: viewerId === ownerId, rounds: profileHistoryFromJson(data) };
}

/**
 * A saved round that someone else scored for its player (a Tourney Scorekeeper round; owner 2026-12-30): remember who,
 * so the player can appeal it (supabase/scored_round_appeals.sql). The round is found by whose it is and where it
 * came from ("tourney", "tourney:<id>:<round>"). Never throws and never blocks the save: before that file is run, or
 * on any error, the round is simply saved without it. (Leagues are marked by a trigger; Play and trip rounds are not
 * appealed this way.)
 */
export async function markRoundScorerByKey(profileId: string, source: string, sourceKey: string, scorerId: string): Promise<void> {
  try {
    const { error } = await createSupabaseServiceRoleClient().rpc("mark_player_round_scorer_by_key", { p_profile: profileId, p_source: source, p_source_key: sourceKey, p_scorer: scorerId });
    if (error && error.code !== "PGRST202" && error.code !== "42883") console.error("mark_player_round_scorer_by_key failed:", error.message);
  } catch (error) { console.error("mark_player_round_scorer_by_key failed:", error instanceof Error ? error.message : error); }
}

/** Saves once; a second save of the same round returns the one already saved. Throws if the database refuses it. */
export async function saveMyPlayerRound(profileId: ProfileId, round: PlayerRound, sourceLabel: string | null): Promise<{ saved: boolean; round: PlayerRound }> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("save_player_round", { p_profile: profileId, p_round: playerRoundPayload(round, sourceLabel) });
  if (error) throw new PlayerRoundSaveError(`save_player_round failed: ${error.message}`, error.code);
  const [stored] = playerRoundsFromJson([(data as { round?: unknown } | null)?.round]);
  if (!stored) throw new Error("save_player_round returned no round.");
  // My live round's switches (Private round / Comments & reactions, owner 2026-12-08) carry over to the saved round.
  if ((data as { saved?: boolean }).saved) await carryOverLiveSettings(profileId, stored.id);
  // A new round changes this golfer's form: their trips' Predict odds and charts update now (owner 2026-12-07).
  refreshPredictOddsForPlayerAfter(profileId);
  return { saved: Boolean((data as { saved?: boolean }).saved), round: stored };
}

export type MyRoundsVisibility = { status: "ok"; visibility: RoundsVisibility } | { status: "unavailable"; visibility: RoundsVisibility };

export async function getMyRoundsVisibility(profileId: ProfileId): Promise<MyRoundsVisibility> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("get_rounds_visibility", { p_profile: profileId });
  if (error) {
    console.error("get_rounds_visibility failed:", error.message);
    return { status: "unavailable", visibility: DEFAULT_ROUNDS_VISIBILITY };
  }
  return { status: "ok", visibility: data === "public" ? "public" : "private" };
}

/** "not-installed" = player_rounds.sql hasn't been run in this database yet. */
export async function setMyRoundsVisibility(profileId: ProfileId, visibility: RoundsVisibility): Promise<"ok" | "not-installed" | "failed"> {
  const { error } = await createSupabaseServiceRoleClient().rpc("set_rounds_visibility", { p_profile: profileId, p_visibility: visibility });
  if (!error) return "ok";
  if (error.code === "PGRST202" || error.code === "42883") return "not-installed";
  console.error("set_rounds_visibility failed:", error.message);
  return "failed";
}

/**
 * Profile → Rounds: edit / delete my Play rounds (supabase/player_round_owner_edits.sql). Only my own row, only
 * source "personal". "not-installed" = that SQL hasn't been run yet; "not-found" = not mine / gone; "refused" = not a
 * Play round or a bad change.
 */
export type OwnerRoundResult<T> = { status: "ok"; value: T } | { status: "not-installed" | "not-found" | "refused" | "failed"; message?: string };

function ownerRoundError(error: { code?: string; message: string }): OwnerRoundResult<never> {
  if (error.code === "PGRST202" || error.code === "42883") return { status: "not-installed" };
  if (error.code === "P0002") return { status: "not-found" };
  if (error.code === "42501" || error.code === "22023") return { status: "refused", message: error.message };
  console.error("Owner round change failed:", error.message);
  return { status: "failed" };
}

export async function deleteMyPlayerRound(profileId: ProfileId, sourceKey: string): Promise<OwnerRoundResult<true>> {
  const { error } = await createSupabaseServiceRoleClient().rpc("delete_my_player_round", { p_profile: profileId, p_source_key: sourceKey });
  return error ? ownerRoundError(error) : { status: "ok", value: true };
}

export async function updateMyPlayerRoundStrokes(profileId: ProfileId, round: PlayerRound): Promise<OwnerRoundResult<PlayerRound>> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("update_my_player_round_strokes", {
    p_profile: profileId, p_source_key: round.id,
    p_round: { holes: round.holes, total: round.total, countsForHandicap: round.countsForHandicap, notCountedReason: round.notCountedReason, differential: round.differential },
  });
  if (error) return ownerRoundError(error);
  const [stored] = playerRoundsFromJson([data]);
  return stored ? { status: "ok", value: stored } : { status: "failed" };
}

/** Edit my stats after submit (owner 2026-12-10, supabase/player_round_stat_edits.sql): only putts / fairway / green / penalties. */
export async function updateMyPlayerRoundStats(profileId: ProfileId, sourceKey: string, holes: PlayerRound["holes"]): Promise<OwnerRoundResult<PlayerRound>> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("update_my_player_round_stats", { p_profile: profileId, p_source_key: sourceKey, p_holes: holes });
  if (error) return ownerRoundError(error);
  const [stored] = playerRoundsFromJson([data]);
  return stored ? { status: "ok", value: stored } : { status: "failed" };
}
