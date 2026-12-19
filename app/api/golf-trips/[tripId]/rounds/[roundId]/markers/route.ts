import { NextResponse } from "next/server";
import { handleMarkerChange, handleMarkerSet, handleMarkersGet } from "@/lib/platform/roundMarkersApi";
import { isMarkerId, markerDeps, markerWriteAllowed } from "@/lib/platform/roundMarkersServer";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";

const headers = { "Cache-Control": "private, no-store" };
const notFound = () => NextResponse.json({ ok: false, error: "We couldn't find that round." }, { status: 404, headers });
const badOrigin = () => NextResponse.json({ ok: false, error: "Invalid origin." }, { status: 403, headers });

type Context = { params: Promise<{ tripId: string; roundId: string }> };
const send = (reply: { status: number; body: unknown }) => NextResponse.json(reply.body, { status: reply.status, headers });

/** GET: the round's shared tees and pins plus mine. POST { hole, kind, lat, lng, shared }: save one (the database decides who may). */
export async function GET(request: Request, { params }: Context) {
  const { tripId, roundId } = await params;
  if (!isGolfTripId(tripId)) return notFound();
  return send(await handleMarkersGet(markerDeps(request, { scope: "trip", tripId, roundId })));
}

export async function POST(request: Request, { params }: Context) {
  if (!markerWriteAllowed(request)) return badOrigin();
  const { tripId, roundId } = await params;
  if (!isGolfTripId(tripId)) return notFound();
  const raw = await request.json().catch(() => null);
  return send(await handleMarkerSet(markerDeps(request, { scope: "trip", tripId, roundId }), raw));
}
