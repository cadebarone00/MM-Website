import "server-only";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { getGolfTripForProfile } from "@/lib/platform/golfTripsServer";
import { getTripRoundScoring } from "@/lib/platform/tripScoringServer";
import { setupForViewer } from "@/lib/platform/savedTripSetup";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { spectatorTrip, type WatchView } from "@/lib/platform/watchView";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { sampleLiveSavedTrip, sampleLiveTrip } from "@/lib/dev/sampleLive";
import { DEMO_TRIP_ID } from "@/lib/website/playerGolf";

/**
 * Website → Dashboard → Golf trips → one trip (project_specs.md "Website trip dashboard"): the same trip the app shows,
 * read on the server for a member only (getGolfTripForProfile, the app's own loader). Read only. `watch` = the trip's
 * board in the Balata Live shape (built exactly like the live page, so the board shows the same scores).
 */
export interface WebsiteTripMember { name: string; avatarUrl: string | null; organizer: boolean }
export interface WebsiteTrip {
  displayName: string;
  trip: { id: string; name: string; destination: string; startDate: string | null; endDate: string | null; imported: boolean };
  isOrganizer: boolean;
  members: WebsiteTripMember[];
  invitedCount: number;
  rounds: SavedGolfTrip["rounds"];
  watch: WatchView;
}
export type WebsiteTripLoad = WebsiteTrip | "signed-out" | "unfinished" | "not-found" | "failed";

/** The round the board shows: today's, else the latest one already played (same rule as Balata Live). */
export function boardRound(rounds: SavedGolfTrip["rounds"], today: string) {
  return rounds.find((r) => r.playDate === today) ?? [...rounds].reverse().find((r) => r.playDate && r.playDate < today) ?? null;
}

function shape(saved: SavedGolfTrip, displayName: string, isOrganizer: boolean, watch: WatchView): WebsiteTrip {
  const accepted = saved.members.filter((m) => m.invitationStatus === "accepted");
  const t = saved.trip as SavedGolfTrip["trip"] & { imported?: boolean };
  return {
    displayName,
    trip: { id: t.id, name: t.name, destination: t.destination, startDate: t.start_date, endDate: t.end_date, imported: Boolean(t.imported) },
    isOrganizer,
    members: accepted.map((m) => ({ name: m.displayName, avatarUrl: m.avatarUrl ?? null, organizer: m.role === "organizer" })),
    invitedCount: saved.members.filter((m) => m.invitationStatus === "pending").length,
    rounds: saved.rounds,
    watch,
  };
}

export async function loadWebsiteTrip(tripId: string, sample = false, today = new Date().toISOString().slice(0, 10)): Promise<WebsiteTripLoad> {
  if (sample && process.env.NODE_ENV === "development") {
    const { trip } = sampleLiveSavedTrip({ visibility: "link", playersCanShare: true, organizer: true });
    return shape(trip, "Sample Golfer", true, sampleLiveTrip());
  }
  const current = await getCurrentProfile();
  if (current.status === "signed-out") return "signed-out";
  if (current.status !== "ok") return "unfinished";
  // Local dev server only: the demo trip card on a real login opens the simulator's sample trip, with your own name on top.
  if (tripId === DEMO_TRIP_ID && process.env.NODE_ENV === "development") {
    const { trip } = sampleLiveSavedTrip({ visibility: "link", playersCanShare: true, organizer: true });
    return shape(trip, current.profile.displayName, true, sampleLiveTrip());
  }
  try {
    const load = await getGolfTripForProfile(tripId, current);
    if (load.status === "signed-out") return "signed-out";
    if (load.status === "not-found") return "not-found";
    const { trip, viewer } = load;
    const round = boardRound(trip.rounds, today);
    const scoring = round ? await getTripRoundScoring(viewer.profileId, trip.trip.id, round.roundNumber) : null;
    const setup = setupForViewer(await loadSavedTripSetup(trip), viewer.isOrganizer);
    // A copy: spectatorTrip only keeps what the board needs. Members see the trip's place, so it rides along.
    const watch: WatchView = { kind: "trip", trip: { ...spectatorTrip(trip, scoring === "failed" ? null : scoring, setup, trip.trip.id), place: trip.trip.destination.trim() || null } };
    return shape(trip, current.profile.displayName, viewer.isOrganizer, watch);
  } catch (error) {
    console.error("Website trip failed:", error instanceof Error ? error.message : error);
    return "failed";
  }
}
