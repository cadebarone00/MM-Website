import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { scoringFailure } from "@/lib/platform/tripScoringServer";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { pushIslands } from "@/lib/notifications/islandPushServer";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Withdrawn (WD), Round Moments Step 5c (project_specs.md "Step 5 plan"): the organizer / a co-organizer.
 * `{ profileId, round, match: "forfeit" | "nullify" | null, remove?: true }` marks a player WD (remove = also take them
 * off the trip, keeping them in the competition as WD); `{ profileId, undo: true }` undoes one pressed by accident.
 * The database (golf_trip_withdrawals.sql) checks who may. Everyone on the trip looks again.
 */
async function savePOST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status === "signed-out") return NextResponse.json({ ok: false, error: "Log in first." }, { status: 401 });
    if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Finish setting up your profile first." }, { status: 409 });
    const { tripId } = await params;
    if (!isGolfTripId(tripId)) return NextResponse.json({ ok: false, error: "Trip not found." }, { status: 404 });
    let body: Record<string, unknown>;
    try { body = await request.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 }); }
    const player = body?.profileId;
    if (typeof player !== "string" || !UUID.test(player)) return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
    const db = createSupabaseServiceRoleClient();
    const me = current.profile.profileId;

    if (body.undo === true) {
      const { data, error } = await db.rpc("undo_golf_trip_withdrawal", { p_profile: me, p_trip: tripId, p_player: player });
      if (error) { const f = scoringFailure(error); return NextResponse.json({ ok: false, error: f.error }, { status: f.status }); }
      return NextResponse.json({ ok: true, undone: data === true });
    }
    const round = body.round, match = body.match ?? null;
    if (typeof round !== "number" || !Number.isInteger(round) || round < 1 || round > 62 || !(match === null || match === "forfeit" || match === "nullify")) {
      return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
    }
    const { data, error } = await db.rpc("withdraw_golf_trip_player", { p_profile: me, p_trip: tripId, p_player: player, p_round_number: round, p_match: match, p_remove: body.remove === true });
    if (error) { const f = scoringFailure(error); return NextResponse.json({ ok: false, error: f.error }, { status: f.status }); }
    pushIslands(tripId); // the board on everyone's lock screen moves them to WD
    return NextResponse.json({ ok: true, withdrawal: data });
  } catch (error) {
    console.error("Withdraw failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Couldn't save that. Try again." }, { status: 503 });
  }
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsTrip("trip", savePOST);
