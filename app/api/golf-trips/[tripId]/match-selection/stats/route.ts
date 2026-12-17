import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { publicHistory } from "@/lib/platform/tripCardOddsServer";
import { roundStats } from "@/lib/profile/roundStats";

/**
 * GET /api/golf-trips/<trip>/match-selection/stats (members only; owner 2026-12-17): each player's profile handicap and
 * 18-hole scoring average for the Selection Room's player list. Loaded once when the room opens (not on every refresh);
 * players' histories are cached for 2 minutes (publicHistory). null = no rounds to work it out from.
 */
type Params = { params: Promise<{ tripId: string }> };
const headers = { "Cache-Control": "private, no-store" };

export async function GET(_request: Request, { params }: Params) {
  const view = await getGolfTrip((await params).tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404, headers });
  const ids = [...new Set(view.trip.members.filter((m) => m.invitationStatus === "accepted" && m.profileId).map((m) => m.profileId!))];
  const rows = await Promise.all(ids.map(async (id) => {
    const history = await publicHistory(id).catch(() => null);
    const average = history?.rounds.length ? roundStats(history.rounds)?.average18 ?? null : null;
    return [id, { handicap: history?.handicapIndex ?? null, average: average === null ? null : Math.round(average * 10) / 10 }] as const;
  }));
  return NextResponse.json({ players: Object.fromEntries(rows) }, { headers });
}
