import { NextResponse } from "next/server";
import { loadWatchShots } from "@/lib/platform/watchShotsServer";

/** GET: the shots Balata Live may show now (30 seconds after a player's last change). `shots: null` = this event has none. */
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const headers = { "Cache-Control": "no-store" };
  if (!/^W[A-Z0-9]{5}$/i.test(code.replace(/[^A-Za-z0-9]/g, ""))) return NextResponse.json({ ok: false }, { status: 404, headers });
  const shots = await loadWatchShots(code);
  return shots === "missing" ? NextResponse.json({ ok: false }, { status: 404, headers }) : NextResponse.json({ ok: true, shots }, { headers });
}
