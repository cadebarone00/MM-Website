import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { organizerEditsFromJson, organizerHoleEditFromBody } from "@/lib/platform/tripOrganizerEdits";
import { tripScoringFromJson } from "@/lib/platform/tripScoring";
import { scoringFailure } from "@/lib/platform/tripScoringServer";
import { notifyRoundChanged } from "@/lib/platform/tripLiveSignal";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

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
    const { data, error } = await createSupabaseServiceRoleClient().rpc("organizer_set_trip_hole", {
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
