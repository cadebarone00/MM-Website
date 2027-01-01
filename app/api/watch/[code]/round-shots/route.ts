import { NextResponse } from "next/server";
import { loadWatchRound } from "@/lib/platform/watchShotsServer";

/** GET: the round's finished holes for Balata Live TV's stats and replays, each only after the TV is done keeping it back. `round: null` = this event has none. */
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const headers = { "Cache-Control": "public, max-age=0, s-maxage=30" };
  if (!/^W[A-Z0-9]{5}$/i.test(code.replace(/[^A-Za-z0-9]/g, ""))) return NextResponse.json({ ok: false }, { status: 404, headers: { "Cache-Control": "no-store" } });
  const round = await loadWatchRound(code);
  return round === "missing" ? NextResponse.json({ ok: false }, { status: 404, headers: { "Cache-Control": "no-store" } }) : NextResponse.json({ ok: true, round }, { headers });
}
