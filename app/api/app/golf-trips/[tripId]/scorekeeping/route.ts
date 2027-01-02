import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { holeOpsFromBody } from "@/lib/platform/tripScoring";
import { checkTripScoringWriteScope } from "@/lib/platform/tripScoringServer";
import { isScoringMode } from "@/lib/platform/tripScorekeeping";
import { getTripScorekeeping, saveBallOps, saveScorekeeperHoleOps, setBallEditor, setTripGroupScorekeeper, setTripScoringMode, sharedBallReady, submitBallSide, submitScorekeeperGroup, tripSharedBall } from "@/lib/platform/tripScorekeepingServer";
import { getGolfTripForProfile } from "@/lib/platform/golfTripsServer";
import { notifyGroupRoundChanged, notifyRoundChanged } from "@/lib/platform/tripLiveSignal";
import { pushIslands } from "@/lib/notifications/islandPushServer";
import { pushCardSubmitted, pushMoments } from "@/lib/notifications/tripPushes";
import { pushHighlights } from "@/lib/notifications/highlightPushes";
import { pushRoundAlerts } from "@/lib/notifications/roundAlertPushes";
import { pushFriendRoundFinished } from "@/lib/notifications/friendRoundPushes";
import { refreshTripCardOddsAfter } from "@/lib/platform/tripCardOddsServer";
import { refreshPredictOddsAfter, tripLoader } from "@/lib/platform/predictOddsServer";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" };
const fail = (error: string, status: number, extra: object = {}) => NextResponse.json({ ok: false, error, ...extra }, { status, headers });

/**
 * Scorekeeper on trips (owner 2026-12-30, docs/architecture/scoring-modes.md; supabase/golf_trip_scorekeeper.sql).
 * GET ?round=<n>: how the round is scored and each group's scorekeeper, for a trip member. `installed: false` = the SQL
 *   file hasn't been run, so only Individual and Attesting exist (read from the old switch by the app).
 * POST { action }:
 *   "mode"   { round, mode }                 the organizer picks Scorekeeper / Individual / Attesting (until the round starts)
 *   "keeper" { groupId, profileId }          the organizer picks a group's scorekeeper
 *   "scores" { groupId, scoredProfileId, expectedProfileId, ops }   the scorekeeper's queued scores for another player
 *   "submit" { groupId }                     the scorekeeper submits the round for the whole group
 *   "ball-scores" { round, groupId, scoredProfileId (a side's id), expectedProfileId, ops }   a side's one shared score
 *   "ball-editor" { round, groupId, sideId, profileId }   Hand Over: who enters that side's score
 *   "ball-submit" { round, groupId, sideId }              one submit for the side (supabase/golf_trip_shared_ball.sql)
 * Who may do what is decided by the database functions; this route only checks the request and the trip scope.
 */
export async function GET(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status !== "ok") return fail("Log in to keep score.", 401);
    const { tripId } = await params;
    const round = Number(new URL(request.url).searchParams.get("round"));
    if (!isGolfTripId(tripId) || !Number.isInteger(round) || round < 1 || round > 62) return fail("Round not found.", 404);
    const keeping = await getTripScorekeeping(current.profile.profileId, tripId, round);
    if (keeping === "not_installed") return NextResponse.json({ ok: true, installed: false, scorekeeping: null }, { headers });
    if (keeping === "failed") return fail("Couldn't load how this round is scored.", 500);
    if (!keeping) return fail("Round not found.", 404);
    // Alternate Shot, Scramble, Chapman: the sides that share one score. A failure here must not turn into "score your own card".
    let sharedBall = null;
    if (await sharedBallReady()) {
      const trip = await getGolfTripForProfile(tripId, current);
      if (trip.status !== "ok") return fail("Couldn't load how this round is scored.", 500);
      sharedBall = await tripSharedBall(current.profile.profileId, tripId, trip.trip, round, keeping);
    }
    return NextResponse.json({ ok: true, installed: true, scorekeeping: keeping, sharedBall }, { headers });
  } catch { return fail("Couldn't load how this round is scored.", 500); }
}

export async function POST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status === "signed-out") return fail("Log in to keep score.", 401);
    if (current.status !== "ok") return fail("Finish setting up your profile first.", 409);
    const me = current.profile.profileId;
    const { tripId } = await params;
    if (!isGolfTripId(tripId)) return fail("Trip not found.", 404);
    const data: unknown = await request.json().catch(() => null);
    if (!data || typeof data !== "object" || Array.isArray(data)) return fail("Invalid request.", 400);
    const body = data as Record<string, unknown>;

    if (body.action === "mode") {
      if (!Number.isInteger(body.round) || (body.round as number) < 1 || (body.round as number) > 62 || !isScoringMode(body.mode)) return fail("Check the setting.", 400);
      const saved = await setTripScoringMode(me, tripId, body.round as number, body.mode);
      if (!saved.ok) return fail(saved.error, saved.status);
      notifyRoundChanged(tripId, body.round as number);
      return NextResponse.json({ ok: true, mode: saved.mode }, { headers });
    }

    const groupId = body.groupId;
    if (typeof groupId !== "string" || !UUID.test(groupId)) return fail("Invalid request.", 400);
    // The group has to belong to this trip, as the signed-in person sees it (never service-role visibility).
    const scope = await checkTripScoringWriteScope(request, tripId, groupId);
    if (scope === "failed") return fail("Couldn't reach the round. Try again.", 500);
    if (scope !== "ok") return fail("Round not found.", 404);

    if (body.action === "keeper") {
      if (typeof body.profileId !== "string" || !UUID.test(body.profileId)) return fail("Pick a player.", 400);
      const saved = await setTripGroupScorekeeper(me, tripId, groupId, body.profileId);
      if (!saved.ok) return fail(saved.error, saved.status);
      notifyGroupRoundChanged(tripId, groupId);
      return NextResponse.json({ ok: true, scorekeeperId: saved.scorekeeperId }, { headers });
    }

    if (body.action === "scores") {
      const ops = holeOpsFromBody(body);
      if (!ops.ok) return fail(ops.error, 400);
      if (ops.expectedProfileId !== me) return fail("These scores were entered under a different account.", 409, { reason: "wrong-account" });
      const saved = await saveScorekeeperHoleOps(me, ops.groupId, ops.scoredProfileId, ops.ops);
      if (!saved.ok) {
        if (saved.status >= 500) console.error("save_scorekeeper_hole_ops failed:", saved.error);
        return fail(saved.error, saved.status, "reason" in saved && saved.reason ? { reason: saved.reason } : {});
      }
      // The same follow-ups as any saved score (they never wait and never change this answer).
      if (saved.scoring) notifyRoundChanged(tripId, saved.scoring.roundNumber);
      pushHighlights(tripId, saved.scoring, me); pushMoments(tripId); pushIslands(tripId);
      refreshTripCardOddsAfter(tripId, true);
      // A player's 18th score settles their Predict bets now, as it does when they score themselves.
      const done = !!saved.scoring && saved.scoring.entries.filter((e) => e.scoredProfileId === ops.scoredProfileId && e.enteredByProfileId === ops.scoredProfileId && e.strokes != null).length >= 18;
      refreshPredictOddsAfter(tripId, tripLoader(tripId, current), done);
      pushRoundAlerts(ops.scoredProfileId, ops.ops.at(-1)?.entry.hole);
      return NextResponse.json({ ok: true, results: saved.results, scoring: saved.scoring }, { headers });
    }

    if (body.action === "ball-scores" || body.action === "ball-editor" || body.action === "ball-submit") {
      const round = body.round as number;
      if (!Number.isInteger(round) || round < 1 || round > 62) return fail("Invalid request.", 400);
      const ops = body.action === "ball-scores" ? holeOpsFromBody(body) : null;
      if (ops && !ops.ok) return fail(ops.error, 400);
      if (ops?.ok && ops.expectedProfileId !== me) return fail("These scores were entered under a different account.", 409, { reason: "wrong-account" });
      const [trip, keeping] = await Promise.all([getGolfTripForProfile(tripId, current), getTripScorekeeping(me, tripId, round)]);
      if (trip.status !== "ok" || !keeping || typeof keeping === "string") return fail("Couldn't reach the round. Try again.", 500);
      const ball = await tripSharedBall(me, tripId, trip.trip, round, keeping);
      const sideId = ops?.ok ? ops.scoredProfileId : body.sideId;
      const side = ball?.sides.find((s) => s.groupId === groupId && s.id === sideId);
      if (!ball || !side) return fail("That side changed. Close the scorecard and open it again.", 409);
      const mine = ball.sides.find((s) => s.groupId === groupId && s.players.includes(me)) ?? null;

      if (body.action === "ball-editor") {
        if (typeof body.profileId !== "string" || !UUID.test(body.profileId)) return fail("Pick a player.", 400);
        const saved = await setBallEditor(me, tripId, side, body.profileId);
        if (!saved.ok) return fail(saved.error, saved.status);
        notifyRoundChanged(tripId, round);
        return NextResponse.json({ ok: true, editorId: saved.editorId }, { headers });
      }
      if (body.action === "ball-submit") {
        const submitted = await submitBallSide(me, ball, side);
        if (!submitted.ok) { if (submitted.status >= 500) console.error("submit_trip_ball_side failed:", submitted.error); return fail(submitted.error, submitted.status); }
        if (submitted.result.status === "submitted") {
          refreshPredictOddsAfter(tripId, tripLoader(tripId, current), true); notifyGroupRoundChanged(tripId, groupId); pushIslands(tripId); pushCardSubmitted(groupId, me, side.players); /* the same news an own-ball submit sends, naming the side (owner 2026-12-31) */
          for (const player of side.players) pushFriendRoundFinished(player); // owner 2027-01-02: friends hear it, as on an own ball
        }
        return NextResponse.json({ ok: true, ...submitted.result }, { headers });
      }
      if (!ops?.ok) return fail("Invalid request.", 400);
      // Another side's score, from a player who isn't its editor: the copy my side keeps of it (Attesting).
      const copy = ball.mode === "attesting" && side !== mine;
      if (copy && mine?.keepsId !== side.id) return fail("Your side doesn't keep that side's score.", 403);
      const saved = await saveBallOps(me, ball.format, side, copy ? mine : null, ops.ops);
      if (!saved.ok) {
        if (saved.status >= 500) console.error("save_trip_ball_ops failed:", saved.error);
        return fail(saved.error, saved.status, "reason" in saved && saved.reason ? { reason: saved.reason } : {});
      }
      if (saved.scoring) notifyRoundChanged(tripId, saved.scoring.roundNumber);
      // Owner 2027-01-02: Big Moments for a shared ball too, one per side, named for the pair; and the followers' alert.
      pushHighlights(tripId, saved.scoring, me, ball.sides.map((s) => s.players)); pushMoments(tripId); pushIslands(tripId);
      for (const player of side.players) pushRoundAlerts(player, ops.ops.at(-1)?.entry.hole);
      refreshTripCardOddsAfter(tripId, true);
      refreshPredictOddsAfter(tripId, tripLoader(tripId, current), false);
      return NextResponse.json({ ok: true, results: saved.results, scoring: saved.scoring }, { headers });
    }

    if (body.action === "submit") {
      if (body.expectedProfileId !== me) return fail("This round was opened under a different account.", 409, { reason: "wrong-account" });
      const submitted = await submitScorekeeperGroup(me, groupId);
      if (!submitted.ok) {
        if (submitted.status >= 500) console.error("submit_scorekeeper_group failed:", submitted.error);
        return fail(submitted.error, submitted.status);
      }
      if (submitted.result.status === "submitted") {
        refreshPredictOddsAfter(tripId, tripLoader(tripId, current), true); notifyGroupRoundChanged(tripId, groupId); pushIslands(tripId);
        // The same news an ordinary submit sends: the round is in (and final, when this was the last group), and each
        // player's friends hear their round finished.
        pushCardSubmitted(groupId, me);
        const players = submitted.result.scoring?.groups.find((g) => g.id === groupId)?.players ?? [];
        for (const player of players) pushFriendRoundFinished(player.profileId);
      }
      return NextResponse.json({ ok: true, ...submitted.result }, { headers });
    }
    return fail("Invalid request.", 400);
  } catch { return fail("Couldn't save. Try again.", 500); }
}

/** Room for the Predict odds refresh that runs after the reply (the same as the trip scoring route). */
export const maxDuration = 120;
