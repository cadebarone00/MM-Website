import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { holeEntriesFromBody, holeOpsFromBody } from "@/lib/platform/tripScoring";
import { checkTripScoringWriteScope, getTripRoundScoring, saveTripHoleOps, saveTripHoleScores } from "@/lib/platform/tripScoringServer";
import { scorekeeperOfGroup } from "@/lib/platform/tripScorekeepingServer";
import { pushHighlights } from "@/lib/notifications/highlightPushes";
import { notifyRoundChanged } from "@/lib/platform/tripLiveSignal";
import { getGolfTripForProfile } from "@/lib/platform/golfTripsServer";
import { fillMissingRoundPars } from "@/lib/platform/tripRoundParsServer";
import { pushMoments } from "@/lib/notifications/tripPushes";
import { pushIslands } from "@/lib/notifications/islandPushServer";
import { pushRoundAlerts } from "@/lib/notifications/roundAlertPushes";
import { refreshTripCardOddsAfter } from "@/lib/platform/tripCardOddsServer";
import { refreshPredictOddsAfter, tripLoader } from "@/lib/platform/predictOddsServer";

/** A golfer's card is finished (18 of their own holes in): Predict refreshes now, not on its once-a-minute spacing. */
const cardDone = (scoring: { entries: { scoredProfileId: string; enteredByProfileId: string; strokes: number | null }[] } | null, who: string) =>
  !!scoring && scoring.entries.filter((e) => e.scoredProfileId === who && e.enteredByProfileId === who && e.strokes != null).length >= 18;

/**
 * Saved-trip scoring: save hole entries the signed-in golfer typed, for themselves (strokes + stats) or for the one
 * golfer they attest (strokes only). Who is typing comes from the session; the database refuses anything else.
 * Answers with the round's latest scoring so the sheet sees its attester's entries.
 */
export async function POST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status === "signed-out") return NextResponse.json({ ok: false, error: "Log in to keep score." }, { status: 401 });
    if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Finish setting up your profile first." }, { status: 409 });

    const { tripId } = await params;
    if (!isGolfTripId(tripId)) return NextResponse.json({ ok: false, error: "Trip not found." }, { status: 404 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
    }
    // Queued ops (offline scoring): applied once each, or answered "conflict"; never replayed under another account.
    if (body && typeof body === "object" && "ops" in body) {
      const ops = holeOpsFromBody(body);
      if (!ops.ok) return NextResponse.json({ ok: false, error: ops.error }, { status: 400 });
      if (ops.expectedProfileId !== current.profile.profileId) {
        return NextResponse.json({ ok: false, reason: "wrong-account", error: "These scores were entered under a different account." }, { status: 409 });
      }
      const scope = await checkTripScoringWriteScope(request, tripId, ops.groupId);
      if (scope === "failed") return NextResponse.json({ ok: false, error: "Couldn't save the score. Try again." }, { status: 500 });
      if (scope !== "ok") return NextResponse.json({ ok: false, error: "Round not found." }, { status: 404 });
      // A Scorekeeper round (docs/architecture/scoring-modes.md): only the group's scorekeeper writes, and here only
      // their own card. Anyone else (an older app build, the website) is told the card is kept for them.
      const keeper = await scorekeeperOfGroup(ops.groupId);
      if (keeper === "unknown") return NextResponse.json({ ok: false, error: "Couldn't save the score. Try again." }, { status: 503 });
      if (keeper && (keeper !== current.profile.profileId || ops.scoredProfileId !== keeper)) {
        return NextResponse.json({ ok: false, reason: "locked", error: "Your group's scorekeeper keeps this card." }, { status: 403 });
      }
      const saved = await saveTripHoleOps(current.profile.profileId, ops.groupId, ops.scoredProfileId, ops.ops);
      if (!saved.ok) {
        if (saved.status >= 500) console.error("save_hole_score_ops failed:", saved.error);
        return NextResponse.json({ ok: false, error: saved.error, ...("reason" in saved && saved.reason ? { reason: saved.reason } : {}) }, { status: saved.status });
      }
      if (saved.scoring) notifyRoundChanged(tripId, saved.scoring.roundNumber); pushHighlights(tripId, saved.scoring, current.profile.profileId); pushMoments(tripId); pushIslands(tripId); // Live Activities (S4) + big moments: the Highlights engine + early match wins (Step 6d/6e; never waits)
      refreshTripCardOddsAfter(tripId, true); // My Trips card odds, once per score (after the reply)
      refreshPredictOddsAfter(tripId, tripLoader(tripId, current), cardDone(saved.scoring, ops.scoredProfileId)); // Predict odds + charts (owner 2026-12-07)
      if (ops.scoredProfileId) pushRoundAlerts(ops.scoredProfileId, ops.ops.at(-1)?.entry.hole); // round alerts: one check for the whole batch, the last hole saved
      return NextResponse.json({ ok: true, results: saved.results, scoring: saved.scoring });
    }

    const parsed = holeEntriesFromBody(body);
    if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });

    const scope = await checkTripScoringWriteScope(request, tripId, parsed.groupId);
    if (scope === "failed") return NextResponse.json({ ok: false, error: "Couldn't save the score. Try again." }, { status: 500 });
    if (scope !== "ok") return NextResponse.json({ ok: false, error: "Round not found." }, { status: 404 });
    const keeper = await scorekeeperOfGroup(parsed.groupId);
    if (keeper === "unknown") return NextResponse.json({ ok: false, error: "Couldn't save the score. Try again." }, { status: 503 });
    if (keeper && (keeper !== current.profile.profileId || parsed.scoredProfileId !== keeper)) {
      return NextResponse.json({ ok: false, reason: "locked", error: "Your group's scorekeeper keeps this card." }, { status: 403 });
    }
    const saved = await saveTripHoleScores(current.profile.profileId, parsed.groupId, parsed.scoredProfileId, parsed.clientUpdatedAt, parsed.entries);
    if (!saved.ok) {
      if (saved.status >= 500) console.error("save_hole_scores failed:", saved.error);
      return NextResponse.json({ ok: false, error: saved.error }, { status: saved.status });
    }
    if (saved.scoring) notifyRoundChanged(tripId, saved.scoring.roundNumber); pushHighlights(tripId, saved.scoring, current.profile.profileId); pushMoments(tripId); pushIslands(tripId); // Live Activities (S4) + big moments: the Highlights engine + early match wins (Step 6d/6e; never waits)
      refreshTripCardOddsAfter(tripId, true); // My Trips card odds, once per score (after the reply)
    refreshPredictOddsAfter(tripId, tripLoader(tripId, current), cardDone(saved.scoring, parsed.scoredProfileId)); // Predict odds + charts (owner 2026-12-07)
    if (parsed.scoredProfileId) pushRoundAlerts(parsed.scoredProfileId, parsed.entries.at(-1)?.hole); // round alerts (59 / PR Watch, big plays …)
    return NextResponse.json({ ok: true, scoring: saved.scoring });
  } catch {
    return NextResponse.json({ ok: false, error: "Couldn't save the score. Try again." }, { status: 500 });
  }
}

/** Live sync: verified cookie or bearer reads of the round (?round=<number>), for complete-profile trip members only. */
export async function GET(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Log in to keep score." }, { status: 401 });
    const { tripId } = await params;
    const round = Number(new URL(request.url).searchParams.get("round"));
    if (!isGolfTripId(tripId) || !Number.isInteger(round) || round < 1 || round > 62) return NextResponse.json({ ok: false, error: "Round not found." }, { status: 404 });
    let scoring = await getTripRoundScoring(current.profile.profileId, tripId, round);
    if (scoring === "failed") return NextResponse.json({ ok: false, error: "Couldn't load scores." }, { status: 500 });
    if (!scoring) return NextResponse.json({ ok: false, error: "Round not found." }, { status: 404 });
    // A round with a course but no pars yet (set up before pars filled themselves in, owner 2026-12-24): fill them now.
    if (scoring.pars === null && !scoring.entries.length) {
      const trip = await getGolfTripForProfile(tripId, current).catch(() => null);
      if (trip?.status === "ok" && await fillMissingRoundPars(trip.trip, scoring)) {
        const again = await getTripRoundScoring(current.profile.profileId, tripId, round);
        if (again && again !== "failed") scoring = again;
      }
    }
    return NextResponse.json({ ok: true, scoring }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false, error: "Couldn't load scores." }, { status: 500 });
  }
}

/** Room for the Predict odds refresh that runs after the reply (lib/platform/predictOddsServer.ts; owner 2026-12-07). */
export const maxDuration = 120; // Predict odds wait up to a minute after the reply (owner 2026-12-16); waiting uses no CPU
