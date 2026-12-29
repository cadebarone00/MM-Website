import { NextResponse } from "next/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { freshBook, parseBook, parseTrade, type Book, type SaveResult } from "@/lib/platform/predictBook";
import { dueBonusRounds, importWallet, loadServerOdds, loadWallet, touchesHoles, tradeWallet, tripMarket, withLiveLocks } from "@/lib/platform/predictBookServer";
import { pushPredictBet, selfBetRefused } from "@/lib/notifications/predictPushes";
import { OLD_APP_MARKET } from "@/lib/platform/predictMarket";
import { oldAppBook } from "@/lib/platform/predictPicks";
import { trustedTrade, type ServerOdds } from "@/lib/platform/predictTrust";
import { notifyPredictChanged } from "@/lib/platform/tripLiveSignal";

/**
 * My Predict wallet for one trip (play-only Maroon Coins), members only, website or app login:
 *   GET /api/golf-trips/<trip>/predict-book  → { book, version, granted } (version 0 = fresh 1,000-coin wallet;
 *                                            granted = start + 500 per round started, owner 2026-12-17)
 *   PUT /api/golf-trips/<trip>/predict-book  { version, trade }            one buy or sell
 *                                            { version: 0, import: book }  one-time move of this device's wallet
 * 409 { book, version } = changed on another device (show this wallet and try again); 503 = not switched on yet.
 * Trades fill at the server's own odds, and the server pays decided bets itself: a price or result from the phone is
 * never used (owner 2026-12-29, predictTrust.ts). `?picks=1` = an app that knows Head To Head keys with their round
 * ("round2"); others get today's ones as "today", as they always did.
 * Trades fill at the model's price (owner 2026-12-29, predictMarket.ts). Every reply also carries `volume` = coins bet on
 * each outcome (open bets), for the cards' Volume, and `flow` / `liquidity` for older app builds (OLD_APP_MARKET).
 */
type Params = { params: Promise<{ tripId: string }> };
const noStore = { "Cache-Control": "private, no-store" };
async function member(params: Params["params"]) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  return view.status === "ok" ? { tripId, profileId: view.viewer.profileId, trip: view.trip,
    due: await dueBonusRounds(tripId, view.trip.rounds),
    name: view.trip.members.find((m) => m.profileId === view.viewer.profileId)?.displayName ?? null }
    : { error: NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404 }) };
}
const offline = () => NextResponse.json({ error: "Predict on the account isn't switched on yet." }, { status: 503, headers: noStore });

/** The wallet as this app build can read it. */
async function readable<W extends { book: Book }>(request: Request, tripId: string, wallet: W, odds?: ServerOdds | null): Promise<W> {
  if (new URL(request.url).searchParams.get("picks") === "1" || !wallet.book.positions.some((p) => p.key.startsWith("headToHead") || p.legs?.some((l) => l.key.startsWith("headToHead")))) return wallet;
  const now = (odds ?? await loadServerOdds(tripId))?.h2h ?? null;
  return { ...wallet, book: oldAppBook(wallet.book, now) };
}

export async function GET(request: Request, { params }: Params) {
  const who = await member(params);
  if ("error" in who) return who.error;
  const wallet = await loadWallet(who.tripId, who.profileId, who.due);
  if (wallet === "not_installed") return offline();
  if (wallet === "failed") return NextResponse.json({ error: "Couldn't load your coins. Try again." }, { status: 500, headers: noStore });
  return NextResponse.json({ ...await readable(request, who.tripId, wallet), ...(await tripMarket(who.tripId)) }, { headers: noStore });
}

export async function PUT(request: Request, { params }: Params) {
  const who = await member(params);
  if ("error" in who) return who.error;
  const body = (await request.json().catch(() => null)) as { version?: unknown; trade?: unknown; import?: unknown } | null;
  const version = body?.version;
  if (!Number.isInteger(version) || (version as number) < 0) return NextResponse.json({ error: "Missing wallet version." }, { status: 400 });
  let result: SaveResult, odds: ServerOdds | null = null;
  let market: typeof OLD_APP_MARKET & { volume?: Record<string, number[]> } = OLD_APP_MARKET;
  if (body?.import !== undefined) {
    const book = parseBook(body.import);
    if (!book || version !== 0) return NextResponse.json({ error: "That wallet can't be moved over." }, { status: 400 });
    result = await importWallet(who.tripId, who.profileId, book, who.due);
    // The moved wallet's coins with its round bonuses, as saved.
    if (result.ok) { const saved = await loadWallet(who.tripId, who.profileId, who.due); if (typeof saved !== "string") result = { ok: true, wallet: saved }; }
  } else {
    const asked = parseTrade(body?.trade);
    if (!asked) return NextResponse.json({ error: "That pick isn't valid." }, { status: 400 });
    odds = await loadServerOdds(who.tripId);
    // Hole Bets lock by the scorecards as they are right now, not the last saved odds (owner 2026-12-29).
    if (odds && touchesHoles(asked)) {
      odds = await withLiveLocks(who.trip, odds);
      if (!odds) return NextResponse.json({ error: "Couldn't check the scores. Try again in a moment." }, { status: 400, headers: noStore });
    }
    // A new bet is turned into the server's own pick and odds first, so the checks below are about what's really bought.
    let trade = asked;
    if (odds && (asked.kind === "buy" || asked.kind === "parlay")) {
      const checked = trustedTrade(asked, freshBook(), odds);
      if (!checked.ok) return NextResponse.json({ error: checked.error }, { status: 400, headers: noStore });
      trade = checked.trade;
    }
    // No betting on yourself to do worse (owner 2026-12-08), single bets and parlay legs alike.
    const picks = trade.kind === "buy" ? [{ key: trade.key, outcome: trade.outcome }] : trade.kind === "parlay" ? trade.legs.map((l) => ({ key: l.key, outcome: l.outcome })) : [];
    if (await selfBetRefused(who.tripId, who.name, picks)) return NextResponse.json({ error: "Can't bet against yourself." }, { status: 400, headers: noStore });
    result = await tradeWallet(who.tripId, who.profileId, version as number, trade, who.due, odds);
    // Its notifications (predictPushes.ts), after the reply; parlays send none. The new pick is the last position: its
    // price (paid / shares), what it would pay (shares) and the coins right before it.
    if (result.ok && trade.kind === "buy") {
      const { book } = result.wallet, bought = book.positions[book.positions.length - 1];
      if (bought && bought.key === trade.key && bought.shares > 0) {
        pushPredictBet({ trip: who.trip, bettorId: who.profileId, key: trade.key, outcome: trade.outcome, spend: bought.paid,
          price: bought.paid / bought.shares, payout: bought.shares, coinsBefore: book.balance + bought.paid,
          // Cash Out prices everyone else's bets on the pool. Only with the whole pool's chances from the phone: an older
          // phone's one chance can't price the other outcomes.
          chances: trade.chances && trade.chances.length > trade.outcome ? trade.chances : null });
      }
    }
    market = await tripMarket(who.tripId);
  }
  if (result.ok) {
    // Everyone's open Predict reloads the market now (owner 2026-12-16: told, not asking every minute). Not for a wallet move.
    if (body?.import === undefined) notifyPredictChanged(who.tripId, "market");
    return NextResponse.json({ ...await readable(request, who.tripId, result.wallet, odds), ...market }, { headers: noStore });
  }
  if (result.code === "conflict") return NextResponse.json({ error: "Your coins changed on another device.", ...await readable(request, who.tripId, result.wallet, odds) }, { status: 409, headers: noStore });
  if (result.code === "refused") return NextResponse.json({ error: result.message }, { status: 400, headers: noStore });
  if (result.code === "not_installed") return offline();
  return NextResponse.json({ error: "Couldn't save your pick. Try again." }, { status: 500, headers: noStore });
}

/** Room for the notifications sent after the reply (owner 2026-12-08). */
export const maxDuration = 60;
