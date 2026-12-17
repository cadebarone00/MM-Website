import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { freshBook, importTo, parseBook, tradeOn, type Book, type Trade, type Wallet, type WalletStore } from "./predictBook";
import { MODEL_KEY, moversFrom, MOVER_WINDOW_MS, sparkSteps, type CandleRow, type Mover } from "./predictMovers";
import { flowFrom, liquidity, marketPrices, poolChances, volumeFrom, type Flow } from "./predictMarket";

/**
 * Predict wallets on the account (supabase/golf_trip_predict_books.sql, project_specs.md "Predict follows the account").
 * One per player per trip. Profile ids always come from the signed-in session, never from the request body.
 * "not_installed" = the SQL file hasn't been run in this database yet.
 */

const table = () => createSupabaseServiceRoleClient().from("golf_trip_predict_books");
const missing = (code?: string) => code === "42P01" || code === "PGRST205" || code === "PGRST204";

function store(tripId: string, profileId: string): WalletStore {
  return {
    async load() {
      const { data, error } = await table().select("balance, positions, version").eq("golf_trip_id", tripId).eq("profile_id", profileId).maybeSingle();
      if (error) { if (missing(error.code)) return "not_installed"; console.error("predict wallet load failed:", error.message); return "failed"; }
      if (!data) return { book: freshBook(), version: 0 };
      return { book: parseBook(data) ?? freshBook(), version: Number(data.version) || 1 };
    },
    async write(version, book) {
      const row = { balance: book.balance, positions: book.positions, version: version + 1, updated_at: new Date().toISOString() };
      const { data, error } = version === 0
        ? await table().insert({ golf_trip_id: tripId, profile_id: profileId, ...row }).select("version")
        : await table().update(row).eq("golf_trip_id", tripId).eq("profile_id", profileId).eq("version", version).select("version");
      if (error) {
        if (error.code === "23505") return "conflict"; // another device saved the first wallet a moment ago
        if (missing(error.code)) return "not_installed";
        console.error("predict wallet save failed:", error.message);
        return "failed";
      }
      return data && data.length ? "ok" : "conflict";
    },
  };
}

export const loadWallet = (tripId: string, profileId: string): ReturnType<WalletStore["load"]> => store(tripId, profileId).load();

async function tripBooks(tripId: string): Promise<Book[] | null> {
  const { data, error } = await table().select("positions").eq("golf_trip_id", tripId);
  if (error) { if (!missing(error.code)) console.error("predict flow load failed:", error.message); return null; }
  return ((data ?? []) as { positions: unknown }[]).map((row) => parseBook({ balance: 0, positions: row.positions }) ?? { balance: 0, positions: [] });
}
/** Everyone's open shares on the trip, per pool and outcome (the house's sold shares). Empty when it can't be read. */
export async function tripFlow(tripId: string): Promise<Flow> {
  return flowFrom((await tripBooks(tripId)) ?? []);
}
/** The trip's market for a reply: everyone's open shares (`flow`) and the coins bet on each outcome (`volume`). */
export async function tripMarket(tripId: string): Promise<{ flow: Flow; volume: Flow }> {
  const books = (await tripBooks(tripId)) ?? [];
  return { flow: flowFrom(books), volume: volumeFrom(books) };
}

// 1-minute candles (owner 2026-12-04: "for the one hour I want the candles to move every 1 minute"); the chart merges
// them into 10-minute and longer candles for the 6H / Trip / All Time views.
const BUCKET_MS = 60_000;
/** The start of the current 1-minute candle. */
export const candleBucket = (at = Date.now()) => new Date(Math.floor(at / BUCKET_MS) * BUCKET_MS).toISOString();

/** Adds prices (and coins traded) to the trip's current candles. Never throws: the chart is a nice-to-have. */
export async function recordCandles(tripId: string, rows: { key: string; outcome: number; price: number; volume?: number }[], at = Date.now()): Promise<string | null> {
  if (!rows.length) return null;
  const { error } = await createSupabaseServiceRoleClient().rpc("record_predict_candles", { p_trip: tripId, p_bucket: candleBucket(at), p_rows: rows });
  if (error && !missing(error.code) && error.code !== "42883" && error.code !== "PGRST202") console.error("predict candles failed:", error.message); // quiet until the SQL is run
  return error ? `${error.code ?? "?"} ${error.message}` : null;
}

/**
 * One buy or sell, priced by the house (owner 2026-12-04): the model's chances the phone sent, moved by everyone's open
 * bets on that pool (`players` sets the liquidity). Afterwards the pool's new prices go on its candle.
 */
export async function tradeWallet(tripId: string, profileId: string, version: number, trade: Trade, players: number) {
  const b = liquidity(players);
  let flow: Flow = {};
  const result = await tradeOn(store(tripId, profileId), version, trade, async (t) => {
    flow = await tripFlow(tripId);
    return { sold: t.kind === "parlay" || t.kind === "settle" ? [] : flow[t.key] ?? [], b, flow };
  });
  if (!result.ok) return { result, flow, liquidity: b };
  const after = await tripFlow(tripId);
  // The pool's new prices on its candle; a buy adds its coins to the volume. (A sell from an older phone that didn't send
  // the pool's chances is skipped: its outcome's price can't be worked out.)
  if (trade.kind === "parlay" || trade.kind === "settle" || (trade.kind === "sell" && trade.legs)) return { result, flow: after, liquidity: b }; // parlays don't move prices: no candle
  const chances = trade.kind === "buy" ? poolChances(trade.chance, trade.outcome, trade.chances) : trade.chances;
  if (chances) {
    // The price just before the bet first (no coins), then after it: the candle shows the bet's jump (Biggest Movers reads it).
    await recordCandles(tripId, marketPrices(chances, flow[trade.key] ?? [], b).map((price, i) => ({ key: trade.key, outcome: i, price, volume: 0 })));
    const prices = marketPrices(chances, after[trade.key] ?? [], b);
    await recordCandles(tripId, prices.map((price, i) => ({ key: trade.key, outcome: i, price, volume: trade.kind === "buy" && i === trade.outcome ? trade.spend : 0 })));
  }
  return { result, flow: after, liquidity: b };
}
export const importWallet = (tripId: string, profileId: string, book: Book) => importTo(store(tripId, profileId), book);
export type { Wallet };

export interface Candle { outcome: number; t: string; o: number; h: number; l: number; c: number; v: number }
/** One pool's candles (every outcome), oldest first. Empty when the table isn't there yet. */
export async function loadCandles(tripId: string, key: string): Promise<Candle[]> {
  // The newest candles first, a page at a time (the database hands back 1,000 rows a call: oldest-first left new ones off
  // the chart, owner 2026-12-07), then put back in order.
  const data = (await allRows<{ outcome: number; bucket: string; open: number; high: number; low: number; close: number; volume: number }>((from, to) => createSupabaseServiceRoleClient().from("golf_trip_predict_candles")
    .select("outcome, bucket, open, high, low, close, volume").eq("golf_trip_id", tripId).eq("bet_key", key).order("bucket", { ascending: false }).range(from, to), 10)).reverse();
  return (data as { outcome: number; bucket: string; open: number; high: number; low: number; close: number; volume: number }[])
    .map((r) => ({ outcome: r.outcome, t: r.bucket, o: r.open, h: r.high, l: r.low, c: r.close, v: r.volume }));
}

/**
 * Biggest Movers (owner 2026-12-07: "Biggest Movers after each new round is added"): for every bet outcome that had a real
 * change in the last 12 hours — a bet (coins traded) or a score / round (the server's own odds, `refreshPredictOdds`, or a
 * phone's marked report) — its price now against its price just before the first of those changes. Biggest move first.
 * Prices that only drifted (phones on different app versions, a bet's push fading) don't count.
 */
/**
 * Every row of a query, a page at a time (owner 2026-12-07: the database hands back at most 1,000 rows a call, so a trip's
 * 1,689 prices were being read as 1,000). Stops after `pages` pages or on an error (logged).
 */
async function allRows<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { code?: string; message: string } | null }>, pages: number): Promise<T[]> {
  const out: T[] = [];
  for (let p = 0; p < pages; p++) {
    const { data, error } = await page(p * 1000, p * 1000 + 999);
    if (error) { if (!missing(error.code)) console.error("predict candles read failed:", error.message); break; }
    const list = (data ?? []) as T[];
    out.push(...list);
    if (list.length < 1000) break;
  }
  return out;
}

/**
 * Whether the server saved its own odds for the trip at or before `at` (none = no odds history from before then). Only
 * the server's odds rows count (their tiny volume), not bets (owner 2026-12-07: old bets were skipping the midnight odds).
 */
export async function hasRealPriceBefore(tripId: string, at: Date): Promise<boolean> {
  const { data, error } = await createSupabaseServiceRoleClient().from("golf_trip_predict_candles")
    .select("bet_key").eq("golf_trip_id", tripId).gt("volume", 0).lt("volume", 0.001).lte("bucket", at.toISOString()).limit(1);
  return !!error || (data ?? []).length > 0; // can't tell: act as if there is (never re-saves the morning)
}

/** The odds model version last saved for the trip (its marker row), or null. */
export async function savedModelVersion(tripId: string): Promise<number | null> {
  const { data } = await createSupabaseServiceRoleClient().from("golf_trip_predict_candles")
    .select("close").eq("golf_trip_id", tripId).eq("bet_key", MODEL_KEY).order("bucket", { ascending: false }).limit(1);
  const row = (data ?? [])[0] as { close: number } | undefined;
  return row ? Math.round(row.close * 100) : null;
}

/** The last real price saved for each bet outcome on the trip (the server's own odds or a bet), newest first. */
export async function lastRealPrices(tripId: string): Promise<Map<string, number>> {
  const last = new Map<string, number>();
  const rows = await allRows<{ bet_key: string; outcome: number; close: number }>((from, to) => createSupabaseServiceRoleClient().from("golf_trip_predict_candles")
    .select("bet_key, outcome, close").eq("golf_trip_id", tripId).gt("volume", 0).order("bucket", { ascending: false }).range(from, to), 20);
  for (const r of rows) { const id = `${r.bet_key}#${r.outcome}`; if (!last.has(id)) last.set(id, r.close); }
  return last;
}

export async function loadMovers(tripId: string, limit = 400): Promise<Mover[]> { // every tab's movers (the phone shows its tab's top 5)
  const since = new Date(Date.now() - MOVER_WINDOW_MS - 60 * 60_000).toISOString(); // an hour more, for the price just before
  const rows = await allRows<CandleRow>((from, to) => createSupabaseServiceRoleClient().from("golf_trip_predict_candles")
    .select("bet_key, outcome, bucket, open, close, volume").eq("golf_trip_id", tripId).gt("volume", 0).gte("bucket", since).order("bucket", { ascending: true }).range(from, to), 50);
  const marker = rows.filter((r) => r.bet_key === MODEL_KEY).pop();
  const movers = moversFrom(rows, Date.now(), marker ? Date.parse(marker.bucket) : 0).slice(0, limit);
  // The ticker's charts (the top 20) drawn like the bet page's line: every saved price, at even steps over the window.
  const top = movers.slice(0, 20), now = Date.now(), from = now - MOVER_WINDOW_MS;
  if (top.length) {
    const all = await allRows<{ bet_key: string; outcome: number; bucket: string; close: number }>((a, b) => createSupabaseServiceRoleClient().from("golf_trip_predict_candles")
      .select("bet_key, outcome, bucket, close").eq("golf_trip_id", tripId).in("bet_key", [...new Set(top.map((m) => m.key))]).gte("bucket", new Date(from - 6 * 3600_000).toISOString()).order("bucket", { ascending: true }).range(a, b), 20).catch(() => []);
    for (const m of top) m.spark = sparkSteps(all.filter((r) => r.bet_key === m.key && r.outcome === m.outcome), from, now, m.from);
  }
  return movers;
}

export { REAL_MOVE, type Mover } from "./predictMovers";


/** Every wallet on the trip with its owner (the Predict leaderboard). Null when it can't be read. */
export async function tripWallets(tripId: string): Promise<{ profileId: string; book: Book }[] | null> {
  const { data, error } = await table().select("profile_id, balance, positions").eq("golf_trip_id", tripId);
  if (error) { if (!missing(error.code)) console.error("predict wallets load failed:", error.message); return missing(error.code) ? [] : null; }
  return ((data ?? []) as { profile_id: string; balance: unknown; positions: unknown }[]).map((r) => ({ profileId: r.profile_id, book: parseBook({ balance: r.balance, positions: r.positions }) ?? freshBook() }));
}

/** One bet as the bet log shows it (owner 2026-12-17): who, how many coins, when, and which side. */
export type BetLogEntry = { profileId: string; key: string; outcome: number; coins: number; at: number };
/**
 * Every bet placed on these pools across the trip, newest first (single bets only; parlays aren't tied to one pool).
 * null when the bets can't be read.
 */
export async function tripBetLog(tripId: string, keys: string[]): Promise<BetLogEntry[] | null> {
  const wanted = new Set(keys);
  const { data, error } = await table().select("profile_id, positions").eq("golf_trip_id", tripId);
  if (error) { if (!missing(error.code)) console.error("predict bet log failed:", error.message); return null; }
  return ((data ?? []) as { profile_id: string; positions: unknown }[]).flatMap((row) => {
    const book = parseBook({ balance: 0, positions: row.positions });
    return (book?.positions ?? []).filter((p) => wanted.has(p.key) && !p.legs && typeof p.at === "number")
      .map((p) => ({ profileId: row.profile_id, key: p.key, outcome: p.outcome, coins: Math.round(p.paid), at: p.at! }));
  }).sort((a, b) => b.at - a.at);
}
