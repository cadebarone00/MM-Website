import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { endTripRoundDelay, scoringFailure, startTripRoundDelay } from "@/lib/platform/tripScoringServer";
import { pushIslands } from "@/lib/notifications/islandPushServer";
import { pushRoundDelay } from "@/lib/notifications/tripPushes";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";

/**
 * Round Moments Step 5a (project_specs.md "Step 5 plan"): the organizer or a co-organizer puts a turned-on round on hold,
 * or resumes it. `{ roundNumber, kind: "rain" | "frost" | "other", reason? }` starts a delay (one at a time; a second
 * tap returns the open one); `{ roundNumber, resume: true }` ends it. The database (golf_trip_round_delays.sql) checks
 * who may. Tee times don't move. Everyone on the trip looks again; the round's players get one push each way.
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

    if (body.resume === true) {
      const { data, error } = await endTripRoundDelay(me, tripId, round);
      if (error) { const f = scoringFailure(error); return NextResponse.json({ ok: false, error: f.error }, { status: f.status }); }
      const ended = data as { id: string | null; resumedAt: string | null };
      if (ended.id) { pushRoundDelay(tripId, round, ended.id, null); pushIslands(tripId); }
      return NextResponse.json({ ok: true, resumedAt: ended.resumedAt });
    }

    const kind = body.kind;
    if (kind !== "rain" && kind !== "frost" && kind !== "other") return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
    const reason = typeof body.reason === "string" ? body.reason.slice(0, 80) : null;
    const { data, error } = await startTripRoundDelay(me, tripId, round, kind, reason);
    if (error) { const f = scoringFailure(error); return NextResponse.json({ ok: false, error: f.error }, { status: f.status }); }
    const delay = data as { id: string; kind: "rain" | "frost" | "other"; reason: string | null; since: string };
    pushRoundDelay(tripId, round, delay.id, { kind: delay.kind, reason: delay.reason, since: delay.since });
    pushIslands(tripId); // "Play suspended" on the lock screen too
    return NextResponse.json({ ok: true, delay: { kind: delay.kind, reason: delay.reason, since: delay.since } });
  } catch (error) {
    console.error("Round delay failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Couldn't save that. Try again." }, { status: 503 });
  }
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsTrip("trip", savePOST);
