import "server-only";
import { setupForViewer, type TripSetupSnapshot } from "./savedTripSetup";
import { loadSavedTripTravel } from "./savedTripTravelServer";
import { loadSavedTripSetup } from "./savedTripSetupServer";
import { getGolfTrip, getImportedTrip, getMyGolfTripFlights } from "./golfTripsServer";
import { importedTripView, type ImportedTripView } from "./importedTripPresentation";
import { getScorecardCorrections, getTripRoundScoring, loadLiveTripScoring, loadPlayedTripRound, tripToday } from "./tripScoringServer";
import { roundsToLoad } from "./tripPlayedRounds";
import { fillMissingRoundPars } from "./tripRoundParsServer";
import { boardTripNetInputs } from "./boardTripNetServer";
import type { BoardNetInputs } from "./boardTripMatches";
import { flightSummary, type GolfTripFlight } from "./golfTripFlights";
import type { SavedGolfTrip, GolfTripViewer } from "./golfTripCreate";
import type { SavedTravelSnapshot } from "./savedTripTravel";
import type { TripRoundScoring } from "./tripScoring";
import type { TripCorrections } from "./tripCorrections";
import type { ImportedEditing } from "@/components/platform/EditImportedResults";
import { predictTeamChances } from "./predictTeamOddsServer";
import { memberPlaceIds } from "./predictFromSaved";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { ImportedTrip } from "./pastTripModel";
import { tripModOf } from "./tripModServer";
import type { TripMod } from "./tripMods";
import { readTripHandoff } from "./tripHandoffServer";

/**
 * Everything the trip page needs, loaded once for whoever is signed in — shared by the website's trip page
 * (app/golf-trips/[tripId]/page.tsx) and the app's data route (/api/app/golf-trips/<id>), so the two can't drift apart.
 * Links (settings, flights) are left to the page, since the website and the app build them differently (golfTripUrl).
 * Plain data only, so it can be sent to the app as JSON.
 */
export type TripPageData =
  | { status: "signed-out" }
  | { status: "not-found" }
  | { status: "imported"; savedTrip: SavedGolfTrip; view: ImportedTripView; editing: Omit<ImportedEditing, "endpoint"> | null; /** The trip's Mod, its own or its folder's (owner 2026-12-24). */ mod?: TripMod | null }
  | { status: "live"; /** The trip's Mod, its own or its folder's (owner 2026-12-24). */ mod?: TripMod | null; savedTrip: SavedGolfTrip; viewer: GolfTripViewer; setupSnapshot: TripSetupSnapshot; planSnapshot: SavedTravelSnapshot;
      flightSummary: ReturnType<typeof flightSummary>;
      /** A hand-off asked of me (supabase/trip_handoff.sql): who asked, and whether they leave once I take over. */
      handoff?: { fromName: string; leave: boolean } | null;
      scoring: { tripId: string; profileId: string; scoring: TripRoundScoring; corrections: TripCorrections | null } | null;
      /** Predict's Team Winner odds [team 1, tie, team 2] for the board's bar (owner 2026-12-08); null = none yet. */
      predictTeam?: [number, number, number] | null;
      /** Every round already played (not today's live one), for the whole-trip results. With ?played=skip: only today's
       *  other rounds — the app merges them into what it has (lib/platform/tripLive.ts afterQuietReload). */
      played?: TripRoundScoring[];
      /** Per round number: what the board needs to work out net scores (par, tee rating/slope, stroke index, handicaps).
       *  With ?played=skip: only the rounds sent; the app keeps the rest it has. */
      netInputs?: Record<number, BoardNetInputs> };

/** Imported trip: the real usernames of accounts picked from search at import (owner 2026-12-14), never made-up ones. */
async function pickedUsernames(trip: ImportedTrip): Promise<Record<string, string>> {
  const picked = trip.players.filter((p) => p.profileId);
  if (!picked.length) return {};
  const { data, error } = await createSupabaseServiceRoleClient().from("profiles").select("id, username").in("id", picked.map((p) => p.profileId!)).is("deleted_at", null);
  if (error) return {};
  const byProfile = new Map(((data ?? []) as { id: string; username: string | null }[]).filter((r) => r.username).map((r) => [r.id, r.username as string]));
  return Object.fromEntries(picked.flatMap((p) => byProfile.has(p.profileId!) ? [[p.id, byProfile.get(p.profileId!)!]] : []));
}

/** `askedRound`: a round already played (?round=<n>, opened from Trip Settings → Corrections). */
export async function loadTripPageData(tripId: string, askedRound?: number, opts?: { played?: boolean }): Promise<TripPageData> {
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return { status: view.status };

  // Imported past trip (Golf Trips → Import past trip): its results, read only. Nothing to score or plan.
  const imported = view.trip.trip.imported ? await getImportedTrip(tripId, view.viewer.profileId) : null;
  // Every year in the Maroon Masters folder gets the maroon look (owner 2026-12-24), played or imported.
  const mod = await tripModOf(tripId, view.trip.trip.trip_code).catch(() => null);
  if (imported) return { status: "imported", mod, savedTrip: view.trip, view: importedTripView(imported.trip, view.trip.members, await pickedUsernames(imported.trip)),
    editing: imported.revision > 0 ? { imported: imported.trip, revision: imported.revision, memberId: view.viewer.memberId, organizer: view.viewer.isOrganizer } : null };

  // Penalty Area hand-off (owner 2026-12-24): the player asked sees an Accept / Decline box on Trip Home. Read alongside the rest.
  const handoff = readTripHandoff(tripId).catch(() => null);
  // Info tab's Flights card: your own flights (empty if flights aren't installed yet; the page never fails over them).
  const mine = await getMyGolfTripFlights(tripId);
  // Scoring: today's round, its playing groups and this golfer's saved scores (none when no round is today or
  // golf_trip_scoring.sql isn't installed yet; the page loads either way).
  const loadRound = () => askedRound !== undefined && Number.isInteger(askedRound) && askedRound >= 1 ? loadPlayedTripRound(view.trip, askedRound) : loadLiveTripScoring(view.trip);
  let live = await loadRound();
  // A round with a course but no pars yet (set up before pars filled themselves in, owner 2026-12-24): fill them now.
  if (live.status === "ok" && await fillMissingRoundPars(view.trip, live.scoring)) live = await loadRound();
  // Corrections + submission history for the same round (none until golf_trip_scoring_corrections.sql is installed).
  const corrections = live.status === "ok" ? await getScorecardCorrections(live.profileId, tripId, live.scoring.roundNumber) : null;
  // Every played round's hole scores (one failing round is skipped, never fails the page) + the net inputs.
  const today = await tripToday(tripId);
  const liveRound = live.status === "ok" ? live.scoring.roundNumber : null;
  // ?played=skip (the app's quiet reloads): only today's other rounds; the phone keeps earlier days and merges these in.
  const skip = opts?.played === false;
  const loaded = await Promise.all(roundsToLoad(view.trip.rounds, today, liveRound, skip).map(n =>
    getTripRoundScoring(view.viewer.profileId, tripId, n).catch(() => "failed" as const)));
  const played: TripRoundScoring[] = loaded.filter((r): r is TripRoundScoring => r !== null && r !== "failed" && r.groups.length > 0);
  const netMap = await boardTripNetInputs(view.trip, today, [...played, ...(live.status === "ok" ? [live.scoring] : [])]).catch(() => new Map<number, BoardNetInputs>());
  const netInputs: Record<number, BoardNetInputs> = Object.fromEntries(netMap);
  return {
    status: "live", mod, savedTrip: view.trip, viewer: view.viewer,
    setupSnapshot: setupForViewer(await loadSavedTripSetup(view.trip), view.viewer.isOrganizer),
    planSnapshot: await loadSavedTripTravel(view.trip, view.viewer),
    flightSummary: flightSummary(mine.status === "ok" ? mine.flights : [], new Date().toISOString().slice(0, 10)),
    scoring: live.status === "ok" ? { tripId, profileId: live.profileId, scoring: live.scoring, corrections } : null,
    predictTeam: await predictTeamChances(tripId, memberPlaceIds(view.trip.members).length).catch(() => null),
    played, netInputs,
    handoff: await handoff.then((h) => h && h.toProfile === view.viewer.profileId ? { fromName: h.fromName, leave: h.leave } : null),
  };
}

/** Trip Settings: the trip, who you are on it, and its saved setup (organizer extras only for the organizer). */
export type TripSettingsData =
  | { status: "signed-out" } | { status: "not-found" }
  | { status: "ok"; savedTrip: SavedGolfTrip; viewer: GolfTripViewer; setupSnapshot: TripSetupSnapshot };
export async function loadTripSettingsData(tripId: string): Promise<TripSettingsData> {
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return { status: view.status };
  return { status: "ok", savedTrip: view.trip, viewer: view.viewer, setupSnapshot: setupForViewer(await loadSavedTripSetup(view.trip), view.viewer.isOrganizer) };
}

/** Trip → Flights: your own flights on this trip. */
export type TripFlightsData = { status: "signed-out" } | { status: "not-found" } | { status: "ok"; flights: GolfTripFlight[]; available: boolean };
export async function loadTripFlightsData(tripId: string): Promise<TripFlightsData> {
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return { status: view.status };
  const mine = await getMyGolfTripFlights(tripId);
  return { status: "ok", flights: mine.status === "ok" ? mine.flights : [], available: mine.status === "ok" };
}
