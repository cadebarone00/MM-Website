import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { tripScoringFromJson } from "@/lib/platform/tripScoring";
import { getTripRoundScoring } from "@/lib/platform/tripScoringServer";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" };
const error = (message: string, status: number) => NextResponse.json({ ok: false, error: message }, { status, headers });

/** The database checks the organizer, trip, group, round and assignment rules under locks. */
export async function POST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status !== "ok") return error("Sign in to change attesters.", 401);
    const { tripId } = await params;
    if (!isGolfTripId(tripId)) return error("Trip not found.", 404);
    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) return error("Check the assignments.", 400);
    const value = body as Record<string, unknown>;
    if (value.expectedProfileId !== current.profile.profileId) return error("This screen was opened under a different account.", 409);
    if (typeof value.groupId !== "string" || !UUID.test(value.groupId) || !Number.isInteger(value.round) || (value.round as number) < 1 || (value.round as number) > 62
      || !Array.isArray(value.assignments) || value.assignments.length < 2 || value.assignments.length > 50
      || value.assignments.some((a: unknown) => !a || typeof a !== "object" || Array.isArray(a) || typeof (a as Record<string, unknown>).playerId !== "string" || !UUID.test((a as { playerId: string }).playerId)
        || typeof (a as Record<string, unknown>).attesterId !== "string" || !UUID.test((a as { attesterId: string }).attesterId))) return error("Check the assignments.", 400);
    const { data, error: dbError } = await createSupabaseServiceRoleClient().rpc("set_trip_group_attesters", { p_actor: current.profile.profileId,
      p_trip: tripId, p_round: value.round, p_group: value.groupId, p_assignments: value.assignments });
    if (dbError) {
      if (dbError.code === "42501") return error("Only the organizer can change attesters.", 403);
      if (dbError.code === "P0002") return error("Round or group not found.", 404);
      if (dbError.code === "22023") return error("Check the assignments. Attesters cannot change after scoring starts.", 409);
      return error("Couldn't save assignments. Try again.", 503);
    }
    const scoring = tripScoringFromJson(data);
    if (!scoring) return error("Could not confirm assignments. Refresh the round.", 503);
    const refreshed = await getTripRoundScoring(current.profile.profileId, tripId, scoring.roundNumber);
    return refreshed && refreshed !== "failed" ? NextResponse.json({ ok: true, scoring: refreshed }, { headers }) : error("Could not confirm assignments. Refresh the round.", 503);
  } catch { return error("Couldn't save assignments. Try again.", 503); }
}
