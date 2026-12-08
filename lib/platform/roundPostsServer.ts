import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { canWatch } from "./liveRoundWatch.ts";
import { canWatchFacts } from "./liveRoundsServer.ts";
import { profileHistoryFromJson, type ProfileHistoryRound } from "./playerRoundsRows.ts";
import { profilePhotoUrl } from "@/lib/profile/profilePhoto";

/**
 * Round posts (spec 2026-12-07 reactions + comments §5b): every saved round opens the live round page. This finds the
 * round's comments key (the live round's key when it was live, else `saved:<id>`), who may see it (the owner, or anyone
 * who could watch their round when it isn't a Private round), and saves the owner's two switches (supabase/round_posts.sql).
 */
const db = () => createSupabaseServiceRoleClient();
const MISSING = new Set(["42P01", "PGRST205", "42703", "PGRST204"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Row = { id: string; profile_id: string; source_key: string; round_private?: boolean | null; engagement_off?: boolean | null };

async function savedRow(roundId: string, viewerId: string): Promise<Row | null> {
  if (!UUID.test(roundId)) {
    // History identifies rounds by source key; resolve only the signed-in owner?s own record.
    const found = await db().from("player_rounds").select("id, profile_id, source_key, round_private, engagement_off").eq("profile_id", viewerId).eq("source_key", roundId).maybeSingle();
    if (!found.error) return found.data as Row | null;
    if (!MISSING.has(found.error.code ?? "")) return null;
    const plain = await db().from("player_rounds").select("id, profile_id, source_key").eq("profile_id", viewerId).eq("source_key", roundId).maybeSingle();
    return plain.data as Row | null;
  }
  const full = await db().from("player_rounds").select("id, profile_id, source_key, round_private, engagement_off").eq("id", roundId).maybeSingle();
  if (!full.error) return full.data as Row | null;
  if (!MISSING.has(full.error.code ?? "")) return null;
  // round_posts.sql not run yet: no private rounds, comments on.
  const plain = await db().from("player_rounds").select("id, profile_id, source_key").eq("id", roundId).maybeSingle();
  return plain.data as Row | null;
}

/** The comments key for a saved round: its live round's key when it had one, else its own. */
export async function postKeyFor(row: Pick<Row, "id" | "source_key">): Promise<string> {
  const key = row.source_key;
  if (/^(tourney:[0-9a-f-]{36}:\d+|league:[0-9a-f-]{36})$/i.test(key)) return key; // same id as the live round
  const trip = /^trip:([0-9a-f-]{36}):([0-9a-f-]{36})$/i.exec(key);
  if (trip) {
    const { data } = await db().from("golf_trip_rounds").select("round_number").eq("id", trip[2]).maybeSingle();
    const n = (data as { round_number?: number } | null)?.round_number;
    if (n) return `trip:${trip[1]}:${n}`;
  }
  const personal = /^personal:([0-9a-f-]{36})$/i.exec(key);
  if (personal) {
    const { data } = await db().from("shared_rounds").select("id").eq("id", personal[1]).maybeSingle();
    if (data) return `play:${personal[1]}`;
  }
  return `saved:${row.id}`;
}

/** The saved round behind a comments key, for this player (null = it isn't one of their saved rounds). */
export async function savedRoundForKey(playerId: string, key: string): Promise<Row | null> {
  const select = "id, profile_id, source_key, round_private, engagement_off";
  const pick = async (column: string, value: string) => {
    const found = await db().from("player_rounds").select(select).eq("profile_id", playerId).eq(column, value).maybeSingle();
    if (!found.error) return found.data as Row | null;
    if (!MISSING.has(found.error.code ?? "")) return null;
    const plain = await db().from("player_rounds").select("id, profile_id, source_key").eq("profile_id", playerId).eq(column, value).maybeSingle();
    return plain.data as Row | null;
  };
  const saved = /^saved:([0-9a-f-]{36})$/i.exec(key);
  if (saved) return pick("id", saved[1]);
  if (/^(tourney|league):/.test(key)) return pick("source_key", key);
  const play = /^play:([0-9a-f-]{36})$/i.exec(key);
  if (play) return pick("source_key", `personal:${play[1]}`);
  const trip = /^trip:([0-9a-f-]{36}):(\d+)$/i.exec(key);
  if (trip) {
    const { data } = await db().from("golf_trip_rounds").select("id").eq("golf_trip_id", trip[1]).eq("round_number", Number(trip[2])).maybeSingle();
    const roundId = (data as { id?: string } | null)?.id;
    return roundId ? pick("source_key", `trip:${trip[1]}:${roundId}`) : null;
  }
  return null;
}

export type RoundPost = { roundId: string; ownerId: string; key: string; isOwner: boolean; private: boolean; engagementOn: boolean };

/** What the round page needs: the key and the owner's switches, or null when the viewer may not see this round. */
export async function loadRoundPost(viewerId: string, roundId: string): Promise<RoundPost | null> {
  const row = await savedRow(roundId, viewerId);
  if (!row) return null;
  const isOwner = row.profile_id === viewerId;
  if (!isOwner) {
    if (row.round_private) return null;
    const facts = await canWatchFacts(viewerId, row.profile_id);
    if (!facts || !canWatch(facts)) return null;
  }
  return { roundId: row.id, ownerId: row.profile_id, key: await postKeyFor(row), isOwner, private: !!row.round_private, engagementOn: !row.engagement_off };
}

/** The owner's switches on their round page. */
export async function setRoundPost(viewerId: string, roundId: string, change: { private?: unknown; engagement?: unknown }): Promise<"ok" | "refused" | "not_installed" | "failed"> {
  const row = await savedRow(roundId, viewerId);
  if (!row || row.profile_id !== viewerId) return "refused";
  const patch: Record<string, boolean> = {};
  if (typeof change.private === "boolean") patch.round_private = change.private;
  if (typeof change.engagement === "boolean") patch.engagement_off = !change.engagement;
  if (!Object.keys(patch).length) return "refused";
  const { error } = await db().from("player_rounds").update(patch).eq("id", row.id).eq("profile_id", viewerId);
  return !error ? "ok" : MISSING.has(error.code ?? "") ? "not_installed" : "failed";
}

/** Private rounds of an owner (hidden from everyone else's view of their Rounds). */
export async function privateRoundIds(ownerId: string): Promise<Set<string>> {
  const { data, error } = await db().from("player_rounds").select("id").eq("profile_id", ownerId).eq("round_private", true);
  return new Set(error ? [] : ((data ?? []) as { id: string }[]).map((r) => r.id));
}

export type SavedForKey = { round: ProfileHistoryRound; owner: { profileId: string; name: string; username: string | null; photoUrl: string | null } };

/**
 * A live round that's over (owner 2026-12-08: a round is never "not live anymore"): its saved round from the player's
 * rounds library, with the player's name / photo — only when the viewer may see it (the saved round page's rule:
 * the owner, or anyone who could watch them, and not a Private round). null = private, blocked or not saved.
 */
export async function savedRoundForViewer(viewerId: string, playerId: string, key: string): Promise<SavedForKey | null> {
  const row = await savedRoundForKey(playerId, key);
  if (!row || !(await loadRoundPost(viewerId, row.id))) return null;
  const [{ data: list, error }, { data: person }] = await Promise.all([
    db().rpc("list_profile_rounds", { p_viewer: viewerId, p_owner: playerId }),
    db().from("profiles").select("display_name, username, avatar_path").eq("id", playerId).maybeSingle(),
  ]);
  if (error) return null;
  // Profile → Rounds rows carry the source key as their id (lib/platform/playerRoundsRows.ts).
  const round = profileHistoryFromJson(list).find((r) => r.id === row.source_key || r.id === row.id);
  if (!round) return null;
  const p = (person ?? {}) as { display_name?: string | null; username?: string | null; avatar_path?: string | null };
  return { round, owner: { profileId: playerId, name: p.display_name ?? "Golfer", username: p.username ?? null, photoUrl: profilePhotoUrl(p.avatar_path ?? null) } };
}
