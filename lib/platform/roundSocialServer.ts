import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { profilePhotoUrl } from "@/lib/profile/profilePhoto";
import { blockedWith, canWatchFacts, loadPlayerLiveRound } from "./liveRoundsServer.ts";
import { canonicalRoundKey, roundIsPrivate } from "./liveRoundEngagementServer.ts";
import { savedRoundForKey } from "./roundPostsServer.ts";
import { createRoundSocial, NotInstalled, type SocialCountTable, type SocialStore } from "./roundSocialCore.ts";
import { roundCardFrom, type DmRoundCard } from "./roundSend.ts";

/** Round sheet Like + Follow Round on Supabase (supabase/round_follows_likes.sql, service role only). Rules: roundSocialCore.ts. */
const db = () => createSupabaseServiceRoleClient();
const MISSING = new Set(["42P01", "PGRST205", "42703", "PGRST204"]);
const TABLES: Record<SocialCountTable, { table: string; person: string }> = {
  likes: { table: "round_likes", person: "liker" },
  follows: { table: "round_follows", person: "follower" },
  sends: { table: "round_sends", person: "recipient" },
};
function check(error: { code?: string; message?: string } | null) {
  if (!error) return;
  if (MISSING.has(error.code ?? "")) throw new NotInstalled();
  throw new Error(error.message ?? "round social failed");
}

const store: SocialStore = {
  async list(list, key, player) {
    const t = TABLES[list];
    const { data, error } = await db().from(t.table).select(`${t.person}, created_at`).eq("round_key", key).eq("player", player).order("created_at", { ascending: false }).limit(600);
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
  async count(list, key, player, exclude) {
    const t = TABLES[list];
    let query = db().from(t.table).select("id", { count: "exact", head: true }).eq("round_key", key).eq("player", player);
    if (exclude.length) query = query.not(t.person, "in", `(${exclude.join(",")})`);
    const { count, error } = await query;
    check(error);
    return count ?? 0;
  },
  async has(list, key, player, person) {
    const t = TABLES[list];
    const { data, error } = await db().from(t.table).select("id").eq("round_key", key).eq("player", player).eq(t.person, person).limit(1);
    check(error);
    return !!data?.length;
  },
  async people(ids) {
    if (!ids.length) return [];
    // The same columns the live round reads (liveRoundsServer players()).
    const { data } = await db().from("profiles").select("id, display_name, username, avatar_path").in("id", ids);
    return ((data ?? []) as { id: string; display_name?: string | null; username?: string | null; avatar_path?: string | null }[])
      .map((p) => ({ profileId: p.id, name: p.display_name?.trim() || p.username || "A golfer", username: p.username ?? null, photoUrl: profilePhotoUrl(p.avatar_path ?? null) }));
  },
};

/** The round as a Messages card: the live round when this key is the current one, else the saved round's row. */
async function roundCard(playerId: string, key: string): Promise<DmRoundCard | null> {
  const [live, people] = await Promise.all([loadPlayerLiveRound(playerId), store.people([playerId])]);
  const who = people[0];
  if (!who) return null;
  const player = { id: who.profileId, name: who.name, username: who.username, photoUrl: who.photoUrl };
  if (live && `${live.kind}:${live.sourceId}` === key) {
    return roundCardFrom({ key, player, saved: null,
      live: { course: live.course, status: live.status, holes: live.holes.map((h) => ({ strokes: h.strokes, par: live.parsKnown ? h.par : null })) } });
  }
  const row = await savedRoundForKey(playerId, key).catch(() => null);
  if (!row) return null;
  const { data } = await db().from("player_rounds").select("course_name, total, holes").eq("id", row.id).maybeSingle();
  const saved = data as { course_name: string; total: number; holes: { par?: number | null }[] | null } | null;
  return saved ? roundCardFrom({ key, player, live: null, saved: { ...saved, holes: Array.isArray(saved.holes) ? saved.holes : [] } }) : null;
}

async function postRound(sender: string, to: string, player: string, key: string, card: DmRoundCard): Promise<"ok" | "refused" | "failed"> {
  const { error } = await db().rpc("dm_post_round", { p_me: sender, p_to: to, p_player: player, p_key: key, p_card: card });
  if (!error) return "ok";
  if (MISSING.has(error.code ?? "") || error.code === "PGRST202" || error.code === "42883") throw new NotInstalled();
  if (error.code === "42501" || error.code === "22023") return "refused";
  console.error("dm_post_round failed:", error.message);
  return "failed";
}

/** trip:<trip id>:<round number> that's on the trip's schedule, with this golfer on the trip (an accepted member). */
async function scheduledTripRound(playerId: string, key: string): Promise<boolean> {
  const m = /^trip:([0-9a-f-]{36}):(\d+)$/i.exec(key);
  if (!m) return false;
  const [round, member] = await Promise.all([
    db().from("golf_trip_rounds").select("id").eq("golf_trip_id", m[1]).eq("round_number", Number(m[2])).limit(1),
    db().from("golf_trip_members").select("profile_id").eq("golf_trip_id", m[1]).eq("profile_id", playerId).eq("invitation_status", "accepted").limit(1),
  ]);
  return !round.error && !!round.data?.length && !member.error && !!member.data?.length;
}

const social = createRoundSocial({
  roundCard, postRound, scheduledTripRound,
  store, canWatchFacts, blockedWith, canonicalRoundKey, roundIsPrivate,
  loadPlayerLiveRound: (playerId) => loadPlayerLiveRound(playerId),
  savedRoundExists: async (playerId, key) => !!(await savedRoundForKey(playerId, key).catch(() => null)),
});

export const loadRoundSocial = social.load;
export const changeRoundSocial = social.change;
export const roundSocialPeople = social.people;
export const sendRound = social.send;
