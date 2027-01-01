import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { isAppOrigin } from "@/lib/app/appCors";
import { getCurrentProfileForRequest, tripProfileId } from "@/lib/profile/currentProfile";
import type { GolfCoordinate } from "./golfGps/domain";
import { libraryCourseGpsInfo, libraryCourseGpsScoringReady } from "./golfGps/courseMap/courseMapServer";
import { findLibraryCourse } from "./golfGps/repository/courseLibrarySearch";
import { markerFromRow, type HoleMarker, type MarkerInput, type MarkerRow, type MarkerScope } from "./golfGps/shots/markers";
import { getGolfTripForProfile } from "./golfTripsServer";
import { notifyTripChanged } from "./tripLiveSignal";
import { pushMarkerMoved, pushMarkerSet } from "@/lib/notifications/tripPushes";
import { tripGpsSettings } from "./tripGpsScoring";
import { loadSavedTripSetup } from "./savedTripSetupServer";
import { loadSharedRound } from "./sharedRoundSave";
import { roundCoursePick } from "./tripRoundPars";
import type { MarkerSaveResult, RoundMarkersDeps } from "./roundMarkersApi";

/**
 * Tees and pins on a round, on the server (supabase/round_hole_markers.sql). The database decides who may save; this
 * file calls its three functions with the signed-in person's id (never one from the request body) and turns the answers
 * into HoleMarker. A table or function the owner has not installed yet is "not_set_up", never a crash.
 */

type DbError = { code?: string; message?: string };
const MISSING = new Set(["42P01", "42883", "PGRST202", "PGRST205"]);

/** A database error as the answer the handler understands. Anything unexpected is logged and thrown (the route answers 500). */
export function markerFailure(error: DbError): "forbidden" | "not_found" | "bad_input" | "not_set_up" {
  if (error.code && MISSING.has(error.code)) return "not_set_up";
  if (error.code === "42501") return "forbidden";
  if (error.code === "P0002") return "not_found";
  if (error.code === "22023") return "bad_input";
  console.error("Round marker call failed:", error.code, error.message);
  throw new Error("Round marker call failed.");
}

function saveResult(data: unknown): MarkerSaveResult {
  const reply = (data ?? {}) as { status?: string; marker?: MarkerRow };
  if (reply.marker && (reply.status === "saved" || reply.status === "already_set" || reply.status === "changed" || reply.status === "stale"))
    return { status: reply.status, marker: markerFromRow(reply.marker) };
  console.error("Round marker call answered something unexpected.");
  throw new Error("Round marker call failed.");
}

/**
 * The markers the person scores against: on a trip, the current mode's only (shared in pin setters mode, else their own);
 * on a Play round, their own. A round they may not see (42501, P0002) is an empty list: course() already answered 404 for it.
 */
export async function listRoundMarkers(profileId: string, scope: MarkerScope, roundId: string): Promise<HoleMarker[] | "not_set_up"> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("round_hole_markers_for", { p_profile: profileId, p_scope: scope, p_round: roundId });
  if (error) {
    const failure = markerFailure(error);
    return failure === "not_set_up" ? failure : [];
  }
  return ((data ?? []) as MarkerRow[]).map(markerFromRow);
}

export async function saveRoundMarker(profileId: string, scope: MarkerScope, roundId: string, input: MarkerInput, shared: boolean): Promise<MarkerSaveResult> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("set_round_hole_marker", {
    p_profile: profileId, p_scope: scope, p_round: roundId, p_hole: input.hole, p_kind: input.kind, p_lat: input.point.lat, p_lng: input.point.lng, p_shared: shared,
  });
  return error ? { status: markerFailure(error) } : saveResult(data);
}

export async function changeRoundMarker(profileId: string, scope: MarkerScope, roundId: string, markerId: string, expectedRevision: number, point: GolfCoordinate): Promise<MarkerSaveResult> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("change_round_hole_marker", {
    p_profile: profileId, p_scope: scope, p_round: roundId, p_marker: markerId, p_expected_revision: expectedRevision, p_lat: point.lat, p_lng: point.lng,
  });
  return error ? { status: markerFailure(error) } : saveResult(data);
}

/**
 * Is GPS scoring on for this library course? Only when HQ's "GPS scoring ready" switch is on AND the course is still
 * fully drawn. Until supabase/course_gps_scoring_ready.sql is run (or on any failure) every course answers false, so
 * the marker routes answer 409.
 */
export async function courseGpsScoringReady(courseId: string): Promise<boolean> {
  return libraryCourseGpsScoringReady(courseId);
}

/**
 * The library course behind a search ref: whether GPS scoring is on, and where it is (HQ's pin first, else the
 * library's, else hole 1's green or tee middle), from one load of the course. A course we do not have is not ready.
 */
async function courseInfo(ref: string): Promise<{ gpsScoringReady: boolean; location: GolfCoordinate | null }> {
  let course = null;
  try { course = (await findLibraryCourse(ref))?.course ?? null; } catch { /* library not set up: not ready */ }
  if (!course) return { gpsScoringReady: false, location: null };
  const { ready, location } = await libraryCourseGpsInfo(course);
  return { gpsScoringReady: ready, location };
}

export type MarkerTarget = { scope: "trip"; tripId: string; roundId: string } | { scope: "play"; roundId: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isMarkerId = (value: string) => UUID.test(value);

/** The handler's deps for one request on one round. */
export function markerDeps(request: Request, target: MarkerTarget): RoundMarkersDeps {
  let who: Promise<{ current: Awaited<ReturnType<typeof getCurrentProfileForRequest>>; profileId: string | null }> | null = null;
  const identity = () => (who ??= getCurrentProfileForRequest(request).then((current) => ({ current, profileId: tripProfileId(current) })));

  // The trip's saved setup, kept from course() so pushSet need not load it again.
  let setupValues: Awaited<ReturnType<typeof loadSavedTripSetup>>["values"] | null = null;

  return {
    profileId: async () => (await identity()).profileId,

    async course() {
      const { current, profileId } = await identity();
      if (!profileId || !UUID.test(target.roundId)) return null;
      if (target.scope === "play") {
        const shared = await loadSharedRound(profileId, target.roundId);
        return shared ? courseInfo(shared.setup.course.ref) : null;
      }
      const view = await getGolfTripForProfile(target.tripId, current);
      if (view.status !== "ok") return null;
      // The round must belong to this trip.
      const { data, error } = await createSupabaseServiceRoleClient().from("golf_trip_rounds").select("round_number")
        .eq("id", target.roundId).eq("golf_trip_id", target.tripId).maybeSingle();
      if (error || !data) return null;
      const setup = await loadSavedTripSetup(view.trip);
      setupValues = setup.values;
      const pick = roundCoursePick(setup.basis, setup.values, (data as { round_number: number }).round_number);
      return pick ? courseInfo(pick.ref) : { gpsScoringReady: false, location: null };
    },

    list: (profileId) => listRoundMarkers(profileId, target.scope, target.roundId),
    set: (profileId, input, shared) => saveRoundMarker(profileId, target.scope, target.roundId, input, shared),
    change: (profileId, markerId, expectedRevision, point) => changeRoundMarker(profileId, target.scope, target.roundId, markerId, expectedRevision, point),

    // Only a trip's shared markers tell the other phones; a Play round has personal markers only.
    signal() { if (target.scope === "trip") { try { notifyTripChanged(target.tripId, "markers"); } catch { /* a signal never fails the save */ } } },
    // Only a first shared save reaches here, and only on a trip; the other pin setters hear it.
    pushSet(marker) { if (target.scope === "trip" && setupValues) pushMarkerSet(target.tripId, marker, tripGpsSettings(setupValues).pinSetters); },
    // Players who finished the hole against the old spot are asked to look at their shots again.
    pushChanged(marker) { if (target.scope === "trip") pushMarkerMoved(target.tripId, target.roundId, marker); },
  };
}

/** Writes come from this website, or from the app carrying its own Bearer login (same rule as the round pars route). */
export function markerWriteAllowed(request: Request): boolean {
  const origin = request.headers.get("origin");
  const bearer = /^Bearer\s/i.test(request.headers.get("authorization") ?? "");
  return origin === new URL(request.url).origin || (bearer && (origin === null || isAppOrigin(origin)));
}
