import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { memberPlaceIds } from "@/lib/platform/predictFromSaved";
import { memberSlips, predictLeaderboard } from "@/lib/platform/predictLeaderboardServer";
import { dueBonusRounds } from "@/lib/platform/predictBookServer";

/** GET /api/golf-trips/<trip>/predict-leaderboard (members only; owner 2026-12-08): everyone on the trip by Predict PnL. */
type Params = { params: Promise<{ tripId: string }> };
const headers = { "Cache-Control": "private, no-store" };

/** `?member=<profile id>`: that member's bets (open and closed), for their slips (owner 2026-12-08: tap a name). */
export async function GET(request: Request, { params }: Params) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404, headers });
  const places = memberPlaceIds(view.trip.members);
  const members = view.trip.members.filter((m) => m.profileId && places.includes(m.profileId)).map((m) => ({ profileId: m.profileId as string, name: m.displayName }));
  const member = new URL(request.url).searchParams.get("member");
  if (member) {
    if (!members.some((m) => m.profileId === member)) return NextResponse.json({ error: "Not on this trip." }, { status: 404, headers });
    const positions = await memberSlips(tripId, member);
    return positions ? NextResponse.json({ positions }, { headers }) : NextResponse.json({ error: "Couldn't load their slips." }, { status: 500, headers });
  }
  const rows = await predictLeaderboard(tripId, members, view.viewer.profileId, Math.max(2, places.length), await dueBonusRounds(tripId, view.trip.rounds));
  if (rows === "failed") return NextResponse.json({ error: "Couldn't load the leaderboard. Try again." }, { status: 500, headers });
  // Photos for the podium (owner 2026-12-17).
  const photos = new Map(view.trip.members.flatMap((m) => (m.profileId && m.avatarUrl ? [[m.profileId, m.avatarUrl] as const] : [])));
  return NextResponse.json({ rows: rows.map((r) => ({ ...r, photoUrl: r.id ? photos.get(r.id) ?? null : null })) }, { headers });
}
