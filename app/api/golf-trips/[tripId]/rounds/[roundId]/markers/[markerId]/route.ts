import { NextResponse } from "next/server";
import { handleMarkerChange, handleMarkerSet, handleMarkersGet } from "@/lib/platform/roundMarkersApi";
import { isMarkerId, markerDeps, markerWriteAllowed } from "@/lib/platform/roundMarkersServer";
import { isGolfTripId } from "@/lib/platform/golfTripCreate";

const headers = { "Cache-Control": "private, no-store" };
const notFound = () => NextResponse.json({ ok: false, error: "We couldn't find that round." }, { status: 404, headers });
const badOrigin = () => NextResponse.json({ ok: false, error: "Invalid origin." }, { status: 403, headers });

type Context = { params: Promise<{ tripId: string; roundId: string; markerId: string }> };

/** PUT { lat, lng, expectedRevision }: move a marker (stale = someone moved it first). */
export async function PUT(request: Request, { params }: Context) {
  if (!markerWriteAllowed(request)) return badOrigin();
  const { tripId, roundId, markerId } = await params;
  if (!isGolfTripId(tripId) || !isMarkerId(markerId)) return notFound();
  const raw = await request.json().catch(() => null);
  const reply = await handleMarkerChange(markerDeps(request, { scope: "trip", tripId, roundId }), markerId, raw);
  return NextResponse.json(reply.body, { status: reply.status, headers });
}
