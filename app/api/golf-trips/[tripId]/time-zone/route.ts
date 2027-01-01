import { NextResponse } from "next/server";
import { canEditTripSetup } from "@/lib/platform/golfTripCoOrganizersServer";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { isTripTimeZone } from "@/lib/platform/tripTimeZones";
import { followDestination, loadTripZone, saveTripZone } from "@/lib/platform/tripTimeZoneServer";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";

/**
 * The trip's time zone (project_specs.md "Expo app Step 6", part 6c; supabase/push_reminders.sql).
 * It follows the trip's destination (owner 2026-12-31, "Trip time zone follows the destination"): the server sets it
 * from the destination's spot on the map unless the organizer picked one by hand.
 *   GET                       any member: { timeZone, recommended, pickedByHand } (timeZone null = none, Central is
 *                             used; recommended = the destination's own zone, null when it has no spot on the map).
 *                             When the organizer asks and the trip has none of its own choosing, it is filled in first.
 *   PUT { timeZone }          the organizer picks one by hand from lib/platform/tripTimeZones.ts
 *   PUT { useRecommended }    the organizer goes back to the destination's zone (it follows the destination again)
 */
const headers = { "Cache-Control": "no-store" };

async function trip(tripId: string) {
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return { error: NextResponse.json({ ok: false, error: view.status === "signed-out" ? "Log in first." : "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404, headers }) };
  return { view };
}

export async function GET(_request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const { tripId } = await params;
  const loaded = await trip(tripId);
  if ("error" in loaded) return loaded.error;
  // A trip made before the zone followed the destination is filled in when its organizer looks.
  const zone = await canEditTripSetup(tripId, loaded.view.viewer) ? await followDestination(tripId) : await loadTripZone(tripId);
  if (zone === "not_installed") return NextResponse.json({ ok: false, code: "not_installed", error: "Couldn't load the time zone." }, { status: 503, headers });
  if (!zone) return NextResponse.json({ ok: false, code: "failed", error: "Couldn't load the time zone." }, { status: 500, headers });
  return NextResponse.json({ ok: true, timeZone: zone.timeZone, recommended: zone.recommended, pickedByHand: zone.pickedByHand }, { headers });
}

async function savePUT(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const { tripId } = await params;
  const loaded = await trip(tripId);
  if ("error" in loaded) return loaded.error;
  // The organizer or a co-organizer (owner 2027-01-01).
  if (!(await canEditTripSetup(tripId, loaded.view.viewer))) return NextResponse.json({ ok: false, error: "Only the organizer or a co-organizer can change the time zone." }, { status: 403, headers });
  const body = await request.json().catch(() => null) as { timeZone?: unknown; useRecommended?: unknown } | null;
  let timeZone: string, byHand = true;
  if (body?.useRecommended === true) {
    const zone = await loadTripZone(tripId);
    if (!zone || zone === "not_installed" || !zone.recommended) return NextResponse.json({ ok: false, error: "This destination has no spot on the map, so there's no time zone to suggest. Pick one from the list." }, { status: 409, headers });
    timeZone = zone.recommended; byHand = false;
  } else if (isTripTimeZone(body?.timeZone)) timeZone = body.timeZone;
  else return NextResponse.json({ ok: false, error: "Pick one of the listed time zones." }, { status: 400, headers });
  const saved = await saveTripZone(tripId, timeZone, byHand);
  if (saved !== "ok") return NextResponse.json({ ok: false, code: saved, error: saved === "not_installed" ? "Trip time zones aren't switched on yet." : "Couldn't save the time zone. Try again." }, { status: saved === "not_installed" ? 503 : 500, headers });
  return NextResponse.json({ ok: true, timeZone, pickedByHand: byHand }, { headers });
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const PUT = signalsTrip("trip", savePUT);
