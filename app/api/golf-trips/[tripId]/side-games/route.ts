import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { sideSaveFromBody } from "@/lib/platform/tripSideGames";
import { getSideDistances, saveSideDistance } from "@/lib/platform/tripSideGamesServer";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";

/**
 * Golf trip → Longest Drive / Closest to the Pin: every distance on the trip (GET), and saving or clearing one (POST).
 * Who is acting comes from the session; the database decides what they may change.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const current = await getCurrentProfile();
  if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Log in to see the results." }, { status: 401 });
  const { tripId } = await params;
  if (!isGolfTripId(tripId)) return NextResponse.json({ ok: false, error: "Trip not found." }, { status: 404 });
  const result = await getSideDistances(current.profile.profileId, tripId);
  if (!result.ok) return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, distances: result.distances }, { headers: { "Cache-Control": "no-store" } });
}

async function savePOST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const current = await getCurrentProfile();
  if (current.status === "signed-out") return NextResponse.json({ ok: false, error: "Log in to enter a distance." }, { status: 401 });
  if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Finish setting up your profile first." }, { status: 409 });
  const { tripId } = await params;
  if (!isGolfTripId(tripId)) return NextResponse.json({ ok: false, error: "Trip not found." }, { status: 404 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 }); }
  const parsed = sideSaveFromBody(body);
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
  const result = await saveSideDistance(current.profile.profileId, tripId, parsed.value);
  if (!result.ok) {
    if (result.status >= 500) console.error("side distance save failed:", result.error);
    return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, distances: result.distances });
}

// Phones on the trip look again after a save (docs/architecture/scaling.md).
export const POST = signalsTrip("games", savePOST);
