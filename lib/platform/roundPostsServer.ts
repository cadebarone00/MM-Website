import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { playSavedKeys } from "./roundPostKeys.ts";
import { canWatch } from "./liveRoundWatch.ts";
import { canWatchFacts } from "./liveRoundsServer.ts";
import { profileHistoryFromJson, type ProfileHistoryRound } from "./playerRoundsRows.ts";
import { profilePhotoUrl } from "@/lib/profile/profilePhoto";
import { deleteAllEngagement, liveSettingsRow, postKeyFor, syncLiveSettings } from "./liveRoundSettingsServer.ts";
import type { RoundSettingsChange } from "./liveRoundSettings.ts";

/**
 * Round posts (spec 2026-12-07 reactions + comments §5b): every saved round opens the live round page. This finds the
 * round's comments key (the live round's key when it was live, else `saved:<id>`), who may see it (the owner, or anyone
 * who could watch their round when it isn't a Private round), and saves the owner's two switches (supabase/round_posts.sql).
 */
const db = () => createSupabaseServiceRoleClient();
const MISSING = new Set(["42P01", "PGRST205", "42703", "PGRST204"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Row = { id: string; profile_id: string; source_key: string; round_private?: boolean | null; engagement_off?: boolean | null };

async function savedRow(roundId: string, viewerId: string, ownerUsername?: string | null): Promise<Row | null> {
  let ownerId = viewerId;
  if (ownerUsername) {
    const owner = await db().from("profiles").select("id").eq("username", ownerUsername).is("deleted_at", null).maybeSingle();
    if (owner.error || !owner.data) return null;
    ownerId = (owner.data as { id: string }).id;
  }
  if (!UUID.test(roundId)) {
    // Source keys are scoped to the selected owner; visibility is checked before returning the post.
    const found = await db().from("player_rounds").select("id, profile_id, source_key, round_private, engagement_off").eq("profile_id", ownerId).eq("source_key", roundId).maybeSingle();
    if (!found.error) return found.data as Row | null;
    if (!MISSING.has(found.error.code ?? "")) return null;
    const plain = await db().from("player_rounds").select("id, profile_id, source_key").eq("profile_id", ownerId).eq("source_key", roundId).maybeSingle();
    return plain.data as Row | null;
  }
  const full = await db().from("player_rounds").select("id, profile_id, source_key, round_private, engagement_off").eq("id", roundId).maybeSingle();
  if (!full.error) return full.data as Row | null;
  if (!MISSING.has(full.error.code ?? "")) return null;
  // round_posts.sql not run yet: no private rounds, comments on.
  const plain = await db().from("player_rounds").select("id, profile_id, source_key").eq("id", roundId).maybeSingle();
  return plain.data as Row | null;
}

export { postKeyFor };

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
  if (play) {
    for (const sourceKey of playSavedKeys(playerId, play[1])) {
      const row = await pick("source_key", sourceKey);
      if (row) return row;
    }
    return null;
  }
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
export async function loadRoundPost(viewerId: string, roundId: string, ownerUsername?: string | null): Promise<RoundPost | null> {
  const row = await savedRow(roundId, viewerId, ownerUsername);
  if (!row) return null;
  const isOwner = row.profile_id === viewerId;
  const key = await postKeyFor(row);
  const live = await liveSettingsRow(row.profile_id, key);
  const isPrivate = !!row.round_private || !!live?.round_private;
  const engagementOn = !row.engagement_off && !live?.engagement_off;
  if (!isOwner) {
    if (isPrivate) return null;
    const facts = await canWatchFacts(viewerId, row.profile_id);
    if (!facts || !canWatch(facts)) return null;
  }
  return { roundId: row.id, ownerId: row.profile_id, key, isOwner, private: isPrivate, engagementOn };
}

/** The owner's switches on their round page. */
export async function setRoundPost(viewerId: string, roundId: string, change: RoundSettingsChange): Promise<"ok" | "refused" | "not_installed" | "failed"> {
  const row = await savedRow(roundId, viewerId);
  if (!row || row.profile_id !== viewerId) return "refused";
  const patch: Record<string, boolean> = {};
  if (typeof change.private === "boolean") patch.round_private = change.private;
  if (typeof change.engagement === "boolean") patch.engagement_off = !change.engagement;
  if (!Object.keys(patch).length) return "refused";
  const { error } = await db().from("player_rounds").update(patch).eq("id", row.id).eq("profile_id", viewerId);
  if (error) return MISSING.has(error.code ?? "") ? "not_installed" : "failed";
  const key = await postKeyFor(row);
  // Preserve either existing restriction when changing only the other switch.
  const live = await liveSettingsRow(viewerId, key);
  await syncLiveSettings(viewerId, key, { round_private: patch.round_private ?? (!!row.round_private || !!live?.round_private), engagement_off: patch.engagement_off ?? (!!row.engagement_off || !!live?.engagement_off) }).catch(() => undefined);
  // "Turn off & delete" (owner 2026-12-08): every comment and reaction on the round, gone for good.
  if (change.deleteAll && change.engagement === false && !(await deleteAllEngagement(viewerId, key, row.id))) return "failed";
  return "ok";
}

/** Private rounds of an owner (hidden from everyone else's view of their Rounds). */
export async function privateRoundIds(ownerId: string): Promise<Set<string>> {
  const [rounds, settings] = await Promise.all([
    db().from("player_rounds").select("id, profile_id, source_key, round_private").eq("profile_id", ownerId),
    db().from("live_round_settings").select("round_key").eq("player", ownerId).eq("round_private", true),
  ]);
  if (rounds.error || settings.error) throw new Error("Couldn't verify round privacy.");
  const privateKeys = new Set(((settings.data ?? []) as { round_key: string }[]).map(r => r.round_key));
  const hidden = new Set<string>();
  for (const row of (rounds.data ?? []) as Row[]) {
    if (row.round_private || (privateKeys.size > 0 && privateKeys.has(await postKeyFor(row)))) {
      hidden.add(row.id);
      hidden.add(row.source_key);
    }
  }
  return hidden;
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
