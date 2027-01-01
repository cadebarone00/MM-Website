import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { getGolfTripForProfile } from "@/lib/platform/golfTripsServer";
import { canEditTripSetup } from "@/lib/platform/golfTripCoOrganizersServer";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { loadFinishBoard } from "@/lib/platform/roundState/server";
import { saveCompMarks } from "@/lib/platform/tripCompetitionServer";
import { refreshPredictOddsAfter } from "@/lib/platform/predictOddsServer";
import { pushTripCompEnded, pushTripCompStarted } from "@/lib/notifications/tripPushes";
import { pushIslands } from "@/lib/notifications/islandPushServer";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";

/**
 * Start Trip Comp / End Trip Comp (owner 2026-12-31, lib/platform/tripCompetition.ts): the organizer or a co-organizer.
 *   POST { action: "start" }    before any round: the competition locks; everyone hears it is on.
 *   POST { action: "end" }      once every competition round has been ended: the competition is final, "The trip is
 *                               final" goes out, and Predict's trip picks pay.
 *   POST { action: "reopen" }   an ended competition is open again (to add a round or fix a result; picks already paid
 *                               stay paid); or a competition started by mistake, while no round is on yet, is un-started.
 * The server checks the state itself and saves the mark in one go, so a stale phone can't start or end it twice.
 */
async function savePOST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status === "signed-out") return NextResponse.json({ ok: false, error: "Log in first." }, { status: 401 });
    if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Finish setting up your profile first." }, { status: 409 });
    const { tripId } = await params;
    const view = isGolfTripId(tripId) ? await getGolfTripForProfile(tripId, current) : null;
    if (!view || view.status !== "ok") return NextResponse.json({ ok: false, error: "Trip not found." }, { status: 404 });
    if (!(await canEditTripSetup(tripId, view.viewer))) return NextResponse.json({ ok: false, error: "Only the organizer can start or end the trip competition." }, { status: 403 });
    const body = await request.json().catch(() => null) as { action?: unknown } | null;
    const action = body?.action;
    if (action !== "start" && action !== "end" && action !== "reopen") return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });

    const setup = await loadSavedTripSetup(view.trip);
    const board = setup.available ? await loadFinishBoard(view.trip, setup) : null;
    if (!board) return NextResponse.json({ ok: false, error: "Couldn't reach the trip. Try again." }, { status: 503 });
    const { comp } = board, me = current.profile.profileId;
    const refuse = (error: string) => NextResponse.json({ ok: false, error, comp }, { status: 409 });
    if (!comp.has) return refuse("This trip has no competition.");

    if (action === "start") {
      if (comp.started) return NextResponse.json({ ok: true, comp }); // already on (pressed twice, or a round is on)
      const problem = await saveCompMarks(view.trip, me, setup, { compStarted: true, compEnded: false });
      if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 409 });
      pushTripCompStarted(tripId, me);
      return NextResponse.json({ ok: true, comp: { ...comp, started: true } });
    }
    if (action === "end") {
      if (comp.ended) return NextResponse.json({ ok: true, comp });
      if (!comp.complete) return refuse("End every competition round first, then end the trip competition.");
      const problem = await saveCompMarks(view.trip, me, setup, { compEnded: true });
      if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 409 });
      pushTripCompEnded(tripId); // "The trip is final", once
      pushIslands(tripId);
      refreshPredictOddsAfter(tripId, async () => view, true); // the trip-long picks pay
      return NextResponse.json({ ok: true, comp: { ...comp, ended: true } });
    }
    // reopen
    if (comp.ended) {
      const problem = await saveCompMarks(view.trip, me, setup, { compEnded: false });
      if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 409 });
      refreshPredictOddsAfter(tripId, async () => view, true);
      return NextResponse.json({ ok: true, comp: { ...comp, ended: false } });
    }
    const values = setup.values as Record<string, unknown>;
    if (values.compStarted === true && !board.rounds.length && !comp.complete) {
      // Started by mistake: only while no round has been turned on (the list of rounds to run is still empty).
      const problem = await saveCompMarks(view.trip, me, setup, { compStarted: false });
      if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 409 });
      const after = await loadFinishBoard(view.trip, await loadSavedTripSetup(view.trip));
      return NextResponse.json({ ok: true, comp: after?.comp ?? { ...comp, started: false } });
    }
    return refuse("There's nothing to reopen.");
  } catch (error) {
    console.error("Trip competition change failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Couldn't save that. Try again." }, { status: 503 });
  }
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsTrip("trip", savePOST);

/** Room for the Predict odds refresh that runs after the reply. */
export const maxDuration = 120;
