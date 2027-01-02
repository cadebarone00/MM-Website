import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { CurrentProfile } from "@/lib/profile/currentProfile";
import { boardTripNetInputs } from "./boardTripNetServer";
import type { GolfTripSummary } from "./golfTripCreate";
import { getGolfTripForProfile } from "./golfTripsServer";
import { importedTripFromJson } from "./pastTripModel";
import { loadSavedTripSetup } from "./savedTripSetupServer";
import { builtTripFinal, importedTripFinal, tieQuestions, type TripFinal } from "./tripFinal";
import { roundsToLoad } from "./tripPlayedRounds";
import { resultsInputFromTrip } from "./tripResults/fromTrip";
import { tripResults } from "./tripResults/index";
import { getTripRoundScoring } from "./tripScoringServer";
import type { TripRoundScoring } from "./tripScoring";

/** Same for everyone on the trip, so kept 2 minutes per server: the trips list is re-read every minute. */
const KEEP_MS = 2 * 60_000;
const kept = new Map<string, { at: number; final: TripFinal | null }>();

/**
 * Trip Archive: how each finished trip ended. Only call with trips the viewer is already known to be on. Never fails the
 * trips list: a trip whose result can't be read is simply left out, and tried again next time.
 */
export async function readTripFinals(current: CurrentProfile, trips: GolfTripSummary[]): Promise<Record<string, TripFinal>> {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" }); // the app's own past / upcoming split
  const past = trips.filter((t) => t.endDate < today).map((t) => t.id);
  const out: Record<string, TripFinal> = {};
  const put = (id: string, final: TripFinal | null) => { kept.set(id, { at: Date.now(), final }); if (final) out[id] = final; };
  const stale = past.filter((id) => {
    const hit = kept.get(id);
    if (!hit || Date.now() - hit.at >= KEEP_MS) return true;
    if (hit.final) out[id] = hit.final;
    return false;
  });
  if (!stale.length) return out;
  try {
    const { data, error } = await createSupabaseServiceRoleClient().from("golf_trip_imported_results").select("golf_trip_id, results").in("golf_trip_id", stale);
    if (error) { console.error("trip finals read failed:", error.message); return out; }
    const imported = new Map(((data ?? []) as { golf_trip_id: string; results: unknown }[]).map((row) => [row.golf_trip_id, row.results]));
    await Promise.all(stale.map(async (id) => {
      try {
        if (!imported.has(id)) return put(id, await builtFinal(current, id, today));
        const trip = importedTripFromJson(imported.get(id));
        put(id, trip && importedTripFinal(trip));
      } catch (e) { console.error("trip final failed:", e instanceof Error ? e.message : e); }
    }));
  } catch (e) { console.error("trip finals failed:", e instanceof Error ? e.message : e); }
  return out;
}

/** A trip built in the app: every played round through the results engine, like its Golf tab. */
async function builtFinal(current: CurrentProfile, tripId: string, today: string): Promise<TripFinal | null> {
  const built = await builtResults(current, tripId, today);
  return built && builtTripFinal(built.values, built.results, built.nameOf);
}

/**
 * End Trip Comp (owner 2027-01-02): what the organizer must still answer about a tie: the two teams when they finished
 * level with nobody picked (Manual), and the players tied for first in the individual. Null = couldn't read the trip.
 */
export async function tripTieQuestions(current: CurrentProfile, tripId: string): Promise<ReturnType<typeof tieQuestions> | null> {
  const built = await builtResults(current, tripId, new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" }));
  return built ? tieQuestions(built.values, built.results, built.nameOf) : { team: null, players: [] };
}

async function builtResults(current: CurrentProfile, tripId: string, today: string) {
  const view = await getGolfTripForProfile(tripId, current);
  if (view.status !== "ok" || view.trip.trip.includes_tournament !== "yes") return null;
  const { trip, viewer } = view;
  const loaded = await Promise.all(roundsToLoad(trip.rounds, today, null).map((n) => getTripRoundScoring(viewer.profileId, tripId, n)));
  // A missing round would make a wrong final score: show none rather than that.
  if (loaded.includes("failed")) throw new Error("a round's scores could not be read");
  const played = loaded.filter((r): r is TripRoundScoring => r !== null && r !== "failed" && r.groups.length > 0);
  if (!played.length) return null;
  const [setup, net] = await Promise.all([loadSavedTripSetup(trip), boardTripNetInputs(trip, today, played)]);
  const results = tripResults(resultsInputFromTrip(trip, setup, played, Object.fromEntries(net), null));
  const names = new Map(trip.members.flatMap((m) => { const id = m.profileId ?? m.withdrawnProfileId; return id ? [[id, m.displayName] as const] : []; }));
  return { values: setup.values as Record<string, unknown>, results, nameOf: (id: string) => names.get(id) };
}
