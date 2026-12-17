import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { oddsUpToDate, refreshPredictOddsAfter } from "@/lib/platform/predictOddsServer";

/**
 * POST /api/golf-trips/<trip>/predict-refresh { asOf, day } (members only; owner 2026-12-07): opening Predict asks the
 * server to bring the trip's odds, charts and Biggest Movers up to date now (lib/platform/predictOddsServer.ts), after the
 * reply. `asOf` = the phone's local midnight and `day` its date: a trip with no history from before today starts from the
 * odds as they stood then. Does nothing when the odds are already up to date (owner 2026-12-16: opening Predict used to
 * work everything out again every time, for every member).
 */
type Params = { params: Promise<{ tripId: string }> };

export async function POST(request: Request, { params }: Params) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404 });
  const body = (await request.json().catch(() => null)) as { asOf?: unknown; day?: unknown } | null;
  const at = typeof body?.asOf === "string" ? Date.parse(body.asOf) : NaN;
  const day = typeof body?.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.day) ? body.day : null;
  const startOfDay = Number.isFinite(at) && at <= Date.now() && Date.now() - at < 36 * 3600_000 && day ? { asOf: new Date(at), day } : null;
  if (await oddsUpToDate(tripId)) return NextResponse.json({ ok: true, upToDate: true }, { headers: { "Cache-Control": "private, no-store" } });
  refreshPredictOddsAfter(tripId, async () => view, false, startOfDay, true);
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
}

/** Room for the refresh after the reply. */
export const maxDuration = 120; // Predict odds wait up to a minute after the reply (owner 2026-12-16); waiting uses no CPU
