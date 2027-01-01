import { NextResponse } from "next/server";
import { loadWatchShotMap } from "@/lib/platform/shotMapServer";

/** GET ?player=p3&round=2 (&with=round: with everyone else on it): a Balata Live player's finished GPS holes. data: null = none (or not a watchable trip). */
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params, query = new URL(request.url).searchParams;
  const player = query.get("player") ?? "", round = Number(query.get("round"));
  const headers = { "Cache-Control": "public, max-age=0, s-maxage=15" };
  if (!/^W[A-Z0-9]{5}$/i.test(code.replace(/[^A-Za-z0-9]/g, "")) || !/^p[1-9]\d?$/.test(player) || !Number.isInteger(round) || round < 1 || round > 60) return NextResponse.json({ ok: true, data: null }, { headers });
  const data = await (query.get("with") === "round" ? loadWatchShotMap(code, player, round, true) : loadWatchShotMap(code, player, round)).catch((e) => { console.error("watch hole shots failed:", e instanceof Error ? e.message : e); return null; });
  return NextResponse.json({ ok: true, data }, { headers });
}
