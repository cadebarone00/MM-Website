import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { loadCandles, loadMovers, recordCandles } from "@/lib/platform/predictBookServer";

/**
 * Golf Trip → Predict price history (owner 2026-12-04, project_specs.md "Predict: a Kalshi-style market"), members only:
 *   GET  ?key=<pool key>             → { candles: [{ outcome, t, o, h, l, c, v }] }  (1-minute candles, oldest first)
 *   GET  ?movers=1                   → { movers: [{ key, outcome, from, to }] }  Biggest Movers: most moved in the last hour
 *   POST { ticks: [{ key, outcome, price, real? }] }  the prices this phone is showing, added to the current candles;
 *        `real` = moved by a score / round change the phone just saw (counts for Biggest Movers; see loadMovers)
 */
type Params = { params: Promise<{ tripId: string }> };
const noStore = { "Cache-Control": "private, no-store" };
/** A score-moved tick is saved with a tiny volume (no coins: it rounds to 0 on the chart) so Biggest Movers can tell it from drift. */
const REAL_MARK = 1e-6;
const MAX_TICKS = 400;

async function member(params: Params["params"]) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  return view.status === "ok" ? { tripId } : { error: NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404 }) };
}

export async function GET(request: Request, { params }: Params) {
  const who = await member(params);
  if ("error" in who) return who.error;
  const query = new URL(request.url).searchParams;
  if (query.get("movers")) return NextResponse.json({ movers: await loadMovers(who.tripId) }, { headers: noStore });
  const key = query.get("key") ?? "";
  if (!key || key.length > 200) return NextResponse.json({ error: "Missing bet." }, { status: 400 });
  return NextResponse.json({ candles: await loadCandles(who.tripId, key) }, { headers: noStore });
}

export async function POST(request: Request, { params }: Params) {
  const who = await member(params);
  if ("error" in who) return who.error;
  const body = (await request.json().catch(() => null)) as { ticks?: unknown } | null;
  const ticks = Array.isArray(body?.ticks) ? body!.ticks.slice(0, MAX_TICKS).flatMap((t) => {
    const { key, outcome, price, real } = (t ?? {}) as { key?: unknown; outcome?: unknown; price?: unknown; real?: unknown };
    return typeof key === "string" && key && key.length <= 200 && Number.isInteger(outcome) && (outcome as number) >= 0 && (outcome as number) <= 50
      && typeof price === "number" && Number.isFinite(price) && price >= 0 && price <= 1 ? [{ key, outcome: outcome as number, price, volume: real === true ? REAL_MARK : 0 }] : [];
  }) : [];
  await recordCandles(who.tripId, ticks);
  return NextResponse.json({ ok: true, saved: ticks.length }, { headers: noStore });
}
