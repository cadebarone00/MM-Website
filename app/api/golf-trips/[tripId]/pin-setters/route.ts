import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { canEditTripSetup } from "@/lib/platform/golfTripCoOrganizersServer";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { MAX_PIN_SETTERS, PROFILE_ID, tripGpsSettings } from "@/lib/platform/tripGpsScoring";
import { pinSetterWarningNow } from "@/lib/platform/tripGpsServer";
import { markerFailure, markerWriteAllowed } from "@/lib/platform/roundMarkersServer";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";
import { pushPinSettersPicked } from "@/lib/notifications/tripPushes";

const headers = { "Cache-Control": "private, no-store" };
const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status, headers });
type Context = { params: Promise<{ tripId: string }> };

async function open(tripId: string) {
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return { error: fail(view.status === "signed-out" ? 401 : 404, "Trip not found.") };
  const setup = await loadSavedTripSetup(view.trip);
  const me = view.viewer.profileId;
  const captains = Object.values((setup.values.draftCaptains ?? {}) as Record<string, string>);
  const mayPick = !!me && (await canEditTripSetup(tripId, view.viewer) || captains.includes(me));
  return { view, setup, me, mayPick };
}

/** GET: the pin setters, whether I may pick them, and the warning when a GPS round tees off within the hour with none. */
export async function GET(_request: Request, { params }: Context) {
  const { tripId } = await params;
  const trip = await open(tripId);
  if (trip.error) return trip.error;
  const warning = trip.mayPick ? await pinSetterWarningNow(tripId, trip.setup.values, trip.setup.basis) : null;
  return NextResponse.json({ ok: true, pinSetters: tripGpsSettings(trip.setup.values).pinSetters, mayPick: trip.mayPick, warning }, { headers });
}

/** PUT { pinSetters: profile ids }: an organizer, co-organizer or team captain (the database checks it too). */
async function savePUT(request: Request, { params }: Context) {
  if (!markerWriteAllowed(request)) return fail(403, "Invalid origin.");
  const { tripId } = await params;
  const trip = await open(tripId);
  if (trip.error) return trip.error;
  if (!trip.mayPick) return fail(403, "Only an organizer or a captain can pick the pin setters.");
  const ids = ((await request.json().catch(() => null)) as { pinSetters?: unknown } | null)?.pinSetters;
  if (!Array.isArray(ids) || ids.length > MAX_PIN_SETTERS || !ids.every((id) => typeof id === "string" && PROFILE_ID.test(id))) return fail(400, `Pick up to ${MAX_PIN_SETTERS} players.`);
  const { data, error } = await createSupabaseServiceRoleClient().rpc("set_trip_pin_setters", { p_profile: trip.me, p_trip: tripId, p_setters: ids });
  if (error) {
    const failure = markerFailure(error);
    return failure === "not_set_up" ? fail(503, "Pin setters aren't switched on yet.") : failure === "forbidden" ? fail(403, "Only an organizer or a captain can pick the pin setters.")
      : failure === "not_found" ? fail(404, "Trip not found.") : fail(400, "Pick players on this trip.");
  }
  const saved = data as { pinSetters: string[]; added: string[] };
  pushPinSettersPicked(tripId, saved.added.filter((id) => id !== trip.me));
  return NextResponse.json({ ok: true, pinSetters: saved.pinSetters }, { headers });
}
export const PUT = signalsTrip("trip", savePUT);
