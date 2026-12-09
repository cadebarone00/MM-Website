import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { memberPlaceIds } from "@/lib/platform/predictFromSaved";
import { predictLeaderboard } from "@/lib/platform/predictLeaderboardServer";

/** GET /api/golf-trips/<trip>/predict-leaderboard (members only; owner 2026-12-08): everyone on the trip by Predict PnL. */
type Params = { params: Promise<{ tripId: string }> };
const headers = { "Cache-Control": "private, no-store" };

export async function GET(_request: Request, { params }: Params) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404, headers });
  const places = memberPlaceIds(view.trip.members);
  const members = view.trip.members.filter((m) => m.profileId && places.includes(m.profileId)).map((m) => ({ profileId: m.profileId as string, name: m.displayName }));
  const rows = await predictLeaderboard(tripId, members, view.viewer.profileId, Math.max(2, places.length));
  if (rows === "failed") return NextResponse.json({ error: "Couldn't load the leaderboard. Try again." }, { status: 500, headers });
  return NextResponse.json({ rows }, { headers });
}
