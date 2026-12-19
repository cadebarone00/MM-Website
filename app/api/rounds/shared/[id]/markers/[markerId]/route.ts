import { NextResponse } from "next/server";
import { handleMarkerChange, handleMarkerSet, handleMarkersGet } from "@/lib/platform/roundMarkersApi";
import { isMarkerId, markerDeps, markerWriteAllowed } from "@/lib/platform/roundMarkersServer";

const headers = { "Cache-Control": "private, no-store" };
const notFound = () => NextResponse.json({ ok: false, error: "We couldn't find that round." }, { status: 404, headers });
const badOrigin = () => NextResponse.json({ ok: false, error: "Invalid origin." }, { status: 403, headers });

type Context = { params: Promise<{ id: string; markerId: string }> };

/** PUT { lat, lng, expectedRevision }: move one of my markers (stale = it changed since I last looked). */
export async function PUT(request: Request, { params }: Context) {
  if (!markerWriteAllowed(request)) return badOrigin();
  const { id, markerId } = await params;
  if (!isMarkerId(markerId)) return notFound();
  const raw = await request.json().catch(() => null);
  const reply = await handleMarkerChange(markerDeps(request, { scope: "play", roundId: id }), markerId, raw);
  return NextResponse.json(reply.body, { status: reply.status, headers });
}
