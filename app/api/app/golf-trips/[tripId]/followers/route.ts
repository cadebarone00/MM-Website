import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { isEventMember, tripFollowers } from "@/lib/platform/liveFollowsServer";

/**
 * Trip Home → Balata Live box (project_specs.md "Balata Live — Follow", owner 2026-12-16): the trip's followers, members only.
 *   GET [?all=1] → { ok, count, people: up to 3 faces, list?: every account follower }
 */
const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out", error: "Log in to see followers." }, { status: 401, headers });
  const { tripId } = await params;
  if (!isGolfTripId(tripId)) return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400, headers });
  if (!await isEventMember({ kind: "trip", id: tripId }, current.profile.profileId)) return NextResponse.json({ ok: false, code: "not_member", error: "Only the trip can see this." }, { status: 403, headers });
  const result = await tripFollowers(tripId, new URL(request.url).searchParams.get("all") === "1");
  if (result === "not_installed") return NextResponse.json({ ok: false, code: "not_installed", error: "Following isn't switched on yet." }, { status: 503, headers });
  return NextResponse.json({ ok: true, ...result }, { headers });
}
