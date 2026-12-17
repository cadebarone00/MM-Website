import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/profile/currentProfile";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";
import { pressSaveFromBody } from "@/lib/platform/tripPress";
import { getPressDecisions, savePressDecision } from "@/lib/platform/tripPressServer";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";

/** Balata Press trip rounds: one round's Bank / Press choices (GET ?roundId=) and saving one (POST). Who is acting comes from the session. */
export async function GET(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const current = await getCurrentProfile();
  if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Log in to see the round." }, { status: 401 });
  const { tripId } = await params;
  const roundId = new URL(request.url).searchParams.get("roundId") ?? "";
  if (!isGolfTripId(tripId) || !isGolfTripId(roundId)) return NextResponse.json({ ok: false, error: "Round not found." }, { status: 404 });
  const press = await getPressDecisions(current.profile.profileId, roundId);
  if (press === null) return NextResponse.json({ ok: false, error: "Round not found." }, { status: 404 });
  return NextResponse.json({ ok: true, press }, { headers: { "Cache-Control": "no-store" } });
}

async function savePOST(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const current = await getCurrentProfile();
  if (current.status === "signed-out") return NextResponse.json({ ok: false, error: "Log in to choose." }, { status: 401 });
  if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Finish setting up your profile first." }, { status: 409 });
  const { tripId } = await params;
  if (!isGolfTripId(tripId)) return NextResponse.json({ ok: false, error: "Trip not found." }, { status: 404 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 }); }
  const parsed = pressSaveFromBody(body);
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
  const result = await savePressDecision(current.profile.profileId, tripId, parsed.value);
  if (!result.ok) {
    if (result.status >= 500) console.error("press save failed:", result.error);
    return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, press: result.press });
}

// Phones on the trip look again after a choice (the lightweight "games" signal) (docs/architecture/scaling.md).
export const POST = signalsTrip("games", savePOST);
