import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { countingRounds } from "@/lib/platform/countingScoresServer";

/**
 * GET /api/golf-trips/<trip>/counting-scores (members only; owner 2026-12-08): every Counting Scores round's running team
 * scores, who counts, and the points won once every card is full (lib/platform/countingScoresServer.ts).
 */
type Params = { params: Promise<{ tripId: string }> };
const headers = { "Cache-Control": "private, no-store" };

export async function GET(_request: Request, { params }: Params) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404, headers });
  return NextResponse.json({ rounds: await countingRounds(view.trip) }, { headers });
}
