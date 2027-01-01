import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { endTripRoundEarly, restartTripRound, scoringFailure } from "@/lib/platform/tripScoringServer";
import { pushIslands } from "@/lib/notifications/islandPushServer";
import { pushRoundEndedEarly, pushRoundFinished, pushRoundRestarted } from "@/lib/notifications/tripPushes";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";
import { getGolfTripForProfile } from "@/lib/platform/golfTripsServer";
import { canEditTripSetup } from "@/lib/platform/golfTripCoOrganizersServer";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { loadFinishBoard, loadFinishQueue } from "@/lib/platform/roundState/server";
import { roundStamped } from "@/lib/platform/roundState/finished";
import { refreshPredictOddsAfter } from "@/lib/platform/predictOddsServer";

/**
 * Round Moments Step 5b (project_specs.md "Step 5 plan"): the organizer / a co-organizer's round controls.
 * `{ roundNumber, action: "restart" }` clears the round (golf_trip_round_restart.sql) so it can start again (or be deleted
 * in Golf Schedule); players hear "Phew…". `{ roundNumber, action: "endEarly" }` closes every card still out as it
 * stands ("Count it as is"; the app marks the round endedEarly so unfinished matches go to the leader).
 * "Don't count it" is a Trip Settings change (compRounds), saved by the app like any setting.
 *
 * Finish Round (owner 2026-12-31): a round is official when the organizer finishes it, not when the last card goes in.
 * The app first saves the round's `roundsFinal` mark in Trip Settings (and `endedEarly` when a card is still out), then
 * posts `{ roundNumber, action: "finish" }`: any card still out closes as it stands, everyone hears "Round N is final",
 * and Predict works out what that pays. GET answers the rounds still waiting to be finished (organizers only).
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
    if (body.action === "finish") {
      const view = await getGolfTripForProfile(tripId, current);
      if (view.status !== "ok") return NextResponse.json({ ok: false, error: "Trip not found." }, { status: 404 });
      if (!(await canEditTripSetup(tripId, view.viewer))) return NextResponse.json({ ok: false, error: "Only the organizer can finish a round." }, { status: 403 });
      const setup = await loadSavedTripSetup(view.trip);
      if (!setup.available || !roundStamped(setup.values as Record<string, unknown>, setup.basis, round)) return NextResponse.json({ ok: false, error: "That didn't save. Try again." }, { status: 409 });
      const queue = await loadFinishQueue(view.trip, setup);
      if (!queue) return NextResponse.json({ ok: false, error: "Couldn't reach the round. Try again." }, { status: 503 });
      // A card still out closes as it stands, the way End Round Early always has.
      const waiting = queue.find((item) => item.roundNumber === round);
      const cardsOut = (waiting?.waiting.length ?? 0) > 0;
      // The organizer was told "all cards are in" but one is out after all (reopened for a correction, say): nothing
      // closes behind their back. They look again and get the warning that names who is out.
      if (cardsOut && (setup.values as { endedEarly?: Record<string, boolean> }).endedEarly?.[waiting!.slotKey] !== true) {
        return NextResponse.json({ ok: false, error: "A card is still out. Pull down to refresh, then finish the round again." }, { status: 409 });
      }
      if (cardsOut) {
        const { error } = await endTripRoundEarly(me, tripId, round);
        if (error) { const f = scoringFailure(error); return NextResponse.json({ ok: false, error: f.error }, { status: f.status }); }
        pushRoundEndedEarly(tripId, round); // each group hears it is done; the last one announces the round
      }
      pushRoundFinished(tripId, round); // "Round N is final", once
      pushIslands(tripId);
      refreshPredictOddsAfter(tripId, async () => view, true); // Predict pays what this finishes
      return NextResponse.json({ ok: true, closedCards: cardsOut });
    }
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  } catch (error) {
    console.error("Round control failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Couldn't save that. Try again." }, { status: 503 });
  }
}

/** The rounds waiting for the organizer's Finish Round. Anyone else on the trip gets an empty list. */
export async function GET(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const headers = { "Cache-Control": "no-store" };
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Log in first." }, { status: 401, headers });
    const { tripId } = await params;
    const view = isGolfTripId(tripId) ? await getGolfTripForProfile(tripId, current) : null;
    if (!view || view.status !== "ok") return NextResponse.json({ ok: false, error: "Trip not found." }, { status: 404, headers });
    if (!(await canEditTripSetup(tripId, view.viewer))) return NextResponse.json({ ok: true, rounds: [] }, { headers });
    const setup = await loadSavedTripSetup(view.trip);
    const board = setup.available ? await loadFinishBoard(view.trip, setup) : { rounds: [], comp: null };
    if (!board) return NextResponse.json({ ok: false, error: "Couldn't reach the rounds. Try again." }, { status: 503, headers });
    // `comp`: where the trip competition stands (Start Trip Comp / End Trip Comp, owner 2026-12-31).
    return NextResponse.json({ ok: true, rounds: board.rounds, comp: board.comp }, { headers });
  } catch (error) {
    console.error("Finish queue failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Couldn't reach the rounds. Try again." }, { status: 503, headers });
  }
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsTrip("trip", savePOST);
