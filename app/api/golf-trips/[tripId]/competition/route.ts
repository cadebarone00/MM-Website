import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { getGolfTripForProfile } from "@/lib/platform/golfTripsServer";
import { canEditTripSetup } from "@/lib/platform/golfTripCoOrganizersServer";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { loadFinishBoard } from "@/lib/platform/roundState/server";
import { saveCompMarks } from "@/lib/platform/tripCompetitionServer";
import { tripTieQuestions } from "@/lib/platform/tripFinalServer";
import { loadTripFlow } from "@/lib/platform/tripFlowServer";
import { dayMarks, flowDay } from "@/lib/platform/tripFlow";
import { refreshPredictOddsAfter } from "@/lib/platform/predictOddsServer";
import { pushTripCompEnded, pushTripCompStarted, pushTripDayEnded, pushTripDayStarted } from "@/lib/notifications/tripPushes";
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
 *
 * The trip's days (owner 2027-01-01, lib/platform/tripFlow.ts), `day` = the golf day's key from the flow:
 *   POST { action: "startDay", day }    after the trip comp is started and the day before is ended. Everyone hears it.
 *   POST { action: "endDay", day }      once every round that day is ended. Everyone hears it; Predict looks again.
 *   POST { action: "reopenDay", day }   an ended day is open again (to reopen a round and fix a score), while the next
 *                                       day has not started.
 * End Trip Comp now waits for every day to be ended. Each step is refused with what has to happen first.
 *
 * A tie at End Trip Comp (owner 2027-01-02, lib/platform/tripFinal.ts teamTieResult): with the Manual tie breaker and
 * the teams level, "end" answers 409 { code: "tied", team: [name, name] }; the app asks "Which team won?" and sends
 * "end" again with teamTieWinner 0 / 1 / "tie" (nobody won). Players tied for first in the individual: 409
 * { code: "tied-individual", players: [{ id, name }] }, then indiTieWinner = a player's id or "tie" (co-champions).
 * Retain needs no question. Reopen clears both answers (the scores may change).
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
    const body = await request.json().catch(() => null) as { action?: unknown; day?: unknown; teamTieWinner?: unknown; indiTieWinner?: unknown } | null;
    const action = body?.action;
    const dayAction = action === "startDay" || action === "endDay" || action === "reopenDay";
    if (action !== "start" && action !== "end" && action !== "reopen" && !dayAction) return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });

    const setup = await loadSavedTripSetup(view.trip);
    const board = setup.available ? await loadFinishBoard(view.trip, setup) : null;
    if (!board) return NextResponse.json({ ok: false, error: "Couldn't reach the trip. Try again." }, { status: 503 });
    const { comp } = board, me = current.profile.profileId;
    const refuse = (error: string) => NextResponse.json({ ok: false, error, comp }, { status: 409 });
    const flow = await loadTripFlow(view.trip, setup);
    if (!flow) return NextResponse.json({ ok: false, error: "Couldn't reach the trip. Try again." }, { status: 503 });

    if (dayAction) {
      const day = typeof body?.day === "string" ? flowDay(flow, body.day) : null;
      if (!day) return NextResponse.json({ ok: false, error: "That day has no rounds." }, { status: 404 });
      const marks = dayMarks(setup.values as Record<string, unknown>);
      if (action === "startDay") {
        if (day.started) return NextResponse.json({ ok: true, flow }); // pressed twice
        if (!day.start.allowed) return refuse(day.start.why ?? `Day ${day.number} can't start yet.`);
        const problem = await saveCompMarks(view.trip, me, setup, { daysStarted: { ...marks.started, [day.key]: true }, daysEnded: { ...marks.ended, [day.key]: false } });
        if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 409 });
        pushTripDayStarted(tripId, day.number, me);
      } else if (action === "endDay") {
        if (day.ended) return NextResponse.json({ ok: true, flow });
        if (!day.end.allowed) return refuse(day.end.why ?? `Day ${day.number} can't end yet.`);
        const problem = await saveCompMarks(view.trip, me, setup, { daysStarted: { ...marks.started, [day.key]: true }, daysEnded: { ...marks.ended, [day.key]: true } });
        if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 409 });
        pushTripDayEnded(tripId, day.number, me);
        pushIslands(tripId);
        refreshPredictOddsAfter(tripId, async () => view, true);
      } else {
        if (!day.ended) return NextResponse.json({ ok: true, flow });
        if (!day.reopen.allowed) return refuse(day.reopen.why ?? `Day ${day.number} can't be reopened.`);
        const problem = await saveCompMarks(view.trip, me, setup, { daysEnded: { ...marks.ended, [day.key]: false } });
        if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 409 });
        refreshPredictOddsAfter(tripId, async () => view, true);
      }
      const after = await loadTripFlow(view.trip, await loadSavedTripSetup(view.trip));
      return NextResponse.json({ ok: true, flow: after ?? flow });
    }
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
      // The ladder: every day started and ended first (which means every round is ended).
      if (!flow.comp.end.allowed) return refuse(flow.comp.end.why ?? "End every day first, then end the trip competition.");
      // A tie the organizer settles (Manual): ask first, then save the answer with the end.
      const ask = await tripTieQuestions(current, tripId).catch(() => null);
      if (!ask) return NextResponse.json({ ok: false, error: "Couldn't read the final scores. Try again." }, { status: 503 });
      const teamAnswer = body?.teamTieWinner, indiAnswer = body?.indiTieWinner;
      if (ask.team && teamAnswer === undefined) return NextResponse.json({ ok: false, code: "tied", team: ask.team, error: "The teams are tied. Pick who won." }, { status: 409 });
      if (ask.team && teamAnswer !== 0 && teamAnswer !== 1 && teamAnswer !== "tie") return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
      if (ask.players.length && indiAnswer === undefined) return NextResponse.json({ ok: false, code: "tied-individual", players: ask.players, error: "Players are tied for first. Pick who won." }, { status: 409 });
      if (ask.players.length && indiAnswer !== "tie" && !ask.players.some((p) => p.id === indiAnswer)) return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
      const problem = await saveCompMarks(view.trip, me, setup, { compEnded: true, ...(ask.team ? { teamTieWinner: teamAnswer } : {}), ...(ask.players.length ? { indiTieWinner: indiAnswer } : {}) });
      if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 409 });
      pushTripCompEnded(tripId); // "The trip is final", once
      pushIslands(tripId);
      refreshPredictOddsAfter(tripId, async () => view, true); // the trip-long picks pay
      return NextResponse.json({ ok: true, comp: { ...comp, ended: true } });
    }
    // reopen
    if (comp.ended) {
      const problem = await saveCompMarks(view.trip, me, setup, { compEnded: false, teamTieWinner: null, indiTieWinner: null });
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
