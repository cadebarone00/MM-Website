import "server-only";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { getGolfTripForProfile } from "@/lib/platform/golfTripsServer";
import { getTripRoundScoring } from "@/lib/platform/tripScoringServer";
import type { TripRoundScoring } from "@/lib/platform/tripScoring";
import { initialSetup, setupForViewer, type TripSetupSnapshot } from "@/lib/platform/savedTripSetup";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { canEditTripSetup } from "@/lib/platform/golfTripCoOrganizersServer";
import { tripModForCode, type TripMod } from "@/lib/platform/tripMods";
import { getCoursePreview } from "@/lib/platform/golfGps/coursePreview";
import { libraryIdFromRef } from "@/lib/platform/golfGps/courseRefs";
import { findLibraryCourse } from "@/lib/platform/golfGps/repository/courseLibrarySearch";
import { createGolfCourseApiProvider } from "@/lib/platform/golfGps/providers/golfCourseApi/provider";
import { getGpsProvisioner } from "@/lib/platform/golfGps/gpsProvisioningServer";
import { libraryCourseGpsScoringReady } from "@/lib/platform/golfGps/courseMap/courseMapServer";
import { isSampleTrip, scoringRounds, teeLookups, todaysRounds, totalYardsOf } from "@/lib/website/tripToday";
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
  role: "organizer" | "co-organizer" | "player";
  /** The viewer may save the schedule (organizer or co-organizer). */
  canEdit: boolean;
  setup: TripSetupSnapshot;
  /** Scoring of the rounds from the day before through the day after (server date), by round number, for locks and the Live tag. */
  scoring: Record<number, TripRoundScoring | null>;
  /** Total yards of each round's picked tee, by slot key ("<day>-<slot>"); null when unknown. */
  teeYards: Record<string, number | null>;
  mod: TripMod | null;
  /** Accepted members. */
  players: number;
  /** The local dev sample trip: edits stay in memory and nothing is sent to the server. Only ever true in development. */
  sample: boolean;
}
export type WebsiteTripLoad = WebsiteTrip | "signed-out" | "unfinished" | "not-found" | "failed";

export { todaysRounds };

type Extras = Pick<WebsiteTrip, "role" | "canEdit" | "setup" | "scoring" | "teeYards" | "sample">;

/** One course's tee sets, the same way GET /api/courses/[ref] reads them. A failed or thrown lookup is null (never fails the page). */
async function courseTeeSets(ref: string): Promise<{ name: string; totalYards?: number }[] | null> {
  try {
    const course = await getCoursePreview(ref, {
      findSaved: (id) => findLibraryCourse(id),
      getDetail: (id) => libraryIdFromRef(id) ? Promise.resolve(null) : createGolfCourseApiProvider().getCourseDetail(id),
      canPrepare: (stored) => getGpsProvisioner().canPrepare(stored),
      gpsScoringReady: (id) => libraryCourseGpsScoringReady(id),
    });
    return course?.teeSets ?? null;
  } catch {
    return null;
  }
}

/** Total yards of each round's picked tee by slot key. Each distinct course is looked up once, all at the same time. */
async function loadTeeYards(setup: TripSetupSnapshot): Promise<Record<string, number | null>> {
  const lookups = teeLookups(setup.values, setup.basis);
  const refs = [...new Set(lookups.map((l) => l.ref))];
  const sets = new Map(await Promise.all(refs.map(async (ref) => [ref, await courseTeeSets(ref)] as const)));
  return Object.fromEntries(lookups.map((l) => [l.key, totalYardsOf(sets.get(l.ref) ?? [], l.tee)]));
}

/** The round the board shows: today's, else the latest one already played (same rule as Balata Live). */
export function boardRound(rounds: SavedGolfTrip["rounds"], today: string) {
  return rounds.find((r) => r.playDate === today) ?? [...rounds].reverse().find((r) => r.playDate && r.playDate < today) ?? null;
}

function shape(saved: SavedGolfTrip, displayName: string, isOrganizer: boolean, watch: WatchView, extras: Extras): WebsiteTrip {
  const accepted = saved.members.filter((m) => m.invitationStatus === "accepted");
  const t = saved.trip as SavedGolfTrip["trip"] & { imported?: boolean; trip_code?: string | null };
  return {
    displayName,
    trip: { id: t.id, name: t.name, destination: t.destination, startDate: t.start_date, endDate: t.end_date, imported: Boolean(t.imported) },
    isOrganizer,
    members: accepted.map((m) => ({ name: m.displayName, avatarUrl: m.avatarUrl ?? null, organizer: m.role === "organizer" })),
    invitedCount: saved.members.filter((m) => m.invitationStatus === "pending").length,
    rounds: saved.rounds,
    watch,
    ...extras,
    mod: tripModForCode(t.trip_code),
    players: accepted.length,
  };
}

/**
 * The dev sample trip: the viewer is its organizer and edits stay in memory, so nothing is loaded from the server. Its
 * settings count as saveable so the schedule's editing can be tried (the page's saver sends nothing in sample mode).
 */
function sampleExtras(trip: SavedGolfTrip): Extras {
  return { role: "organizer", canEdit: true, setup: { ...initialSetup(trip), available: true }, scoring: {}, teeYards: {}, sample: true };
}

export async function loadWebsiteTrip(tripId: string, sample = false, today = new Date().toISOString().slice(0, 10)): Promise<WebsiteTripLoad> {
  if (isSampleTrip(sample, process.env.NODE_ENV)) {
    const { trip } = sampleLiveSavedTrip({ visibility: "link", playersCanShare: true, organizer: true });
    return shape(trip, "Sample Golfer", true, sampleLiveTrip(), sampleExtras(trip));
  }
  const current = await getCurrentProfile();
  if (current.status === "signed-out") return "signed-out";
  if (current.status !== "ok") return "unfinished";
  // Local dev server only: the demo trip card on a real login opens the simulator's sample trip, with your own name on top.
  if (tripId === DEMO_TRIP_ID && process.env.NODE_ENV === "development") {
    const { trip } = sampleLiveSavedTrip({ visibility: "link", playersCanShare: true, organizer: true });
    return shape(trip, current.profile.displayName, true, sampleLiveTrip(), sampleExtras(trip));
  }
  try {
    const load = await getGolfTripForProfile(tripId, current);
    if (load.status === "signed-out") return "signed-out";
    if (load.status === "not-found") return "not-found";
    const { trip, viewer } = load;
    const round = boardRound(trip.rounds, today);
    const canEdit = await canEditTripSetup(trip.trip.id, viewer);
    const setup = setupForViewer(await loadSavedTripSetup(trip), canEdit);
    // Rounds from the day before through the day after `today` (the server's UTC date) are scored for the locks and the
    // Live tag, so the browser can pick today's by its own date. The board's round is one of them when it is today's.
    const scored = scoringRounds(setup.values, setup.basis, today);
    const loadScoring = async (roundNumber: number) => { const s = await getTripRoundScoring(viewer.profileId, trip.trip.id, roundNumber); return s === "failed" ? null : s; };
    const [boardScoring, ...scoredRounds] = await Promise.all([
      round && !scored.includes(round.roundNumber) ? loadScoring(round.roundNumber) : Promise.resolve(null),
      ...scored.map(loadScoring),
    ]);
    const scoring: Record<number, TripRoundScoring | null> = Object.fromEntries(scored.map((n, i) => [n, scoredRounds[i]]));
    const boardScore = round ? (scoring[round.roundNumber] ?? boardScoring) : null;
    const teeYards = await loadTeeYards(setup);
    // A copy: spectatorTrip only keeps what the board needs. Members see the trip's place, so it rides along.
    const watch: WatchView = { kind: "trip", trip: { ...spectatorTrip(trip, boardScore, setup, trip.trip.id), place: trip.trip.destination.trim() || null } };
    const role = viewer.isOrganizer ? "organizer" : canEdit ? "co-organizer" : "player";
    return shape(trip, current.profile.displayName, viewer.isOrganizer, watch, { role, canEdit, setup, scoring, teeYards, sample: false });
  } catch (error) {
    console.error("Website trip failed:", error instanceof Error ? error.message : error);
    return "failed";
  }
}
