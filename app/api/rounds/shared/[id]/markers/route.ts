import { NextResponse } from "next/server";
import { handleMarkerChange, handleMarkerSet, handleMarkersGet } from "@/lib/platform/roundMarkersApi";
import { isMarkerId, markerDeps, markerWriteAllowed } from "@/lib/platform/roundMarkersServer";

const headers = { "Cache-Control": "private, no-store" };
const notFound = () => NextResponse.json({ ok: false, error: "We couldn't find that round." }, { status: 404, headers });
const badOrigin = () => NextResponse.json({ ok: false, error: "Invalid origin." }, { status: 403, headers });

type Context = { params: Promise<{ id: string }> };
const send = (reply: { status: number; body: unknown }) => NextResponse.json(reply.body, { status: reply.status, headers });

/** GET: my tees and pins on this Play round. POST { hole, kind, lat, lng, shared: false }: save one of mine. */
export async function GET(request: Request, { params }: Context) {
  const { id } = await params;
  return send(await handleMarkersGet(markerDeps(request, { scope: "play", roundId: id })));
}

export async function POST(request: Request, { params }: Context) {
  if (!markerWriteAllowed(request)) return badOrigin();
  const { id } = await params;
  const raw = await request.json().catch(() => null);
  return send(await handleMarkerSet(markerDeps(request, { scope: "play", roundId: id }), raw));
}
