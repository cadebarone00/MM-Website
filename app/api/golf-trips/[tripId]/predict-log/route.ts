import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { tripBetLog } from "@/lib/platform/predictBookServer";

/**
 * GET /api/golf-trips/<trip>/predict-log?key=k1&key=k2 (members only; owner 2026-12-17): every bet placed on those pools,
 * newest first — who, how many coins, when, and the side (outcome). The bet sheet's coin total opens it.
 */
type Params = { params: Promise<{ tripId: string }> };
const noStore = { "Cache-Control": "private, no-store" };

export async function GET(request: Request, { params }: Params) {
  const view = await getGolfTrip((await params).tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404, headers: noStore });
  const keys = new URL(request.url).searchParams.getAll("key").filter((k) => k && k.length <= 200).slice(0, 40);
  if (!keys.length) return NextResponse.json({ entries: [] }, { headers: noStore });
  const log = await tripBetLog(view.trip.trip.id, keys);
  if (!log) return NextResponse.json({ error: "Couldn't load the bets. Try again." }, { status: 500, headers: noStore });
  const names = new Map(view.trip.members.flatMap((m) => m.profileId ? [[m.profileId, m.displayName] as const] : []));
  return NextResponse.json({ entries: log.slice(0, 200).map((e) => ({ name: names.get(e.profileId) ?? "Player", key: e.key, outcome: e.outcome, coins: e.coins, at: e.at })) }, { headers: noStore });
}
