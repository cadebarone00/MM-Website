import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { getGolfTripForProfile } from "@/lib/platform/golfTripsServer";
import { planTripRegroup } from "@/lib/platform/tripRegroup";
import { getTripRoundScoring, teeGroupsFor } from "@/lib/platform/tripScoringServer";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" };
const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status, headers });

/** Rebuild the preview on every request; only apply the exact version the organizer reviewed. */
export async function POST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status !== "ok") return fail("Sign in to review groups.", 401);
    const { tripId } = await params;
    if (!isGolfTripId(tripId)) return fail("Trip not found.", 404);
    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) return fail("Choose a round.", 400);
    const value = body as Record<string, unknown>;
    if (value.expectedProfileId !== current.profile.profileId) return fail("This screen was opened under a different account.", 409);
    if (!Number.isInteger(value.round) || (value.round as number) < 1 || (value.round as number) > 62 || !["preview", "apply"].includes(String(value.action))) return fail("Check the request.", 400);
    const trip = await getGolfTripForProfile(tripId, current);
    if (trip.status !== "ok") return fail("Trip not found.", 404);
    if (!trip.viewer.isOrganizer) return fail("Only the organizer can change groups.", 403);
    if (!trip.trip.rounds.some(round => round.roundNumber === value.round)) return fail("Round not found.", 404);
    const scoring = await getTripRoundScoring(current.profile.profileId, tripId, value.round as number);
    if (!scoring || scoring === "failed" || !scoring.groups.length) return fail("Open the round before reviewing its groups.", 409);
    if (scoring.groups.some(group => group.startedAt === undefined)) return fail("Could not confirm whether the round has started. Try again.", 503);
    if (scoring.groups.some(group => group.startedAt !== null || group.lockedAt !== null) || scoring.entries.length) return fail("Groups cannot change after the round starts.", 409);
    const tees = await teeGroupsFor(trip.trip, value.round as number, true);
    const plan = planTripRegroup(trip.trip.members, tees.map(tee => tee.players), scoring.groups);
    const snapshot = [...scoring.groups].sort((a, b) => a.groupNumber - b.groupNumber).map(group => ({ id: group.id, number: group.groupNumber, startHole: group.startHole ?? 1,
      players: [...group.players].sort((a, b) => a.playOrder - b.playOrder).map(player => ({ profileId: player.profileId, attesterProfileId: player.attesterProfileId, side: player.side })) }));
    const version = createHash("sha256").update(JSON.stringify({ snapshot, plan })).digest("hex");
    const names = new Map(trip.trip.members.map(member => [member.profileId, member.displayName]));
    const preview = { version, groups: plan.groups.map(group => ({ preserved: group.preserved, startHole: group.startHole,
      players: group.players.map(player => ({ name: names.get(player.profileId) ?? "Player", attester: names.get(player.attesterProfileId) ?? "Player" })) })),
      removed: scoring.groups.filter(group => plan.removedGroupIds.includes(group.id)).map(group => ({ number: group.groupNumber, startHole: group.startHole ?? 1 })) };
    if (value.action === "preview") return NextResponse.json({ ok: true, preview }, { headers });
    if (typeof value.version !== "string" || value.version !== version) return fail("Groups or the roster changed. Review the new plan before applying it.", 409);
    const { error } = await createSupabaseServiceRoleClient().rpc("apply_trip_regroup", { p_actor: current.profile.profileId, p_trip: tripId,
      p_round: value.round, p_expected: snapshot, p_groups: plan.groups });
    if (error) {
      if (["40001", "22023"].includes(error.code)) return fail("Groups or the roster changed, or the round started. Refresh and review again.", 409);
      if (error.code === "42501") return fail("Only the organizer can change groups.", 403);
      return fail("Couldn't update groups. Refresh and try again.", 503);
    }
    const refreshed = await getTripRoundScoring(current.profile.profileId, tripId, value.round as number);
    if (!refreshed || refreshed === "failed") return fail("Groups may have been saved. Refresh the round to confirm.", 503);
    return NextResponse.json({ ok: true, scoring: refreshed }, { headers });
  } catch { return fail("Couldn't review groups. Try again.", 503); }
}
