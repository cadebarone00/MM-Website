import "server-only";
import { after } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getGolfTripForProfile, type GolfTripLoad } from "@/lib/platform/golfTripsServer";
import type { CurrentProfile } from "@/lib/profile/currentProfile";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { predictSettingsFrom, tripGolfView } from "@/lib/platform/tripHome";
import { tripSetupFromPreview } from "@/lib/platform/predictFromPreview";
import { memberPlaceIds, savedTripMatchesByName } from "@/lib/platform/predictFromSaved";
import { runPredict } from "@/lib/platform/predictRun";
import { headlineKeys, poolsFor } from "@/lib/platform/predictPools";
import { liquidity, marketPrices } from "@/lib/platform/predictMarket";
import { loadPredictProfiles, newestRoundDates } from "@/lib/platform/predictProfilesServer";
import { lastRealPrices, recordCandles, savedModelVersion, tripFlow, REAL_MOVE } from "@/lib/platform/predictBookServer";
import { MODEL_KEY } from "@/lib/platform/predictMovers";

/**
 * The server's own Predict odds (owner 2026-12-07: "the odds need to change after every round is entered … Biggest Movers
 * after each new round … the charts need to change accordingly, or there is no point"). Whenever a score or a round is
 * saved for anyone on a trip, the server works out the trip's odds exactly as the phones do (same trip data, player
 * profiles and matches → runPredict), moves them by everyone's bets (the house price) and adds every bet's main-line
 * prices to its chart, marked as a real move. Biggest Movers and the charts no longer depend on a phone having Predict
 * open. Hole-by-hole saves refresh at most every 30 seconds per trip (a save inside that waits for it, so the last hole
 * always lands); a finished card or a saved round refreshes straight away.
 */
const lastRun = new Map<string, number>();
/**
 * The odds model's version: raise it whenever a change to the model shifts prices on its own (2 = each player's own random
 * numbers, owner 2026-12-07). The first refresh on a new version resets the charts' starting point instead of counting the
 * shift as moves; today's moves are re-worked with the new model (midnight → now) when the phone sends its midnight.
 */
const MODEL_VERSION = 4; // 3 = the stats bets' own random numbers too; 4 = random pairings for unpaired players
const SPACING_MS = 30_000;

/** A hole saved within 30 seconds of the last refresh waits for them to pass, then runs once for everything saved meanwhile. */
const waiting = new Set<string>();
/** When each trip's midnight odds were last worked out (at most once an hour). */
const morningRun = new Map<string, number>();

/** `startOfDay`: the phone's local midnight + date, so a trip with no saved history yet starts from the odds as of then. */
type StartOfDay = { asOf: Date; day: string };

/**
 * `load` gives the trip as the signed-in caller sees it. It's worked out while the request is still open (the background
 * part after the reply can't always tell who's signed in), so callers pass `tripLoader(tripId, current)`.
 */
export async function refreshPredictOdds(tripId: string, load: () => Promise<GolfTripLoad>, force: boolean, startOfDay: StartOfDay | null = null, noWait = false): Promise<string> {
  const wait = SPACING_MS - (Date.now() - (lastRun.get(tripId) ?? 0));
  if (!force && wait > 0 && noWait) return "skipped: refreshed in the last 30 seconds";
  if (!force && wait > 0) {
    // Every hole counts (owner 2026-12-07: "a new candle for that minute the new info was added"): instead of dropping this
    // save, run once when the 30 seconds are up (one wait per trip; later saves in the meantime ride along).
    if (waiting.has(tripId)) return "skipped: a refresh is already waiting";
    waiting.add(tripId);
    await new Promise((resolve) => setTimeout(resolve, wait));
    waiting.delete(tripId);
  }
  lastRun.set(tripId, Date.now());
  const view = await load(); // the signed-in caller must be on the trip
  if (view.status !== "ok") return `skipped: trip ${view.status}`;
  if (view.trip.trip.imported) return "skipped: imported trip";
  const snapshot = await loadSavedTripSetup(view.trip);
  const values = snapshot.values as Record<string, unknown>;
  if (!predictSettingsFrom(values).on) return "skipped: Predict is off";
  const golf = tripGolfView(view.trip, values, null, view.viewer.profileId);
  const profiles = await loadPredictProfiles(view.trip, tripId);
  const saved = savedTripMatchesByName(values, snapshot.basis, view.trip.members);
  const markets = runPredict(tripSetupFromPreview(golf.match, golf.structure, {}, profiles, saved));
  const heads = new Set(markets.flatMap(headlineKeys));
  const flow = await tripFlow(tripId), b = liquidity(Math.max(2, memberPlaceIds(view.trip.members).length));
  // Today's earlier changes (owner 2026-12-07: "why can't we see the changes from rounds from today"): with nothing saved
  // from before today, the odds as of the phone's midnight (rounds played before today, holes entered before then) are
  // saved as a real candle at midnight, so the charts and Biggest Movers show what today's rounds moved.
  const errors: string[] = [];
  let morningSaved = 0;
  const fresh = markets.flatMap(poolsFor).filter((p) => heads.has(p.key)).flatMap((p) =>
    marketPrices(p.chances, flow[p.key] ?? [], b).map((price, outcome) => ({ key: p.key, outcome, price: Math.round(price * 10000) / 10000 })));
  // Worked out on opening Predict at most once an hour per trip (re-saving the same midnight prices is harmless), and
  // logged: the day it counts as "today", the newest round it sees, and how many bets differ from now.
  let morningNote = "";
  if (startOfDay && Date.now() - (morningRun.get(tripId) ?? 0) > 60 * 60_000) {
    morningRun.set(tripId, Date.now());
    const morning = await loadPredictProfiles(view.trip, tripId, startOfDay.asOf, startOfDay.day);
    const early = runPredict(tripSetupFromPreview(golf.match, golf.structure, {}, morning, saved));
    const rows = early.flatMap(poolsFor).filter((p) => heads.has(p.key)).flatMap((p) =>
      marketPrices(p.chances, flow[p.key] ?? [], b).map((price, outcome) => ({ key: p.key, outcome, price: Math.round(price * 10000) / 10000, volume: REAL_MOVE })));
    const nowOf = new Map(fresh.map((r) => [`${r.key}#${r.outcome}`, r.price]));
    const diffs = rows.map((r) => Math.abs((nowOf.get(`${r.key}#${r.outcome}`) ?? r.price) - r.price));
    const newest = (await newestRoundDates(view.trip)).join(", ");
    morningNote = `; morning day ${startOfDay.day}, newest rounds ${newest || "none"}, ${diffs.filter((d) => d >= 0.005).length} bets differ (max ${(Math.max(0, ...diffs) * 100).toFixed(1)} pts)`;
    for (let i = 0; i < rows.length; i += 400) { const e = await recordCandles(tripId, rows.slice(i, i + 400), startOfDay.asOf.getTime()); if (e) errors.push(`midnight: ${e}`); }
    morningSaved = rows.length;
  }
  // A new model version: save today's prices fresh (with the new model's midnight odds before them when known) and the
  // version marker, so Biggest Movers starts over from here instead of showing the model's one-time shift.
  if ((await savedModelVersion(tripId)) !== MODEL_VERSION) {
    let starts = 0;
    if (startOfDay) {
      const morning = await loadPredictProfiles(view.trip, tripId, startOfDay.asOf, startOfDay.day);
      const early = runPredict(tripSetupFromPreview(golf.match, golf.structure, {}, morning, saved));
      const rows = early.flatMap(poolsFor).filter((p) => heads.has(p.key)).flatMap((p) =>
        marketPrices(p.chances, flow[p.key] ?? [], b).map((price, outcome) => ({ key: p.key, outcome, price: Math.round(price * 10000) / 10000, volume: 0 })));
      for (let i = 0; i < rows.length; i += 400) { const e = await recordCandles(tripId, rows.slice(i, i + 400)); if (e) errors.push(`model start: ${e}`); }
      starts = rows.length;
    }
    for (let i = 0; i < fresh.length; i += 400) { const e = await recordCandles(tripId, fresh.slice(i, i + 400).map((r) => ({ ...r, volume: REAL_MOVE }))); if (e) errors.push(`model: ${e}`); }
    const e = await recordCandles(tripId, [{ key: MODEL_KEY, outcome: 0, price: MODEL_VERSION / 100, volume: REAL_MOVE }]);
    if (e) errors.push(`marker: ${e}`);
    return `model updated to v${MODEL_VERSION}: saved ${fresh.length} prices (${starts} midnight starts)${errors.length ? ` ERRORS: ${errors.slice(0, 3).join(" | ")}` : ""}`;
  }
  // Only prices that changed (a quarter of a cent or more) since the last real price saved, each with the price before it
  // (so the candle opens at the old price and closes at the new one: the chart shows the jump, Biggest Movers reads it).
  // A first-ever price is saved as it is. Keeps the history small during a live round (owner 2026-12-07: "slow down?").
  const last = await lastRealPrices(tripId);
  const changed = fresh.filter((r) => { const was = last.get(`${r.key}#${r.outcome}`); return was === undefined || Math.abs(was - r.price) >= 0.0025; });
  const before = changed.flatMap((r) => { const was = last.get(`${r.key}#${r.outcome}`); return was === undefined ? [] : [{ key: r.key, outcome: r.outcome, price: was, volume: 0 }]; });
  for (let i = 0; i < before.length; i += 400) { const e = await recordCandles(tripId, before.slice(i, i + 400)); if (e) errors.push(`before: ${e}`); }
  const after = changed.map((r) => ({ ...r, volume: REAL_MOVE }));
  for (let i = 0; i < after.length; i += 400) { const e = await recordCandles(tripId, after.slice(i, i + 400)); if (e) errors.push(`after: ${e}`); }
  // One log line with everything needed to see what happened (owner 2026-12-07: charts / movers not showing).
  return `recorded ${changed.length} changed prices (${fresh.length} prices, ${last.size} saved before, ${before.length} befores, midnight ${morningSaved}${morningNote})${errors.length ? ` ERRORS: ${errors.slice(0, 3).join(" | ")}` : ""}`;
}

/** The trip as this caller sees it, loaded later with the service role only (no request needed). */
export const tripLoader = (tripId: string, current: CurrentProfile) => () => getGolfTripForProfile(tripId, current);

/** After the reply (Next's `after`): never slows down or breaks the save that triggered it. */
export function refreshPredictOddsAfter(tripId: string, load: () => Promise<GolfTripLoad>, force: boolean, startOfDay: StartOfDay | null = null, noWait = false) {
  const task = async () => {
    try { console.log(`predict odds refresh ${tripId}: ${await refreshPredictOdds(tripId, load, force, startOfDay, noWait)}`); }
    catch (e) { console.error("predict odds refresh failed:", e instanceof Error ? e.message : e); }
  };
  try { after(task); } catch { void task(); }
}

/** A saved round (Play, import, league…): refresh the odds of every trip this golfer is on (their form changed). */
export function refreshPredictOddsForPlayerAfter(profileId: string) {
  // The saver's verified profile id (saveMyPlayerRound's callers take it from the signed-in session): loads the trip as them.
  const current = { status: "incomplete", account: null, profileId, displayName: null } as unknown as CurrentProfile;
  const task = async () => {
    try {
      const { data } = await createSupabaseServiceRoleClient().from("golf_trip_members").select("golf_trip_id")
        .eq("profile_id", profileId).or("invitation_status.eq.accepted,role.eq.organizer").limit(50);
      for (const row of (data ?? []) as { golf_trip_id: string }[]) {
        const result = await refreshPredictOdds(row.golf_trip_id, tripLoader(row.golf_trip_id, current), true).catch((e) => `failed: ${e instanceof Error ? e.message : e}`);
        console.log(`predict odds refresh ${row.golf_trip_id} (round saved): ${result}`);
      }
    } catch (e) { console.error("predict odds refresh (player) failed:", e instanceof Error ? e.message : e); }
  };
  try { after(task); } catch { void task(); }
}
