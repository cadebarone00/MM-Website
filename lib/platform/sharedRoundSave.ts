import { personalRound } from "@/lib/platform/personalRound";
import { saveMyPlayerRound } from "@/lib/platform/playerRoundsServer";
import { getSharedRound, updateSharedRound } from "@/lib/platform/sharedRoundsServer";
import { memberCard, memberSetup } from "@/lib/platform/sharedRoundCards";
import { attestCheck } from "@/lib/platform/playAttest";
import { roundMoneyByPlayer } from "@/lib/platform/roundBoard";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

export type MemberSave = { name: string; saved: boolean };
const isRoundId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

/** Shared round `id` as I see it, or null (not a shared round id, not in it, or not loaded). */
export async function loadSharedRound(me: string, id: string) {
  if (!isRoundId(id)) return null;
  const loaded = await getSharedRound(me, id);
  return loaded.ok ? loaded.value : null;
}

/**
 * When I'm the host of shared round `id`: save each joined player's round from the round's scores, then end it (never
 * throws; a player not saved is listed). Scorekeeper submit, and Finish round in an Everyone round. Players who already
 * submitted their own card are skipped, and a card that isn't complete can't be saved.
 */
export async function saveMembersRounds(me: string, id: string): Promise<MemberSave[]> {
  const shared = await loadSharedRound(me, id);
  if (!shared || shared.host !== me || shared.guestHoles === undefined) return [];
  const members = shared.players.filter((p) => p.status === "joined" && p.profileId !== me && !p.submittedAt);
  const results = await Promise.all(members.map(async (member): Promise<MemberSave> => {
    const card = memberCard(shared, member.profileId);
    if (!card) return { name: member.name, saved: false };
    // Attesting: a card that doesn't match its partner's on every hole is never saved for them.
    const check = attestCheck(shared, member.profileId, card.strokes);
    if (check && (check.missing.length || check.mismatched.length)) return { name: member.name, saved: false };
    try {
      // No appeal for a Play round a scorekeeper saved: its player can change the strokes on their own saved copy
      // (Profile, Rounds; supabase/player_round_owner_edits.sql).
      await saveMyPlayerRound(member.profileId, personalRound(member.profileId, memberSetup(shared.setup, member.profileId), card, id), null);
      return { name: member.name, saved: true };
    } catch (error) {
      console.error("Saving a player's shared round failed:", error instanceof Error ? error.message : error);
      return { name: member.name, saved: false };
    }
  }));
  if (shared.status === "live") await updateSharedRound(me, id, null, true);
  await saveRoundMoney(shared);
  return results;
}

/**
 * A finished Play round: each player's final $ for Profile → Stats P&L (supabase/round_game_money.sql). Never throws;
 * nothing is saved when the round had no money or the table isn't there yet.
 */
export async function saveRoundMoney(shared: SharedRound): Promise<void> {
  try {
    const found = roundMoneyByPlayer(shared);
    if (!found?.money.length) return;
    const date = /^\d{4}-\d{2}-\d{2}/.test(shared.setup.datePlayed ?? "") ? shared.setup.datePlayed.slice(0, 10) : shared.startedAt.slice(0, 10);
    const rows = found.money.map((m) => ({ profile_id: m.profileId, round_key: shared.id, date_played: date, game: found.game.slice(0, 60), money: m.money }));
    const { error } = await createSupabaseServiceRoleClient().from("round_game_money").upsert(rows, { onConflict: "profile_id,round_key" });
    if (error && error.code !== "42P01" && error.code !== "PGRST205") console.error("Saving round money failed:", error.message);
  } catch (error) {
    console.error("Saving round money failed:", error instanceof Error ? error.message : error);
  }
}
