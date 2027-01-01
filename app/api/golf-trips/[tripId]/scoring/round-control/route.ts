import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { restartTripRound, scoringFailure } from "@/lib/platform/tripScoringServer";
import { pushIslands } from "@/lib/notifications/islandPushServer";
import { pushRoundFinished, pushRoundRestarted } from "@/lib/notifications/tripPushes";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";
import { getGolfTripForProfile } from "@/lib/platform/golfTripsServer";
import { canEditTripSetup } from "@/lib/platform/golfTripCoOrganizersServer";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { loadFinishBoard } from "@/lib/platform/roundState/server";
import { loadTripFlow } from "@/lib/platform/tripFlowServer";
import { flowRound } from "@/lib/platform/tripFlow";
import { saveCompMarks } from "@/lib/platform/tripCompetitionServer";
import { refreshPredictOddsAfter } from "@/lib/platform/predictOddsServer";

/**
 * Round Moments Step 5b (project_specs.md "Step 5 plan"): the organizer / a co-organizer's round controls.
 * `{ roundNumber, action: "restart" }` clears the round (golf_trip_round_restart.sql) so it can start again (or be deleted
 * in Golf Schedule); players hear "Phew…". `{ roundNumber, action: "endEarly" }` closes every card still out as it
 * stands ("Count it as is"; the app marks the round endedEarly so unfinished matches go to the leader).
 * "Don't count it" is a Trip Settings change (compRounds), saved by the app like any setting.
 *
 * End Round (owner 2026-12-31, the ladder 2027-01-01): a round is official when the organizer ends it, not when the
 * last card goes in, and it can only be ended once every card IS in. `{ roundNumber, action: "end" }`: the server
 * checks that, saves the round's `roundsFinal` mark itself, everyone hears "Round N is final", and Predict works out
 * what that pays. `{ roundNumber, action: "reopen" }` opens it again to fix a score (its day must be open).
 * `endEarly` is refused. GET answers the organizer's whole timeline (`flow`), plus the older `rounds` and `comp`.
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
    // Owner 2027-01-01 (lib/platform/tripFlow.ts): a round ends only when every card is in. Closing cards as they stand
    // ("End Round Early") is gone: a player who stopped playing is marked withdrawn, and a round never waits for them.
    if (body.action === "endEarly") {
      return NextResponse.json({ ok: false, error: "A round ends once every card is in. If a player stopped playing, mark them withdrawn in Trip Settings, Players." }, { status: 409 });
    }
    // End Round / Reopen Round: the organizer's steps on the ladder. The server checks the step and saves the round's
    // mark (Trip Settings `roundsFinal`) itself. "finish" is what app builds before 2027-01-01 send.
    if (body.action === "end" || body.action === "finish" || body.action === "reopen") {
      const view = await getGolfTripForProfile(tripId, current);
      if (view.status !== "ok") return NextResponse.json({ ok: false, error: "Trip not found." }, { status: 404 });
      if (!(await canEditTripSetup(tripId, view.viewer))) return NextResponse.json({ ok: false, error: "Only the organizer can end or reopen a round." }, { status: 403 });
      const setup = await loadSavedTripSetup(view.trip);
      const flow = setup.available ? await loadTripFlow(view.trip, setup) : null;
      if (!flow) return NextResponse.json({ ok: false, error: "Couldn't reach the round. Try again." }, { status: 503 });
      const at = flowRound(flow, round);
      if (!at) return NextResponse.json({ ok: false, error: "Round not found." }, { status: 404 });
      const saved = ((setup.values as Record<string, unknown>).roundsFinal ?? {}) as Record<string, boolean>;
      if (body.action === "reopen") {
        if (!at.round.ended && saved[at.round.slotKey] !== true) return NextResponse.json({ ok: true });
        if (at.round.ended && !at.round.reopen.allowed) return NextResponse.json({ ok: false, error: at.round.reopen.why ?? "That round can't be reopened." }, { status: 409 });
        const problem = await saveCompMarks(view.trip, me, setup, { roundsFinal: { ...saved, [at.round.slotKey]: false } });
        if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 409 });
        refreshPredictOddsAfter(tripId, async () => view, true);
        return NextResponse.json({ ok: true });
      }
      if (at.round.ended) return NextResponse.json({ ok: true, closedCards: false }); // pressed twice
      if (!at.round.turnedOn) return NextResponse.json({ ok: false, error: `Round ${round} has not been turned on.` }, { status: 409 });
      if (!at.round.end.allowed) return NextResponse.json({ ok: false, error: at.round.end.why ?? `Round ${round} can't end yet.` }, { status: 409 });
      const problem = await saveCompMarks(view.trip, me, setup, { roundsFinal: { ...saved, [at.round.slotKey]: true } });
      if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 409 });
      pushRoundFinished(tripId, round); // "Round N is final", once
      pushIslands(tripId);
      refreshPredictOddsAfter(tripId, async () => view, true); // Predict pays what this finishes
      return NextResponse.json({ ok: true, closedCards: false });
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
    // `flow` (owner 2027-01-01, lib/platform/tripFlow.ts): the whole timeline Trip Control draws: the trip comp, each
    // golf day and its rounds, every step with "allowed, and if not why", and each round's players (submitted / live /
    // not started). null = it couldn't be worked out; `rounds` and `comp` stay for app builds before it.
    const flow = setup.available ? await loadTripFlow(view.trip, setup, current.profile.profileId).catch(() => null) : null;
    // `comp`: where the trip competition stands (Start Trip Comp / End Trip Comp, owner 2026-12-31).
    return NextResponse.json({ ok: true, rounds: board.rounds, comp: board.comp, flow }, { headers });
  } catch (error) {
    console.error("Finish queue failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Couldn't reach the rounds. Try again." }, { status: 503, headers });
  }
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsTrip("trip", savePOST);
