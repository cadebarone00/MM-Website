import { NextResponse } from "next/server";
import { handleShotsGet, handleShotsPut } from "@/lib/platform/roundShotsApi";
import { markerWriteAllowed } from "@/lib/platform/roundMarkersServer";
import { tripShotsDeps } from "@/lib/platform/roundShotsServer";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";

const headers = { "Cache-Control": "private, no-store" };
const notFound = () => NextResponse.json({ ok: false, error: "We couldn't find that round." }, { status: 404, headers });

type Context = { params: Promise<{ tripId: string; roundId: string }> };
const send = (reply: { status: number; body: unknown }) => NextResponse.json(reply.body, { status: reply.status, headers });

/** GET: my dropped GPS shots on this trip round. PUT { hole: HoleShots }: save my shots for one hole (sent after every shot). */
export async function GET(request: Request, { params }: Context) {
  const { tripId, roundId } = await params;
  if (!isGolfTripId(tripId)) return notFound();
  return send(await handleShotsGet(tripShotsDeps(request, tripId, roundId)));
}

export async function PUT(request: Request, { params }: Context) {
  if (!markerWriteAllowed(request)) return NextResponse.json({ ok: false, error: "Invalid origin." }, { status: 403, headers });
  const { tripId, roundId } = await params;
  if (!isGolfTripId(tripId)) return notFound();
  const raw = await request.json().catch(() => null);
  return send(await handleShotsPut(tripShotsDeps(request, tripId, roundId), raw));
}
