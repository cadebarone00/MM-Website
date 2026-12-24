import { NextResponse } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { golfTripDetailResponse } from "@/lib/platform/golfTripReadApi";
import { endIslands, openTripIslands } from "@/lib/notifications/islandPushServer";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";

export async function GET(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  return golfTripDetailResponse(request, (await params).tripId);
}

/**
 * Delete Golf Trip (Trip Settings → Organizer). Once supabase/trip_folders.sql is run this RETIRES the trip (owner
 * 2026-12-23): it leaves everyone's Trips page and stays read-only in every member's Trip Archive with every score;
 * nothing is erased. Only the trip's organizer can. A missing trip, someone else's trip and an already-retired
 * trip get the same 404, so a stranger learns nothing.
 */
async function saveDELETE(_request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const current = await getCurrentProfile();
  if (current.status === "signed-out") return NextResponse.json({ ok: false, error: "Log in to delete this trip." }, { status: 401 });
  if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Finish setting up your profile first." }, { status: 409 });

  const { tripId } = await params;
  if (!isGolfTripId(tripId)) return NextResponse.json({ ok: false, error: "Trip not found." }, { status: 404 });

  // Live Activities on players' lock screens: read them first (deleting the trip deletes their addresses), end them after.
  const islands = await openTripIslands(tripId).catch(() => []);
  const { data, error } = await createSupabaseServiceRoleClient().rpc("delete_golf_trip", { p_profile: current.profile.profileId, p_trip: tripId });
  if (error) {
    // Function not installed yet (the delete step of supabase/golf_trips.sql not run in this database).
    if (error.code === "PGRST202" || error.code === "42883") {
      return NextResponse.json({ ok: false, error: "Deleting golf trips isn't switched on yet." }, { status: 503 });
    }
    // Others have joined (supabase/trip_handoff.sql, owner 2026-12-24): hand it off instead, so nobody is stranded.
    if (error.code === "55000") return NextResponse.json({ ok: false, error: error.message }, { status: 409 });
    console.error("delete_golf_trip failed:", error.message);
    return NextResponse.json({ ok: false, error: "We couldn't delete this trip. Try again." }, { status: 500 });
  }
  if (data !== true) return NextResponse.json({ ok: false, error: "This trip couldn't be found, or you're not its organizer." }, { status: 404 });
  await endIslands(islands);

  return NextResponse.json({ ok: true, url: "/golf-trips" });
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const DELETE = signalsTrip("trip", saveDELETE);
