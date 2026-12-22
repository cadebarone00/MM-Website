import "server-only";
import { createHash } from "node:crypto";
import { after } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { modernStats } from "@/lib/profile/profileReadModel";
import { getGolfTrip } from "./golfTripsServer";
import { profileHistoryFromJson, type ProfileHistoryRound } from "./playerRoundsRows";
import { loadSavedTripSetup } from "./savedTripSetupServer";
import { cardForViewer, parseSavedCard, PREDICT_OFF, tripCardFromSaved, type TripCardOdds } from "./tripCard";
import { cardInfoFor, type TripCardInfo } from "./tripCardInfo";
import { predictSettingsFrom } from "./tripHome";
import { predictTeamSaved } from "./predictTeamOddsServer";
import { roundProjection } from "./predictWinOdds";
import { loadPlayedTripRound } from "./tripScoringServer";
import type { TripRoundScoring } from "./tripScoring";

/**
 * My Trips cards → saved odds (supabase/golf_trip_card_odds.sql). Worked out ONCE per change, not once per viewer:
 * every score save re-works it straight away; opening a trip re-checks it at most once a minute (catches new teams /
 * matches / Predict switched off). A fingerprint of the inputs means an unchanged trip is never re-saved.
 * Players' profiles use only the rounds anyone may see (their PUBLIC rounds), so the shared odds never use private
 * rounds. Missing table = cards simply show no odds; nothing here ever fails a page or a score save.
 */

const db = () => createSupabaseServiceRoleClient();
const table = () => db().from("golf_trip_card_odds");
const missing = (code?: string) => code === "42P01" || code === "PGRST205" || code === "PGRST204";
const RECHECK_MS = 60_000;

/**
 * Every round a golfer has (public and private) feeds their odds (owner 2026-11-30: "any round should count for odds
 * no matter public or private"). Only the odds come out of it; the rounds themselves are never shown. Removed rounds
 * stay out. Kept 2 minutes per server so a just-saved round shows up quickly (owner 2026-12-02: up-to-date odds).
 * Also used by the Predict tab's profiles (app/api/golf-trips/[tripId]/predict-profiles).
 */
const historyCache = new Map<string, { at: number; value: { rounds: ProfileHistoryRound[]; handicapIndex: number | null } }>();
/** A round just landed on this profile: the next read gets the newest rounds, not the 2-minute copy. */
export const forgetHistory = (profileId: string) => { historyCache.delete(profileId); };

export async function publicHistory(profileId: string) {
  const hit = historyCache.get(profileId);
  if (hit && Date.now() - hit.at < 2 * 60_000) return hit.value;
  const { data, error } = await db().rpc("list_profile_rounds", { p_viewer: profileId, p_owner: profileId });
  const rounds = error ? [] : profileHistoryFromJson(data);
  const value = { rounds, handicapIndex: modernStats(rounds)?.handicapIndex ?? null };
  if (!error) historyCache.set(profileId, { at: Date.now(), value });
  return value;
}

/** Re-work and save this trip's card odds. `force` = a score just landed; otherwise skipped if checked in the last minute. */
export async function refreshTripCardOdds(tripId: string, force: boolean): Promise<"saved" | "unchanged" | "cleared" | "fresh" | "skipped"> {
  const { data: row, error } = await table().select("fingerprint, updated_at").eq("golf_trip_id", tripId).maybeSingle();
  if (error) { if (!missing(error.code)) console.error("card odds read failed:", error.message); return "skipped"; }
  if (!force && row && Date.now() - Date.parse(row.updated_at) < RECHECK_MS) return "fresh";

  const view = await getGolfTrip(tripId); // member check: the signed-in caller must be on the trip
  if (view.status !== "ok" || view.trip.trip.imported) return "skipped";
  const setupSnapshot = await loadSavedTripSetup(view.trip);
  // Predict switched off: saved as "off" so the card shows no lines at all (not the greyed 50%).
  if (!predictSettingsFrom(setupSnapshot.values as Record<string, unknown>).on) return save(tripId, row, "off", PREDICT_OFF);
  const today = new Date().toISOString().slice(0, 10);
  const scoring: Record<number, TripRoundScoring> = {};
  for (const round of view.trip.rounds.filter((r) => r.playDate && r.playDate <= today)) {
    const loaded = await loadPlayedTripRound(view.trip, round.roundNumber, today);
    if (loaded.status === "ok") scoring[round.roundNumber] = loaded.scoring;
  }
  const ids = view.trip.members.flatMap((m) => (m.profileId ? [m.profileId] : []));
  const history = Object.fromEntries(await Promise.all(ids.map(async (id) => [id, await publicHistory(id)] as const)));
  const built = tripCardFromSaved({ savedTrip: view.trip, setupSnapshot, scoring, history });

  // No teams / matches yet: nothing saved, the card shows the greyed 50%.
  if (!built) {
    if (!row) return "unchanged";
    await table().delete().eq("golf_trip_id", tripId);
    return "cleared";
  }
  return save(tripId, row, createHash("sha256").update(JSON.stringify([built.setup, built.card])).digest("hex").slice(0, 32), built.card);
}

/** Unchanged still bumps updated_at, so trip opens don't re-load everything more than once a minute. */
async function save(tripId: string, row: { fingerprint: string } | null, fingerprint: string, card: object): Promise<"saved" | "unchanged" | "skipped"> {
  const now = new Date().toISOString();
  const same = row?.fingerprint === fingerprint.padEnd(8, "-");
  const { error } = same ? await table().update({ updated_at: now }).eq("golf_trip_id", tripId)
    : await table().upsert({ golf_trip_id: tripId, fingerprint: fingerprint.padEnd(8, "-"), card, updated_at: now });
  if (error) { if (!missing(error.code)) console.error("card odds save failed:", error.message); return "skipped"; }
  return same ? "unchanged" : "saved";
}

/** After the reply has gone out (Next's `after`, so Vercel keeps it running). Never slows down or breaks the caller. */
export function refreshTripCardOddsAfter(tripId: string, force: boolean) {
  const task = async () => {
    try { await refreshTripCardOdds(tripId, force); }
    catch (e) { console.error("card odds refresh failed:", e instanceof Error ? e.message : e); }
  };
  // Outside a real request (scripts, tests) `after` throws: just run it in the background instead.
  try { after(task); } catch { void task(); }
}

/** Each listed trip's card odds from this viewer's side. Only call with trips the viewer is already known to be on. */
export async function readTripCardOdds(profileId: string, tripIds: string[]): Promise<Record<string, TripCardOdds>> {
  if (!tripIds.length) return {};
  // The trips list must never fail over the odds: any problem = no odds (greyed lines).
  try { return await readCardRows(profileId, tripIds); } catch (e) { console.error("card odds list failed:", e instanceof Error ? e.message : e); return {}; }
}
/**
 * Each listed trip's My Trips card (project_specs.md "My Trips cards show what's really happening on each trip"): built
 * from the trip's saved settings (competition, typed team names, team colors, Predict on / off) plus its saved odds.
 * Only call with trips the viewer is already known to be on. Any problem = that trip simply has no card info.
 */
export async function readTripCardInfo(tripIds: string[], odds: Record<string, TripCardOdds>): Promise<Record<string, TripCardInfo>> {
  if (!tripIds.length) return {};
  try {
    const { data, error } = await db().from("golf_trip_setup").select("golf_trip_id, settings").in("golf_trip_id", tripIds);
    if (error) { if (!missing(error.code)) console.error("card info list failed:", error.message); return {}; }
    const settings = new Map(((data ?? []) as { golf_trip_id: string; settings: unknown }[]).map((row) => [row.golf_trip_id, row.settings]));
    // No saved card yet (matches not set) but Predict already prices Team Winner (owner 2026-12-09: the board shows it, so
    // the card should too): that chance for the card's team bar.
    const bare = tripIds.filter((id) => !odds[id]);
    const places = await memberPlaces(bare);
    const predictTeam = new Map(await Promise.all(bare.map(async (id) => [id, await predictTeamSaved(id, places.get(id) ?? 2).catch(() => null)] as const)));
    const out: Record<string, TripCardInfo> = {};
    for (const id of tripIds) {
      const value = settings.get(id);
      const saved = predictTeam.get(id) ?? null;
      const info = cardInfoFor(value && typeof value === "object" ? value as Record<string, unknown> : null, odds[id], saved?.chances ?? null, saved?.expected ? roundProjection(saved.expected) : null);
      if (info) out[id] = info;
    }
    return out;
  } catch (e) { console.error("card info list failed:", e instanceof Error ? e.message : e); return {}; }
}

async function readCardRows(profileId: string, tripIds: string[]): Promise<Record<string, TripCardOdds>> {
  const { data, error } = await table().select("golf_trip_id, card").in("golf_trip_id", tripIds);
  if (error) { if (!missing(error.code)) console.error("card odds list failed:", error.message); return {}; }
  const places = await memberPlaces(tripIds);
  const out: Record<string, TripCardOdds> = {};
  for (const row of (data ?? []) as { golf_trip_id: string; card: unknown }[]) {
    const card = parseSavedCard(row.card);
    if (card === "off") { out[row.golf_trip_id] = { off: true }; continue; }
    if (!card) continue;
    // The team bar = Predict's Team Winner odds (owner 2026-12-08: the model moved by everyone's bets), when there are some.
    const saved = await predictTeamSaved(row.golf_trip_id, places.get(row.golf_trip_id) ?? 2).catch(() => null);
    out[row.golf_trip_id] = cardForViewer(saved ? { ...card, team: saved.chances } : card, profileId, saved?.expected ?? null);
  }
  return out;
}

/** Each trip's member places (the Predict market's size), for its Team Winner price. */
async function memberPlaces(tripIds: string[]): Promise<Map<string, number>> {
  const places = new Map<string, number>();
  if (!tripIds.length) return places;
  const { data } = await db().from("golf_trip_members").select("golf_trip_id").in("golf_trip_id", tripIds);
  for (const m of (data ?? []) as { golf_trip_id: string }[]) places.set(m.golf_trip_id, (places.get(m.golf_trip_id) ?? 0) + 1);
  return places;
}
