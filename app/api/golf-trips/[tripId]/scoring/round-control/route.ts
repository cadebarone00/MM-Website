import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { endTripRoundEarly, restartTripRound, scoringFailure } from "@/lib/platform/tripScoringServer";
import { pushIslands } from "@/lib/notifications/islandPushServer";
import { pushRoundEndedEarly, pushRoundRestarted } from "@/lib/notifications/tripPushes";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";

/**
 * Round Moments Step 5b (project_specs.md "Step 5 plan"): the organizer / a co-organizer's round controls.
 * `{ roundNumber, action: "restart" }` clears the round (golf_trip_round_restart.sql) so it can start again (or be deleted
 * in Golf Schedule); players hear "Phew…". `{ roundNumber, action: "endEarly" }` closes every card still out as it
 * stands ("Count it as is"; the app marks the round endedEarly so unfinished matches go to the leader).
 * "Don't count it" is a Trip Settings change (compRounds), saved by the app like any setting.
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
    const round = body?.roundNumber;
    if (typeof round !== "number" || !Number.isInteger(round) || round < 1 || round > 62) return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
    const me = current.profile.profileId;

    if (body.action === "restart") {
      const { data, error } = await restartTripRound(me, tripId, round);
      if (error) { const f = scoringFailure(error); return NextResponse.json({ ok: false, error: f.error }, { status: f.status }); }
      pushRoundRestarted(tripId, round, me);
      pushIslands(tripId); // live cards for that round end
      return NextResponse.json({ ok: true, ...(data as object) });
    }
    if (body.action === "endEarly") {
      const { data, error } = await endTripRoundEarly(me, tripId, round);
      if (error) { const f = scoringFailure(error); return NextResponse.json({ ok: false, error: f.error }, { status: f.status }); }
      pushRoundEndedEarly(tripId, round); // "Round N is final" (+ group done, trip final) like a last card going in
      pushIslands(tripId);
      return NextResponse.json({ ok: true, ...(data as object) });
    }
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  } catch (error) {
    console.error("Round control failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Couldn't save that. Try again." }, { status: 503 });
  }
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsTrip("trip", savePOST);
