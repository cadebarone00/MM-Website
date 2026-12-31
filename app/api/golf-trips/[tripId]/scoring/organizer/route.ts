import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { organizerEditsFromJson, organizerHoleEditFromBody } from "@/lib/platform/tripOrganizerEdits";
import { tripScoringFromJson } from "@/lib/platform/tripScoring";
import { scoringFailure } from "@/lib/platform/tripScoringServer";
import { notifyRoundChanged } from "@/lib/platform/tripLiveSignal";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getGolfTripForProfile } from "@/lib/platform/golfTripsServer";
import { getTripScorekeeping, sharedBallReady, tripSharedBall } from "@/lib/platform/tripScorekeepingServer";
import { loadRoundStamped } from "@/lib/platform/roundState/server";

const headers = { "Cache-Control": "no-store" };

/**
 * Trip Settings → Scorecards (project_specs.md "… organizer score edits", supabase/golf_trip_organizer_score_edits.sql).
 * POST { groupId, golferProfileId, hole, strokes, putts, fairway, green, penaltyFairway, penaltyGreen } — the organizer
 * changes that hole of a player's card, saved right away and logged; answers the round's scoring. Only the organizer
 * (the database checks). GET ?round=N — the round's organizer changes: all for the organizer, a player's own otherwise.
 */
export async function POST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status === "signed-out") return NextResponse.json({ ok: false, error: "Log in to change scores." }, { status: 401, headers });
    if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Finish setting up your profile first." }, { status: 409, headers });
    const { tripId } = await params;
    if (!isGolfTripId(tripId)) return NextResponse.json({ ok: false, error: "Trip not found." }, { status: 404, headers });
    const parsed = organizerHoleEditFromBody(await request.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400, headers });
    const e = parsed.edit;
    // Golf context (owner 2026-12-31): a round the organizer finished is locked. To fix a hole they reopen it first
    // (Trip Settings, Scorecards), fix it, and finish it again.
    const finished = await finishedRoundOf(tripId, e.groupId);
    if (finished !== null) return NextResponse.json({ ok: false, error: `Round ${finished} is finished. Reopen it first, then change the score.`, code: "finished" }, { status: 409, headers });
    // A shared ball (Alternate Shot, Scramble, Chapman): the change goes on every partner's card.
    const side = await ballSideOf(current, tripId, e.groupId, e.golferProfileId);
    const { data, error } = side ? await createSupabaseServiceRoleClient().rpc("organizer_set_trip_ball_hole", {
      p_profile: current.profile.profileId, p_trip: tripId, p_group: e.groupId, p_players: side.players, p_kept_by: side.keptById, p_hole: e.hole, p_strokes: e.strokes,
    }) : await createSupabaseServiceRoleClient().rpc("organizer_set_trip_hole", {
      p_profile: current.profile.profileId, p_trip: tripId, p_group: e.groupId, p_golfer: e.golferProfileId, p_hole: e.hole,
      p_strokes: e.strokes, p_putts: e.putts, p_fairway: e.fairway, p_green: e.green, p_penalty_fairway: e.penaltyFairway, p_penalty_green: e.penaltyGreen,
    });
    if (error) {
      if (error.code === "PGRST202" || error.code === "42883") return NextResponse.json({ ok: false, error: "Organizer score changes aren't set up yet." }, { status: 503, headers });
      const f = scoringFailure(error);
      return NextResponse.json({ ok: false, error: f.error }, { status: f.status, headers });
    }
    const scoring = tripScoringFromJson(data);
    if (scoring) notifyRoundChanged(tripId, scoring.roundNumber);
    return NextResponse.json({ ok: true, scoring }, { headers });
  } catch (error) {
    console.error("Organizer score change failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Couldn't save the change. Try again." }, { status: 503, headers });
  }
}

/** The group's round number when the organizer has finished that round; null = not finished (or not found: the save answers that). */
async function finishedRoundOf(tripId: string, groupId: string): Promise<number | null> {
  const db = createSupabaseServiceRoleClient();
  const group = await db.from("scoring_groups").select("golf_trip_round_id").eq("id", groupId).eq("golf_trip_id", tripId).maybeSingle();
  const roundId = (group.data as { golf_trip_round_id: string | null } | null)?.golf_trip_round_id;
  if (!roundId) return null;
  const round = await db.from("golf_trip_rounds").select("round_number").eq("id", roundId).maybeSingle();
  const number = (round.data as { round_number: number } | null)?.round_number;
  return typeof number === "number" && await loadRoundStamped(tripId, number) ? number : null;
}

/** The side sharing a ball that this golfer is on, or null when they play their own. */
async function ballSideOf(current: Parameters<typeof getGolfTripForProfile>[1] & { status: "ok" }, tripId: string, groupId: string, golferId: string) {
  if (!(await sharedBallReady())) return null;
  const db = createSupabaseServiceRoleClient();
  const group = await db.from("scoring_groups").select("golf_trip_round_id").eq("id", groupId).eq("golf_trip_id", tripId).maybeSingle();
  const round = group.data && await db.from("golf_trip_rounds").select("round_number").eq("id", (group.data as { golf_trip_round_id: string }).golf_trip_round_id).maybeSingle();
  if (!round || !round.data) return null; // the save below answers "Round not found"
  const number = (round.data as { round_number: number }).round_number, me = current.profile.profileId;
  const [trip, keeping] = await Promise.all([getGolfTripForProfile(tripId, current), getTripScorekeeping(me, tripId, number)]);
  if (trip.status !== "ok" || !keeping || typeof keeping === "string") return null;
  return (await tripSharedBall(me, tripId, trip.trip, number, keeping))?.sides.find((s) => s.groupId === groupId && s.players.includes(golferId)) ?? null;
}

export async function GET(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Log in to see scores." }, { status: 401, headers });
    const { tripId } = await params;
    const round = Number(new URL(request.url).searchParams.get("round"));
    if (!isGolfTripId(tripId) || !Number.isInteger(round) || round < 1 || round > 62) return NextResponse.json({ ok: false, error: "Round not found." }, { status: 404, headers });
    const { data, error } = await createSupabaseServiceRoleClient().rpc("trip_organizer_edits_for", { p_profile: current.profile.profileId, p_trip: tripId, p_round_number: round });
    // Not set up yet (SQL not run): no changes to show.
    if (error) return NextResponse.json({ ok: true, edits: [] }, { headers });
    if (data === null) return NextResponse.json({ ok: false, error: "Trip not found." }, { status: 404, headers });
    return NextResponse.json({ ok: true, edits: organizerEditsFromJson(data) }, { headers });
  } catch {
    return NextResponse.json({ ok: true, edits: [] }, { headers });
  }
}
