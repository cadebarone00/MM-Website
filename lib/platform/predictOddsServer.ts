import "server-only";
import { after } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { predictSettingsFrom, tripGolfView } from "@/lib/platform/tripHome";
import { tripSetupFromPreview } from "@/lib/platform/predictFromPreview";
import { memberPlaceIds, savedTripMatchesByName } from "@/lib/platform/predictFromSaved";
import { runPredict } from "@/lib/platform/predictRun";
import { headlineKeys, poolsFor } from "@/lib/platform/predictPools";
import { liquidity, marketPrices } from "@/lib/platform/predictMarket";
import { loadPredictProfiles } from "@/lib/platform/predictProfilesServer";
import { recordCandles, tripFlow, REAL_MOVE } from "@/lib/platform/predictBookServer";

/**
 * The server's own Predict odds (owner 2026-12-07: "the odds need to change after every round is entered … Biggest Movers
 * after each new round … the charts need to change accordingly, or there is no point"). Whenever a score or a round is
 * saved for anyone on a trip, the server works out the trip's odds exactly as the phones do (same trip data, player
 * profiles and matches → runPredict), moves them by everyone's bets (the house price) and adds every bet's main-line
 * prices to its chart, marked as a real move. Biggest Movers and the charts no longer depend on a phone having Predict
 * open. Hole-by-hole saves are spaced out (one refresh a minute per trip); a finished card or a saved round always refreshes.
 */
const lastRun = new Map<string, number>();
const SPACING_MS = 60_000;

export async function refreshPredictOdds(tripId: string, force: boolean): Promise<"recorded" | "skipped"> {
  const now = Date.now();
  if (!force && now - (lastRun.get(tripId) ?? 0) < SPACING_MS) return "skipped";
  lastRun.set(tripId, now);
  const view = await getGolfTrip(tripId); // the signed-in caller must be on the trip
  if (view.status !== "ok" || view.trip.trip.imported) return "skipped";
  const snapshot = await loadSavedTripSetup(view.trip);
  const values = snapshot.values as Record<string, unknown>;
  if (!predictSettingsFrom(values).on) return "skipped";
  const golf = tripGolfView(view.trip, values, null, view.viewer.profileId);
  if (!golf.competitive) return "skipped";
  const profiles = await loadPredictProfiles(view.trip, tripId);
  const saved = savedTripMatchesByName(values, snapshot.basis, view.trip.members);
  const markets = runPredict(tripSetupFromPreview(golf.match, golf.structure, {}, profiles, saved));
  const heads = new Set(markets.flatMap(headlineKeys));
  const flow = await tripFlow(tripId), b = liquidity(Math.max(2, memberPlaceIds(view.trip.members).length));
  const rows = markets.flatMap(poolsFor).filter((p) => heads.has(p.key)).flatMap((p) =>
    marketPrices(p.chances, flow[p.key] ?? [], b).map((price, outcome) => ({ key: p.key, outcome, price: Math.round(price * 10000) / 10000, volume: REAL_MOVE })));
  // The candle call takes a few hundred rows at a time.
  for (let i = 0; i < rows.length; i += 400) await recordCandles(tripId, rows.slice(i, i + 400));
  return "recorded";
}

/** After the reply (Next's `after`): never slows down or breaks the save that triggered it. */
export function refreshPredictOddsAfter(tripId: string, force: boolean) {
  const task = async () => {
    try { await refreshPredictOdds(tripId, force); }
    catch (e) { console.error("predict odds refresh failed:", e instanceof Error ? e.message : e); }
  };
  try { after(task); } catch { void task(); }
}

/** A saved round (Play, import, league…): refresh the odds of every trip this golfer is on (their form changed). */
export function refreshPredictOddsForPlayerAfter(profileId: string) {
  const task = async () => {
    try {
      const { data } = await createSupabaseServiceRoleClient().from("golf_trip_members").select("golf_trip_id")
        .eq("profile_id", profileId).or("invitation_status.eq.accepted,role.eq.organizer").limit(50);
      for (const row of (data ?? []) as { golf_trip_id: string }[]) await refreshPredictOdds(row.golf_trip_id, true).catch(() => "skipped");
    } catch (e) { console.error("predict odds refresh (player) failed:", e instanceof Error ? e.message : e); }
  };
  try { after(task); } catch { void task(); }
}
