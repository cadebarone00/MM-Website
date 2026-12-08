import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import type { PredictProfiles } from "@/lib/platform/predictProfiles";
import { loadPredictProfiles } from "@/lib/platform/predictProfilesServer";

/**
 * Golf Trip → Predict's real golf (owner 2026-12-02, project_specs.md "Predict uses real handicaps and rounds"), members
 * only: GET → PredictProfiles. Each player's handicap index + scoring profile from every round they've saved (only the
 * numbers, never the rounds), and each trip round's pars, tee rating / slope and every player's own holes so far.
 * `?asOf=<ISO time>` (owner 2026-12-07: "show today's moves"): the same, as it stood then — only rounds played before
 * that day (handicap worked out from those) and only holes entered before that time — so the phone can price the
 * odds from before today's scores.
 */
type Params = { params: Promise<{ tripId: string }> };
const noStore = { "Cache-Control": "private, no-store" };

export async function GET(request: Request, { params }: Params) {
  const asOfText = new URL(request.url).searchParams.get("asOf");
  const asOf = asOfText && Number.isFinite(Date.parse(asOfText)) && Date.parse(asOfText) <= Date.now() ? new Date(Date.parse(asOfText)) : null;
  // `day` = the phone's own date (YYYY-MM-DD) for "rounds played before today"; else the time's UTC date.
  const dayText = new URL(request.url).searchParams.get("day");
  const asOfDay = asOf ? (dayText && /^\d{4}-\d{2}-\d{2}$/.test(dayText) ? dayText : asOfText!.slice(0, 10)) : null;
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404 });
  const trip = view.trip;
  try {
    const profiles = await loadPredictProfiles(trip, tripId, asOf, asOfDay);
    return NextResponse.json(profiles satisfies PredictProfiles, { headers: noStore });
  } catch (error) {
    console.error("predict profiles failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Couldn't load player profiles." }, { status: 500, headers: noStore });
  }
}
