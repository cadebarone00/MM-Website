import "server-only";
import { profilePhotoUrl } from "@/lib/profile/profilePhoto";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { PersonalRoundSetup } from "./personalRound.ts";
import type { HoleInput } from "./roundGames.ts";
import type { ShotResult } from "./playerRounds.ts";

/**
 * Shared rounds (supabase/shared_rounds.sql + shared_round_scorekeeper.sql: the host keeps score, guests, player stats).
 * Profile ids always come from the signed-in session — callers
 * pass `user.id`, never a value from the request body. Never import this from a client component.
 * "not_installed" = shared_rounds.sql hasn't been run in this database yet.
 */

import type { RoundInvite, SharedRound } from "./sharedRoundTypes.ts";
export type { RoundInvite, SharedPlayerStatus, SharedRound } from "./sharedRoundTypes.ts";
export type Result<T> = { ok: true; value: T } | { ok: false; code: "not_installed" | "refused" | "failed"; message?: string };

const db = () => createSupabaseServiceRoleClient();
async function rpc<T>(name: string, args: Record<string, unknown>): Promise<Result<T>> {
  const { data, error } = await db().rpc(name, args);
  if (!error) return { ok: true, value: data as T };
  if (error.code === "PGRST202" || error.code === "42883" || error.code === "42P01") return { ok: false, code: "not_installed" };
  // 42501 = not allowed, 22023 = bad request: the message is written for players.
  if (error.code === "42501" || error.code === "22023") return { ok: false, code: "refused", message: error.message };
  console.error(`${name} failed:`, error.message);
  return { ok: false, code: "failed" };
}

export const createSharedRound = (host: string, setup: PersonalRoundSetup, invites: string[]) =>
  rpc<string>("create_shared_round", { p_host: host, p_setup: setup, p_invites: invites });
export const getSharedRound = (me: string, round: string) => rpc<SharedRound | null>("get_shared_round", { p_profile: me, p_round: round });
export const myLiveSharedRound = (me: string) => rpc<string | null>("my_live_shared_round", { p_profile: me });
export const listMyRoundInvites = (me: string) => rpc<RoundInvite[]>("list_my_round_invites", { p_profile: me });
export const answerRoundInvite = (me: string, round: string, join: boolean) => rpc<null>("answer_shared_round_invite", { p_profile: me, p_round: round, p_join: join });
export const inviteToSharedRound = (host: string, round: string, profile: string) => rpc<null>("invite_to_shared_round", { p_host: host, p_round: round, p_profile: profile });
export const removeFromSharedRound = (host: string, round: string, profile: string) => rpc<null>("remove_from_shared_round", { p_host: host, p_round: round, p_profile: profile });
export const setSharedStrokes = (me: string, round: string, player: string, hole: number, strokes: number | null) =>
  rpc<null>("set_shared_round_strokes", { p_profile: me, p_round: round, p_player: player, p_hole: hole, p_strokes: strokes });
export const setGuestStrokes = (me: string, round: string, guest: string, hole: number, strokes: number | null) =>
  rpc<null>("set_shared_round_guest_strokes", { p_profile: me, p_round: round, p_guest: guest, p_hole: hole, p_strokes: strokes });
export const setSharedStats = (me: string, round: string, hole: number, stats: { putts: number | null; fairway: ShotResult | null; green: ShotResult | null }) =>
  rpc<null>("set_shared_round_stats", { p_profile: me, p_round: round, p_hole: hole, p_putts: stats.putts, p_fairway: stats.fairway, p_green: stats.green });
/** Attesting (supabase/shared_round_attest.sql): my copy of my attest partner's score on a hole (null clears it). */
export const setAttestStrokes = (me: string, round: string, player: string, hole: number, strokes: number | null) =>
  rpc<null>("set_shared_round_attest", { p_profile: me, p_round: round, p_player: player, p_hole: hole, p_strokes: strokes });
/** Whether shared_round_attest.sql has been run (the Attest switch stays "Coming soon" until it is). */
export const attestReady = async () => (await rpc<boolean>("shared_round_attest_ready", {})).ok;
/** Whether shared_round_scorekeeper.sql has been run (guests and player stats need it). */
export const scorekeeperReady = async () => (await rpc<boolean>("shared_round_guests_ready", {})).ok;
export const setSharedPick = (me: string, round: string, hole: number, pick: HoleInput) => rpc<null>("set_shared_round_pick", { p_profile: me, p_round: round, p_hole: hole, p_pick: pick });
/** Everyone round: I submitted my card (saved to my profile first). true = that was the last card, so the round ended. */
export const submitSharedCard = (me: string, round: string) => rpc<boolean>("submit_shared_round_card", { p_profile: me, p_round: round });
export const updateSharedRound = (host: string, round: string, setup: PersonalRoundSetup | null, end: boolean) =>
  rpc<null>("update_shared_round", { p_host: host, p_round: round, p_setup: setup, p_end: end });

/** Cancel round → Delete round (host, live rounds only): the round and every score in it, for everyone (shared_round_delete.sql). */
export const deleteSharedRound = (host: string, round: string) => rpc<null>("delete_shared_round", { p_host: host, p_round: round });
/** Leave round (a player, not the host): they drop out; the scores already in the round stay (shared_round_delete.sql). */
export const leaveSharedRound = (me: string, round: string) => rpc<null>("leave_shared_round", { p_profile: me, p_round: round });

/** Invite search: other accounts whose name or username matches (never me), just id + names. */
export async function searchAccounts(meId: string, query: string): Promise<{ id: string; name: string; username: string; photoUrl: string | null }[]> {
  const text = query.trim().replace(/[%_,()]/g, "");
  if (text.length < 2) return [];
  const find = (columns: string) => db().from("profiles").select(columns)
    .or(`display_name.ilike.%${text}%,username.ilike.%${text}%`).neq("id", meId).not("username", "is", null).limit(8);
  // Profile photos (owner 2026-12-02: a picture, never initials); without the photo column (profile_photos.sql), none.
  let reply = await find("id, display_name, username, avatar_path");
  if (reply.error) reply = await find("id, display_name, username");
  if (reply.error) { console.error("Account search failed:", reply.error.message); return []; }
  return ((reply.data ?? []) as unknown as Record<string, unknown>[]).map((row) => ({ id: row.id as string, name: row.display_name as string, username: row.username as string,
    photoUrl: profilePhotoUrl((row.avatar_path as string | null | undefined) ?? null) }));
}
