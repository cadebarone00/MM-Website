import { NextResponse } from "next/server";
import { handleSimDelete, handleSimGet, handleSimPut } from "@/lib/platform/gpsSimRoundApi";
import { gpsSimDeps } from "@/lib/platform/gpsSimRoundServer";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };

/**
 * My simulator round (project_specs.md, "Phone simulator → Play a Round"): the app's GPS Scoring simulator sends each
 * submitted hole here, and HQ's Play a Round reads it. Signed-in accounts only, each its own; never a real round.
 */
export async function GET(request: Request) {
  const reply = await handleSimGet(gpsSimDeps(request));
  return NextResponse.json(reply.body, { status: reply.status, headers });
}

/** Body: { courseRef, hole }. Saves that hole (the same hole again replaces it). */
export async function PUT(request: Request) {
  const reply = await handleSimPut(gpsSimDeps(request), await request.json().catch(() => null));
  return NextResponse.json(reply.body, { status: reply.status, headers });
}

/** Empties my simulator round. */
export async function DELETE(request: Request) {
  const reply = await handleSimDelete(gpsSimDeps(request));
  return NextResponse.json(reply.body, { status: reply.status, headers });
}
