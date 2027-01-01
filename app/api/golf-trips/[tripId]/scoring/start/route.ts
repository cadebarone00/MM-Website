import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { scoringFailure, startRoundReady, startTripGroup, startTripRoundAll, turnOnTripRound } from "@/lib/platform/tripScoringServer";
import { NO_COURSE_YET } from "@/lib/platform/tripScoring";
import { pushIslands } from "@/lib/notifications/islandPushServer";
import { pushTripGroupStarted, pushTripRoundStarted } from "@/lib/notifications/friendRoundPushes";
import { pushFollowersGroupStarted, pushFollowersRoundStarted } from "@/lib/notifications/followPushes";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";
import { pushRoundLive, pushRoundLiveForGroup } from "@/lib/notifications/tripPushes";
import { competitionAllowsRounds } from "@/lib/platform/tripCompetitionServer";
import { roundTurnOnProblem } from "@/lib/platform/tripFlowServer";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Start round (project_specs.md "Start round: a group starts its round, and that locks it"):
 * `{ groupId }` — Round Moments Step 2 (supabase/golf_trip_round_moments.sql): stamps MY Start; the group counts as
 *   started once all but one pressed. The organizer outside the group turns the round on (old app builds' button);
 * `{ roundNumber, turnOn: true }` — the organizer / a co-organizer turns the round on for everyone (rounds go in order);
 * `{ roundNumber, all: true }` — old app builds' "start everyone": now also turns the round on.
 * The database (supabase/golf_trip_start_round.sql) checks who may; scores are refused until a group has started.
 * Not before the round's course + pars are set (owner rule 2026-11-29): 409 with NO_COURSE_YET.
 */
async function savePOST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status === "signed-out") return NextResponse.json({ ok: false, error: "Log in to start your round." }, { status: 401 });
    if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Finish setting up your profile first." }, { status: 409 });
    const { tripId } = await params;
    if (!isGolfTripId(tripId)) return NextResponse.json({ ok: false, error: "Trip not found." }, { status: 404 });
    let body: Record<string, unknown>;
    try { body = await request.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 }); }
    const me = current.profile.profileId;
    // Golf context (owner 2026-12-31): a trip with a competition starts with the organizer's Start Trip Comp (it locks
    // the competition after a warning). No round is turned on or started before that.
    if (!(await competitionAllowsRounds(tripId))) return NextResponse.json({ ok: false, error: "The organizer starts the trip competition first (Start Trip Comp on the trip's Home).", reason: "comp-not-started" }, { status: 409 });
    // The ladder (owner 2027-01-01, lib/platform/tripFlow.ts): a round is turned on only inside a day the organizer has
    // started and not ended. Checked here for every way a round gets turned on, the organizer's own Start included.
    const asked = body?.turnOn === true || body?.all === true ? (typeof body.roundNumber === "number" && Number.isInteger(body.roundNumber) ? { roundNumber: body.roundNumber } : null)
      : typeof body?.groupId === "string" && UUID.test(body.groupId) ? { groupId: body.groupId } : null;
    const held = asked ? await roundTurnOnProblem(tripId, asked) : null;
    if (held) return NextResponse.json({ ok: false, error: held, reason: "flow" }, { status: 409 });
    const notReady = async (which: { groupId: string } | { roundNumber: number }) => {
      const ready = await startRoundReady(me, tripId, which);
      if (ready === "failed") return NextResponse.json({ ok: false, error: "Couldn't start the round. Try again." }, { status: 503 });
      return ready ? null : NextResponse.json({ ok: false, error: NO_COURSE_YET, reason: "no-course" }, { status: 409 });
    };

    if (body?.turnOn === true) {
      const round = body.roundNumber;
      if (typeof round !== "number" || !Number.isInteger(round) || round < 1 || round > 62) return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
      const blocked = await notReady({ roundNumber: round });
      if (blocked) return blocked;
      const { data, error } = await turnOnTripRound(me, tripId, round);
      if (error) { const f = scoringFailure(error); return NextResponse.json({ ok: false, error: f.error }, { status: f.status }); }
      pushIslands(tripId);
      pushRoundLive(tripId, round); // "Round N is live" to everyone playing it (Round Moments Step 4, once)
      const on = data as { roundNumber: number; turnedOnAt: string; turnedOnBy: string };
      return NextResponse.json({ ok: true, turnedOnAt: on.turnedOnAt, turnedOnBy: on.turnedOnBy });
    }

    if (body?.all === true) {
      const round = body.roundNumber;
      if (typeof round !== "number" || !Number.isInteger(round) || round < 1 || round > 62) return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
      const blocked = await notReady({ roundNumber: round });
      if (blocked) return blocked;
      const { data, error } = await startTripRoundAll(me, tripId, round);
      if (error) { const f = scoringFailure(error); return NextResponse.json({ ok: false, error: f.error }, { status: f.status }); }
      pushIslands(tripId); // the island goes live on the group's phones, even closed (S4)
      pushRoundLive(tripId, round); // old "start everyone" now turns the round on
      pushTripRoundStarted(tripId, round); // friends' live rounds: "started a round" (once each)
      pushFollowersRoundStarted(tripId, round); // Balata Live followers (owner 2026-12-16)
      return NextResponse.json({ ok: true, started: data as number });
    }

    const groupId = body?.groupId;
    if (typeof groupId !== "string" || !UUID.test(groupId)) return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
    const blocked = await notReady({ groupId });
    if (blocked) return blocked;
    const { data, error } = await startTripGroup(me, tripId, groupId);
    if (error) { const f = scoringFailure(error); return NextResponse.json({ ok: false, error: f.error }, { status: f.status }); }
    const started = data as { startedAt: string | null; startedBy: string | null; myStartedAt?: string | null };
    if (started.startedAt) {
      pushTripGroupStarted(groupId); // friends' live rounds: "started a round" (once each)
      pushFollowersGroupStarted(tripId, groupId); // Balata Live followers: the round's first group (owner 2026-12-16)
    }
    pushIslands(tripId); // the island goes live on the group's phones, even closed (S4)
    pushRoundLiveForGroup(tripId, groupId); // the organizer's own Start may have turned the round on (sends once)
    return NextResponse.json({ ok: true, startedAt: started.startedAt, startedBy: started.startedBy, myStartedAt: started.myStartedAt ?? null });
  } catch (error) {
    console.error("Start round failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Couldn't start the round. Try again." }, { status: 503 });
  }
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsTrip("trip", savePOST);
