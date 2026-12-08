import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { pairsStandingsFor } from "@/lib/platform/pairsStandingsServer";

/**
 * GET /api/golf-trips/<trip>/pairs-standings (members only; owner 2026-12-08): a Pairs trip's leaderboard — each pair's
 * points and record (match play) or score (score mode), live from the saved scores. `{ standings: null }` when the trip
 * isn't a Pairs competition or its pairs aren't set.
 */
type Params = { params: Promise<{ tripId: string }> };
const headers = { "Cache-Control": "private, no-store" };

export async function GET(_request: Request, { params }: Params) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404, headers });
  return NextResponse.json({ standings: await pairsStandingsFor(view.trip) }, { headers });
}
