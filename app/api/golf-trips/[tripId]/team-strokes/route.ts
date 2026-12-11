import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { teamStrokeRounds } from "@/lib/platform/countingScoresServer";

/**
 * GET /api/golf-trips/<trip>/team-strokes (members only; owner 2026-12-10): when the team competition is won on strokes,
 * each round's counted team scores to par and the totals (lib/platform/countingScoresServer.ts teamStrokeRounds).
 * `{ strokes: null }` when the trip is won on points.
 */
type Params = { params: Promise<{ tripId: string }> };
const headers = { "Cache-Control": "private, no-store" };

export async function GET(_request: Request, { params }: Params) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404, headers });
  return NextResponse.json({ strokes: await teamStrokeRounds(view.trip) }, { headers });
}
