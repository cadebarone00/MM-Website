import { personalRound } from "@/lib/platform/personalRound";
import { saveMyPlayerRound } from "@/lib/platform/playerRoundsServer";
import { getSharedRound, updateSharedRound } from "@/lib/platform/sharedRoundsServer";
import { memberCard, memberSetup } from "@/lib/platform/sharedRoundCards";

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
    try {
      await saveMyPlayerRound(member.profileId, personalRound(member.profileId, memberSetup(shared.setup), card, id), null);
      return { name: member.name, saved: true };
    } catch (error) {
      console.error("Saving a player's shared round failed:", error instanceof Error ? error.message : error);
      return { name: member.name, saved: false };
    }
  }));
  if (shared.status === "live") await updateSharedRound(me, id, null, true);
  return results;
}
