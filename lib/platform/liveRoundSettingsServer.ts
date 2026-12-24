import "server-only";
import { playIdFromSavedKey } from "./roundPostKeys.ts";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

/**
 * My own live round's switches in the database (supabase/live_round_settings.sql; rules in liveRoundSettings.ts). Only
 * reads Supabase, so every other round file can use it. Before the SQL is run: nothing is private, nothing is saved.
 */
const db = () => createSupabaseServiceRoleClient();
const MISSING = new Set(["42P01", "PGRST205", "42703", "PGRST204"]);
export type LiveSettingsRow = { round_private: boolean; engagement_off: boolean };

/** The comments key for a saved round: its live round's key when it had one, else its own. */
export async function postKeyFor(row: { id: string; source_key: string; profile_id?: string }): Promise<string> {
  const key = row.source_key;
  if (/^(tourney:[0-9a-f-]{36}:\d+|league:[0-9a-f-]{36})$/i.test(key)) return key; // same id as the live round
  const trip = /^trip:([0-9a-f-]{36}):([0-9a-f-]{36})$/i.exec(key);
  if (trip) {
    const { data } = await db().from("golf_trip_rounds").select("round_number").eq("id", trip[2]).maybeSingle();
    const n = (data as { round_number?: number } | null)?.round_number;
    if (n) return `trip:${trip[1]}:${n}`;
  }
  const playId = playIdFromSavedKey(key, row.profile_id ?? "");
  if (playId) return `play:${playId}`;
  return `saved:${row.id}`;
}

/** The golfer's live choice for this round, or null (none yet / not installed). */
export async function liveSettingsRow(player: string, key: string): Promise<LiveSettingsRow | null> {
  const { data, error } = await db().from("live_round_settings").select("round_private, engagement_off").eq("player", player).eq("round_key", key).maybeSingle();
  return error ? null : (data as LiveSettingsRow | null);
}

/** Is this live round Private? (Hidden from everyone but the golfer.) */
export async function livePrivate(player: string, key: string): Promise<boolean> {
  return !!(await liveSettingsRow(player, key))?.round_private;
}

export async function saveLiveSettings(player: string, key: string, row: LiveSettingsRow): Promise<"ok" | "not_installed" | "failed"> {
  const { error } = await db().from("live_round_settings").upsert({ player, round_key: key, ...row, updated_at: new Date().toISOString() }, { onConflict: "player,round_key" });
  return !error ? "ok" : MISSING.has(error.code ?? "") ? "not_installed" : "failed";
}

/** The golfer's "Struggling alerts" switch for this live round (supabase/round_alerts.sql). Not installed / no row = on. */
export async function strugglingOn(player: string, key: string): Promise<boolean> {
  const { data, error } = await db().from("live_round_settings").select("struggling_off").eq("player", player).eq("round_key", key).maybeSingle();
  return error ? true : (data as { struggling_off?: boolean } | null)?.struggling_off !== true;
}
/** Save it on the live row (made with the current switches when there's no row yet). */
export async function saveStruggling(player: string, key: string, row: LiveSettingsRow, on: boolean): Promise<"ok" | "not_installed" | "failed"> {
  const { error } = await db().from("live_round_settings").upsert({ player, round_key: key, ...row, struggling_off: !on, updated_at: new Date().toISOString() }, { onConflict: "player,round_key" });
  return !error ? "ok" : MISSING.has(error.code ?? "") ? "not_installed" : "failed";
}

/** The saved round page changed a switch: keep the live row (if any) the same, so the Playing tab agrees. */
export async function syncLiveSettings(player: string, key: string, row: LiveSettingsRow): Promise<void> {
  await db().from("live_round_settings").update({ ...row, updated_at: new Date().toISOString() }).eq("player", player).eq("round_key", key);
}

/** "Turn off & delete": every reaction and comment on this round of the golfer's, gone for good. */
export async function deleteAllEngagement(player: string, key: string, savedId?: string): Promise<boolean> {
  const keys = [...new Set([key, ...(savedId ? [`saved:${savedId}`] : [])])];
  const [reactions, comments] = await Promise.all([
    db().from("live_round_reactions").delete().in("round_key", keys).eq("player", player),
    db().from("live_round_comments").update({ deleted_at: new Date().toISOString() }).in("round_key", keys).eq("player", player).is("deleted_at", null),
  ]);
  return !reactions.error && !comments.error;
}

/** A round was just saved: copy the golfer's live choice onto it (Private round / Comments & reactions). Never throws. */
export async function carryOverLiveSettings(player: string, sourceKey: string): Promise<void> {
  try {
    const { data } = await db().from("player_rounds").select("id, source_key, profile_id").eq("profile_id", player).eq("source_key", sourceKey).maybeSingle();
    const saved = data as { id: string; source_key: string; profile_id: string } | null;
    if (!saved) return;
    const key = await postKeyFor(saved);
    const live = await liveSettingsRow(player, key);
    let defaults: LiveSettingsRow | null = null;
    if (!live && key.startsWith("play:")) {
      const { data: round } = await db().from("shared_rounds").select("setup").eq("id", key.slice(5)).maybeSingle();
      if (round) defaults = { round_private: false, engagement_off: (round as { setup?: { engagement?: boolean } }).setup?.engagement === false };
    }
    if (!live && !defaults) return;
    await db().from("player_rounds").update(live ?? defaults!).eq("id", saved.id).eq("profile_id", player);
  } catch {
    // The round is saved either way; the switches go back to their defaults.
  }
}
