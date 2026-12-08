import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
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
  const have = new URL(request.url).searchParams.get("have");
  if (have && (await oddsSnapshotTime(tripId)) === have) return NextResponse.json({ same: true }, { headers });
  const snapshot = await loadOddsSnapshot(tripId);
  return NextResponse.json({ snapshot }, { headers });
}
