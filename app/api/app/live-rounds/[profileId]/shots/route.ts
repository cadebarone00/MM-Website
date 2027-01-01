import { NextResponse } from "next/server";
import { handleShotMapGet } from "@/lib/platform/shotMapApi";
import { shotMapDeps } from "@/lib/platform/shotMapServer";

/** GET ?key=<round key> (&with=round: with everyone else on it I may see): a player's finished GPS holes on that round, for the 3D shot page. data: null = none, or not mine to see. */
export async function GET(request: Request, { params }: { params: Promise<{ profileId: string }> }) {
  const query = new URL(request.url).searchParams;
  const reply = await handleShotMapGet(shotMapDeps(request), (await params).profileId, query.get("key") ?? "", query.get("with") === "round");
  return NextResponse.json(reply.body, { status: reply.status, headers: { "Cache-Control": "private, no-store" } });
}
