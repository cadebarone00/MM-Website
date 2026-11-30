import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { getTripRoundScoring } from "@/lib/platform/tripScoringServer";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" };
const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status, headers });
export async function POST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status !== "ok") return fail("Sign in to change attestation.", 401);
    const { tripId } = await params;
    if (!isGolfTripId(tripId)) return fail("Trip not found.", 404);
    const data: unknown = await request.json().catch(() => null);
    if (!data || typeof data !== "object" || Array.isArray(data)) return fail("Check the setting.", 400);
    const body = data as Record<string, unknown>;
    if (body.expectedProfileId !== current.profile.profileId) return fail("This screen was opened under a different account.", 409);
    if (!Number.isInteger(body.round) || (body.round as number) < 1 || (body.round as number) > 62 || typeof body.required !== "boolean") return fail("Check the setting.", 400);
    const { error } = await createSupabaseServiceRoleClient().rpc("set_trip_attestation_required", { p_actor: current.profile.profileId, p_trip: tripId, p_round: body.round, p_required: body.required });
    if (error) {
      if (error.code === "42501") return fail("Only the organizer can change attestation.", 403);
      if (error.code === "P0002") return fail("Round not found.", 404);
      if (error.code === "22023") return fail("Attestation cannot change after the round starts.", 409);
      return fail("Couldn't save attestation. Try again.", 503);
    }
    const scoring = await getTripRoundScoring(current.profile.profileId, tripId, body.round as number);
    if (!scoring || scoring === "failed" || scoring.attestationRequired !== body.required) return fail("The setting may have changed. Reload the round to confirm.", 503);
    return NextResponse.json({ ok: true, scoring }, { headers });
  } catch { return fail("Couldn't save attestation. Try again.", 503); }
}
