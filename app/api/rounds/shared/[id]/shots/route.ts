import { NextResponse } from "next/server";
import { handleShotsGet, handleShotsPut } from "@/lib/platform/roundShotsApi";
import { markerWriteAllowed } from "@/lib/platform/roundMarkersServer";
import { playShotsDeps } from "@/lib/platform/roundShotsServer";

const headers = { "Cache-Control": "private, no-store" };
const badOrigin = () => NextResponse.json({ ok: false, error: "Invalid origin." }, { status: 403, headers });

type Context = { params: Promise<{ id: string }> };
const send = (reply: { status: number; body: unknown }) => NextResponse.json(reply.body, { status: reply.status, headers });

/** GET: my dropped GPS shots on this Play round. PUT { hole: HoleShots }: save my shots for one hole. */
export async function GET(request: Request, { params }: Context) {
  const { id } = await params;
  return send(await handleShotsGet(playShotsDeps(request, id)));
}

export async function PUT(request: Request, { params }: Context) {
  if (!markerWriteAllowed(request)) return badOrigin();
  const { id } = await params;
  const raw = await request.json().catch(() => null);
  return send(await handleShotsPut(playShotsDeps(request, id), raw));
}
