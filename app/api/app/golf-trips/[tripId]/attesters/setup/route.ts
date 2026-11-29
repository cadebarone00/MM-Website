import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { getGolfTripForProfile } from "@/lib/platform/golfTripsServer";
import { tripGroupsPayload, tripScoringFromJson } from "@/lib/platform/tripScoring";
import { getTripRoundScoring, teeGroupsFor } from "@/lib/platform/tripScoringServer";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" };
const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status, headers });

/** Opening assignment setup initializes a round once, using the accepted trip roster. */
export async function POST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status !== "ok") return fail("Sign in to set up attesters.", 401);
    const { tripId } = await params;
    if (!isGolfTripId(tripId)) return fail("Trip not found.", 404);
    const value: unknown = await request.json().catch(() => null);
    if (!value || typeof value !== "object" || Array.isArray(value)) return fail("Choose a round.", 400);
    const body = value as Record<string, unknown>;
    if (body.expectedProfileId !== current.profile.profileId) return fail("This screen was opened under a different account.", 409);
    if (!Number.isInteger(body.round) || (body.round as number) < 1 || (body.round as number) > 62) return fail("Choose a round.", 400);
    const trip = await getGolfTripForProfile(tripId, current);
    if (trip.status !== "ok") return fail("Trip not found.", 404);
    if (!trip.viewer.isOrganizer) return fail("Only the organizer can set up attesters.", 403);
    if (!trip.trip.rounds.some(round => round.roundNumber === body.round)) return fail("Round not found.", 404);
    let groups: ReturnType<typeof tripGroupsPayload>;
    const tees = await teeGroupsFor(trip.trip, body.round as number, true);
    try { groups = tripGroupsPayload(trip.trip.members, tees.map(tee => tee.players)); } catch { return fail("At least two accepted players are needed to set up attesters.", 409); }
    const { data, error } = await createSupabaseServiceRoleClient().rpc("ensure_trip_scoring_groups", { p_profile: current.profile.profileId,
      p_trip: tripId, p_round_number: body.round, p_groups: groups });
    if (error) return fail("Couldn't load the round's assignments. Try again.", 503);
    const scoring = tripScoringFromJson(data);
    if (!scoring || scoring.roundNumber !== body.round) return fail("Couldn't confirm the round's assignments. Try again.", 503);
    const refreshed = await getTripRoundScoring(current.profile.profileId, tripId, scoring.roundNumber);
    if (!refreshed || refreshed === "failed") return fail("Could not confirm the round. Refresh and try again.", 503);
    return NextResponse.json({ ok: true, scoring: refreshed }, { headers });
  } catch { return fail("Couldn't load the round's assignments. Try again.", 503); }
}
