import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { NEW_BETS } from "@/lib/platform/predictBets";
import { loadOddsSnapshot, oddsSnapshotTime } from "@/lib/platform/predictOddsServer";

/**
 * GET /api/golf-trips/<trip>/predict-odds?have=<computedAt> (members only; owner 2026-12-08): the server's odds snapshot,
 * so phones download the odds instead of working them out. `have` = the snapshot this phone already has: unchanged →
 * `{ same: true }` (a tiny reply). No snapshot yet → `{ snapshot: null }` (the phone works them out itself meanwhile).
 */
type Params = { params: Promise<{ tripId: string }> };
const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request, { params }: Params) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404, headers });
  const query = new URL(request.url).searchParams, have = query.get("have");
  if (have && (await oddsSnapshotTime(tripId)) === have) return NextResponse.json({ same: true }, { headers });
  const snapshot = await loadOddsSnapshot(tripId);
  // Installed apps from before these bets crash on them: only an app that asks (`bets=2`) gets them (owner 2026-12-29).
  if (snapshot && query.get("bets") !== "2") snapshot.markets = snapshot.markets.filter((m) => !NEW_BETS.includes(m.bet));
  return NextResponse.json({ snapshot }, { headers });
}
