import { NextResponse } from "next/server";
import { handleReplayGet } from "@/lib/platform/roundReplayApi";
import { replayDeps } from "@/lib/platform/roundReplayServer";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };

/** GET ?hole=18&near=<lat>,<lng>: my most recent saved GPS shots for that hole on the course near that spot (website replay). */
export async function GET(request: Request) {
  const reply = await handleReplayGet(replayDeps(request), new URL(request.url).searchParams);
  return NextResponse.json(reply.body, { status: reply.status, headers });
}
