import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { profilePhotoUrl } from "@/lib/profile/profilePhoto";
import { blockedWith, canWatchFacts, loadPlayerLiveRound } from "./liveRoundsServer.ts";
import { canonicalRoundKey, roundIsPrivate } from "./liveRoundEngagementServer.ts";
import { savedRoundForKey } from "./roundPostsServer.ts";
import { createRoundSocial, NotInstalled, type SocialStore } from "./roundSocialCore.ts";
import type { SocialList } from "./roundSocial.ts";

/** Round sheet Like + Follow Round on Supabase (supabase/round_follows_likes.sql, service role only). Rules: roundSocialCore.ts. */
const db = () => createSupabaseServiceRoleClient();
const MISSING = new Set(["42P01", "PGRST205", "42703", "PGRST204"]);
const TABLES: Record<SocialList, { table: string; person: string }> = {
  likes: { table: "round_likes", person: "liker" },
  follows: { table: "round_follows", person: "follower" },
};
function check(error: { code?: string; message?: string } | null) {
  if (!error) return;
  if (MISSING.has(error.code ?? "")) throw new NotInstalled();
  throw new Error(error.message ?? "round social failed");
}

const store: SocialStore = {
  async list(list, key, player) {
    const t = TABLES[list];
    const { data, error } = await db().from(t.table).select(`${t.person}, created_at`).eq("round_key", key).eq("player", player).order("created_at", { ascending: false }).limit(2000);
    check(error);
    return ((data ?? []) as unknown as Record<string, string>[]).map((r) => ({ person: r[t.person], createdAt: r.created_at }));
  },
  async add(list, key, player, person) {
    const t = TABLES[list];
    const { error } = await db().from(t.table).upsert({ round_key: key, player, [t.person]: person }, { onConflict: `round_key,player,${t.person}`, ignoreDuplicates: true });
    check(error);
  },
  async remove(list, key, player, person) {
    const t = TABLES[list];
    const { error } = await db().from(t.table).delete().eq("round_key", key).eq("player", player).eq(t.person, person);
    check(error);
  },
  async people(ids) {
    if (!ids.length) return [];
    // The same columns the live round reads (liveRoundsServer players()).
    const { data } = await db().from("profiles").select("id, display_name, username, avatar_path").in("id", ids);
    return ((data ?? []) as { id: string; display_name?: string | null; username?: string | null; avatar_path?: string | null }[])
      .map((p) => ({ profileId: p.id, name: p.display_name?.trim() || p.username || "A golfer", username: p.username ?? null, photoUrl: profilePhotoUrl(p.avatar_path ?? null) }));
  },
};

const social = createRoundSocial({
  store, canWatchFacts, blockedWith, canonicalRoundKey, roundIsPrivate,
  loadPlayerLiveRound: (playerId) => loadPlayerLiveRound(playerId),
  savedRoundExists: async (playerId, key) => !!(await savedRoundForKey(playerId, key).catch(() => null)),
});

export const loadRoundSocial = social.load;
export const changeRoundSocial = social.change;
export const roundSocialPeople = social.people;
