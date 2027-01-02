import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { getGolfTripForProfile } from "@/lib/platform/golfTripsServer";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { loadRoundStamped } from "@/lib/platform/roundState/server";
import { refreshPredictOddsAfter, tripLoader } from "@/lib/platform/predictOddsServer";
import { notifyGroupRoundChanged } from "@/lib/platform/tripLiveSignal";
import { pushCardSubmitted, pushCardSubmittedForYou } from "@/lib/notifications/tripPushes";
import { pushIslands } from "@/lib/notifications/islandPushServer";
import { pushFriendRoundFinished } from "@/lib/notifications/friendRoundPushes";

const headers = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fail = (status: number, error: string, extra: Record<string, unknown> = {}) => NextResponse.json({ ok: false, error, ...extra }, { status, headers });

/**
 * Submit for them (owner 2027-01-02, docs/superpowers/specs/2027-01-02-six-fixes-design.md part 5; SQL
 * supabase/golf_trip_organizer_submit.sql). POST { roundNumber, golferProfileId }: the organizer or a co-organizer turns
 * in a player's card when the player never pressed Submit. Every hole needs a score first. The player is told.
 * Answers { ok, status: "submitted" | "already-submitted" } or { ok: false, reason: "incomplete", holes }.
 */
export async function POST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status === "signed-out") return fail(401, "Log in first.");
    if (current.status !== "ok") return fail(409, "Finish setting up your profile first.");
    const { tripId } = await params;
    if (!isGolfTripId(tripId)) return fail(404, "Trip not found.");
    const body = await request.json().catch(() => null) as { roundNumber?: unknown; golferProfileId?: unknown } | null;
    const round = body?.roundNumber, golfer = body?.golferProfileId;
    if (typeof round !== "number" || !Number.isInteger(round) || round < 1 || round > 62 || typeof golfer !== "string" || !UUID.test(golfer)) return fail(400, "Invalid request.");

    const trip = await getGolfTripForProfile(tripId, current);
    if (trip.status !== "ok") return fail(404, "Trip not found.");
    if (!trip.viewer.isOrganizer) return fail(403, "Only the organizer or a co-organizer can submit a card for a player.");
    // A round the organizer ended is locked; reopen it first (Trip Control), like a score change.
    if (await loadRoundStamped(tripId, round)) return fail(409, `Round ${round} is ended. Reopen it first.`);

    const db = createSupabaseServiceRoleClient();
    const rounds = await db.from("golf_trip_rounds").select("id").eq("golf_trip_id", tripId).eq("round_number", round);
    const roundIds = ((rounds.data ?? []) as { id: string }[]).map((r) => r.id);
    const groups = roundIds.length ? await db.from("scoring_groups").select("id").eq("golf_trip_id", tripId).in("golf_trip_round_id", roundIds) : { data: [] };
    const groupIds = ((groups.data ?? []) as { id: string }[]).map((g) => g.id);
    const seat = groupIds.length ? await db.from("scoring_group_players").select("group_id").in("group_id", groupIds).eq("profile_id", golfer).maybeSingle() : { data: null };
    const groupId = (seat.data as { group_id: string } | null)?.group_id;
    if (!groupId) return fail(404, "That player hasn't started this round, so there is no card to submit.");

    const { data, error } = await db.rpc("organizer_submit_trip_scorecard", { p_profile: current.profile.profileId, p_trip: tripId, p_group: groupId, p_golfer: golfer });
    if (error) {
      if (error.code === "PGRST202" || error.code === "42883") return fail(503, "Submitting for a player isn't set up yet.");
      if (error.code === "42501") return fail(403, "Only the organizer or a co-organizer can submit a card for a player.");
      if (error.code === "22023" || error.code === "P0002") return fail(409, error.message);
      console.error("organizer_submit_trip_scorecard failed:", error.message);
      return fail(500, "Couldn't submit the card. Try again.");
    }
    const result = data as { status?: string; reason?: string; holes?: number[] } | null;
    if (result?.status === "rejected") return fail(409, `Every hole needs a score first. Missing: ${(result.holes ?? []).join(", ")}.`, { reason: result.reason, holes: result.holes ?? [] });
    if (result?.status === "submitted") {
      // The same news as the player's own submit, plus "your card was submitted for you". Sent without waiting.
      refreshPredictOddsAfter(tripId, tripLoader(tripId, current), true);
      notifyGroupRoundChanged(tripId, groupId);
      pushCardSubmitted(groupId, golfer);
      pushIslands(tripId);
      pushFriendRoundFinished(golfer);
      pushCardSubmittedForYou(groupId, golfer, current.profile.profileId);
    }
    return NextResponse.json({ ok: true, status: result?.status ?? "submitted" }, { headers });
  } catch (error) {
    console.error("Submit for them failed:", error instanceof Error ? error.message : error);
    return fail(500, "Couldn't submit the card. Try again.");
  }
}
