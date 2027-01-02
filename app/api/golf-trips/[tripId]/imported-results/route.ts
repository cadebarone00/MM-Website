import { NextResponse } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getGolfTrip, getImportedTrip } from "@/lib/platform/golfTripsServer";
import { applyResultChanges, resultChangesFromJson } from "@/lib/platform/pastTripModel";

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

/**
 * The app's Edit results screen (owner 2026-12-24): the saved trip, its revision, and whether this person may edit it
 * (the trip's own organizer; supabase/golf_trip_import_round_edits.sql checks again). Members only.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status === "signed-out") return fail(401, "Log in to see results.");
  if (view.status === "not-found") return fail(404, "Trip not found.");
  const saved = await getImportedTrip(tripId, view.viewer.profileId);
  if (!saved) return fail(404, "Trip not found.");
  // The organizer or a co-organizer (owner 2027-01-02).
  const canEdit = view.viewer.isOrganizer && saved.revision > 0;
  return NextResponse.json({ ok: true, trip: saved.trip, revision: saved.revision, canEdit });
}

/**
 * Fix an imported trip's results (supabase/golf_trip_import_edits.sql). Body: { revision, changes }. A player may change
 * only their own scores; the trip's own organizer any score, match winner, hole pars or round (format, points, Nassau). The new results are worked out and checked here, then
 * update_imported_trip_results checks who may change what again, refuses a stale revision and records the change.
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status === "signed-out") return fail(401, "Log in to change results.");
  if (view.status === "not-found") return fail(404, "Trip not found.");
  const saved = await getImportedTrip(tripId, view.viewer.profileId);
  if (!saved) return fail(404, "Trip not found.");
  if (saved.revision === 0) return fail(409, "Fixing results isn't switched on yet.");
  const body = await request.json().catch(() => null) as { revision?: unknown; changes?: unknown } | null;
  const changes = resultChangesFromJson(body?.changes);
  if (!body || !changes || !Number.isInteger(body.revision)) return fail(400, "Invalid request.");
  const applied = applyResultChanges(saved.trip, changes, { memberId: view.viewer.memberId, organizer: view.viewer.isOrganizer }, new Date().toISOString().slice(0, 10));
  if (!applied.ok) return fail(applied.error === "You can only change your own scores." ? 403 : 400, applied.error);
  const { data, error } = await createSupabaseServiceRoleClient().rpc("update_imported_trip_results", {
    p_profile: view.viewer.profileId, p_trip: tripId, p_revision: body.revision, p_changes: changes, p_results: applied.trip,
  });
  if (error) {
    if (error.code === "40001") return fail(409, error.message);
    if (error.code === "42501") return fail(403, "You can only change your own scores.");
    console.error("update_imported_trip_results failed:", error.message);
    return fail(500, "We couldn't save that. Try again.");
  }
  return NextResponse.json({ ok: true, revision: data, results: applied.trip });
}
