import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { applyTrade, freshBook, grantedCoins, importTo, parseBook, ROUND_BONUS, roundsStarted, tradeOn, type Book, type Trade, type Wallet, type WalletStore } from "./predictBook";
import type { SavedGolfTrip } from "./golfTripCreate";
import { holeKeyParts, withLocks } from "./predictHoles";
import { isParlayKey } from "./predictParlay";
import { MODEL_KEY, moversFrom, MOVER_WINDOW_MS, newestPrices, sparkSteps, type CandleRow, type Mover } from "./predictMovers";
import { modelPrice, OLD_APP_MARKET, poolChances, volumeFrom } from "./predictMarket";
import type { Market } from "./predictBets";
import { alignBook, dueItems, headToHeadNow } from "./predictPicks";
import { poolsFor } from "./predictPools";
import { trustedTrade, type ServerOdds } from "./predictTrust";

/**
 * Predict wallets on the account (supabase/golf_trip_predict_books.sql, project_specs.md "Predict follows the account").
 * One per player per trip. Profile ids always come from the signed-in session, never from the request body.
 * "not_installed" = the SQL file hasn't been run in this database yet.
 */

const table = () => createSupabaseServiceRoleClient().from("golf_trip_predict_books");
const missing = (code?: string) => code === "42P01" || code === "PGRST205" || code === "PGRST204";

const MAX_COINS = 1_000_000;
/** The bonus_rounds column (supabase/golf_trip_predict_round_bonus.sql) isn't there yet: no round bonus. */
const noColumn = (code?: string) => code === "42703" || code === "PGRST204";

/**
 * `due` = how many of the trip's rounds have started (owner 2026-12-17, round bonus): a wallet that has been given fewer
 * gets ROUND_BONUS coins per missing round when it's read, and the count is saved with its next save.
 */
function store(tripId: string, profileId: string, due = 0): WalletStore & { granted(): number } {
  let bonusColumn = true, credited: number | null = null; // credited = bonus rounds in the coins as loaded
  const read = async () => {
    const q = (cols: string) => table().select(cols).eq("golf_trip_id", tripId).eq("profile_id", profileId).maybeSingle();
    let { data, error } = await q("balance, positions, version, bonus_rounds");
    if (error && noColumn(error.code)) { bonusColumn = false; ({ data, error } = await q("balance, positions, version")); }
    return { data: data as { balance: unknown; positions: unknown; version: unknown; bonus_rounds?: unknown } | null, error };
  };
  return {
    granted: () => grantedCoins(bonusColumn ? credited ?? due : 0),
    async load() {
      const { data, error } = await read();
      if (error) { if (missing(error.code)) return "not_installed"; console.error("predict wallet load failed:", error.message); return "failed"; }
      const had = bonusColumn ? (data ? Math.max(0, Number(data.bonus_rounds) || 0) : 0) : 0;
      credited = bonusColumn ? Math.max(had, due) : 0;
      const base = data ? parseBook(data) ?? freshBook() : freshBook();
      const book = { ...base, balance: Math.min(MAX_COINS, base.balance + ROUND_BONUS * (credited - had)) };
      return { book, version: data ? Number(data.version) || 1 : 0, granted: grantedCoins(credited) };
    },
    async write(version, book) {
      // A wallet moved over from a device (never loaded here) gets the bonuses on top.
      let balance = book.balance;
      if (credited === null) { credited = due; balance = Math.min(MAX_COINS, balance + ROUND_BONUS * due); }
      const row = { balance, positions: book.positions, version: version + 1, updated_at: new Date().toISOString(),
        ...(bonusColumn ? { bonus_rounds: credited } : {}) };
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

/**
 * Rounds whose bonus is due for this trip (owner 2026-12-17): see roundsStarted. A later round on a day counts once its
 * scoring groups exist (someone tapped Start round). Only looked up when a day has a second round that's due.
 */
export async function dueBonusRounds(tripId: string, rounds: { roundNumber: number; playDate: string | null }[], now = Date.now()): Promise<number> {
  const byDate = roundsStarted(rounds, new Set(), now);
  const all = new Set(rounds.map((r) => r.roundNumber));
  if (roundsStarted(rounds, all, now) === byDate) return byDate; // no later round on a day that's here: nothing to look up
  const db = createSupabaseServiceRoleClient();
  const [{ data: ids }, { data: groups }] = await Promise.all([
    db.from("golf_trip_rounds").select("id, round_number").eq("golf_trip_id", tripId),
    db.from("scoring_groups").select("golf_trip_round_id").eq("golf_trip_id", tripId),
  ]);
  const numberOf = new Map(((ids ?? []) as { id: string; round_number: number }[]).map((r) => [r.id, r.round_number]));
  const started = new Set(((groups ?? []) as { golf_trip_round_id: string | null }[]).flatMap((g) => {
    const n = g.golf_trip_round_id ? numberOf.get(g.golf_trip_round_id) : undefined;
    return n === undefined ? [] : [n];
  }));
  return roundsStarted(rounds, started, now);
}

export const loadWallet = (tripId: string, profileId: string, due = 0): ReturnType<WalletStore["load"]> => store(tripId, profileId, due).load();

async function tripBooks(tripId: string): Promise<Book[] | null> {
  const { data, error } = await table().select("positions").eq("golf_trip_id", tripId);
  if (error) { if (!missing(error.code)) console.error("predict bets load failed:", error.message); return null; }
  return ((data ?? []) as { positions: unknown }[]).map((row) => parseBook({ balance: 0, positions: row.positions }) ?? { balance: 0, positions: [] });
}
/** The trip's market for a reply: the coins bet on each outcome (`volume`), plus what older app builds need. */
export async function tripMarket(tripId: string) {
  return { ...OLD_APP_MARKET, volume: volumeFrom((await tripBooks(tripId)) ?? []) };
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

/** The odds as the server's rules need them. */
export const serverOdds = (markets: Market[]): ServerOdds => ({ pools: new Map(markets.flatMap(poolsFor).map((p) => [p.key, p])), h2h: headToHeadNow(markets) });
/** The last odds read for a few trips, so a burst of bets doesn't download them again each time. */
const oddsKept = new Map<string, { at: string; odds: ServerOdds }>();
/** The trip's saved odds for pricing bets (null = none yet, or they can't be read). */
export async function loadServerOdds(tripId: string): Promise<ServerOdds | null> {
  const row = () => createSupabaseServiceRoleClient().from("golf_trip_predict_odds");
  const { data: time } = await row().select("computed_at").eq("golf_trip_id", tripId).maybeSingle();
  const at = (time as { computed_at?: string } | null)?.computed_at;
  if (!at) return null;
  const kept = oddsKept.get(tripId);
  if (kept?.at === at) return kept.odds;
  const { data } = await row().select("markets, computed_at").eq("golf_trip_id", tripId).maybeSingle();
  const saved = data as { markets?: unknown; computed_at?: string } | null;
  if (!saved || !Array.isArray(saved.markets)) return null;
  const odds = serverOdds(saved.markets as Market[]);
  if (oddsKept.size >= 5) oddsKept.delete(oddsKept.keys().next().value!);
  oddsKept.set(tripId, { at: saved.computed_at ?? at, odds });
  return odds;
}

/** Does this trade touch a hole's bet? (A parlay being sold: its legs are on the wallet, so it's taken as yes.) */
export const touchesHoles = (trade: Trade): boolean => trade.kind === "parlay" ? trade.legs.some((l) => l.key.startsWith("holeBets:")) : trade.kind !== "settle" && (trade.key.startsWith("holeBets:") || isParlayKey(trade.key));
/**
 * The odds with Hole Bets locked by the scorecards as they are this moment (owner 2026-12-29): the saved odds can be a minute
 * behind, and nobody may bet on a hole a player is about to play. Null = the scores couldn't be read (the bet waits).
 */
export async function withLiveLocks(trip: SavedGolfTrip, odds: ServerOdds): Promise<ServerOdds | null> {
  const wanted = new Set([...odds.pools.keys()].flatMap((k) => holeKeyParts(k)?.round ?? []));
  if (!wanted.size) return odds;
  const db = createSupabaseServiceRoleClient();
  const { data: rounds, error } = await db.from("golf_trip_rounds").select("id, round_number").eq("golf_trip_id", trip.trip.id).order("round_number");
  if (error || !rounds) return null;
  // A round's place in the odds is its place in the trip's rounds, in order.
  const place = new Map((rounds as { id: string }[]).flatMap((r, i) => (wanted.has(i) ? [[r.id, i] as const] : [])));
  const groups = await db.from("scoring_groups").select("*").eq("source", "trip").in("golf_trip_round_id", [...place.keys()]);
  if (groups.error) return null;
  const list = (groups.data ?? []) as { id: string; golf_trip_round_id: string; start_hole?: number; started_at?: string | null }[];
  if (!list.length) return odds;
  const ids = list.map((g) => g.id);
  const [players, entries] = await Promise.all([
    db.from("scoring_group_players").select("*").in("group_id", ids),
    // One read a group: a reply holds 1,000 rows at most.
    Promise.all(ids.map((id) => db.from("hole_score_entries").select("group_id, scored_profile_id, hole, strokes").eq("group_id", id).not("strokes", "is", null))),
  ]);
  if (players.error || entries.some((e) => e.error)) return null;
  const scores = entries.flatMap((e) => (e.data ?? []) as { group_id: string; scored_profile_id: string; hole: number; strokes: number }[]);
  const nameOf = new Map(trip.members.flatMap((m) => (m.profileId ? [[m.profileId, m.displayName] as const] : [])));
  const cards = new Map<string, { strokes: (number | null)[]; start: number; started: boolean; closed: boolean }>();
  for (const p of (players.data ?? []) as { group_id: string; profile_id: string; submitted_at?: string | null; started_at?: string | null }[]) {
    const group = list.find((g) => g.id === p.group_id)!, strokes: (number | null)[] = Array(18).fill(null);
    // Anyone's entry for the player counts here: a score seen by the group is a score.
    for (const e of scores) if (e.group_id === p.group_id && e.scored_profile_id === p.profile_id) strokes[e.hole - 1] = e.strokes;
    cards.set(`${place.get(group.golf_trip_round_id)}:${nameOf.get(p.profile_id) ?? ""}`, { strokes, start: group.start_hole ?? 1, started: !!group.started_at || !!p.started_at, closed: !!p.submitted_at });
  }
  return { ...odds, pools: withLocks(odds.pools, (round, player) => cards.get(`${round}:${player}`) ?? null) };
}

type StatRounds = Parameters<typeof dueItems>[2];
/** A wallet brought up to date: every bet tied to its pick, decided bets paid. The same book back when nothing changed. */
export function upToDate(book: Book, odds: ServerOdds, rounds: StatRounds = [], now = Date.now()): Book {
  const aligned = alignBook(book, odds.pools, odds.h2h), items = dueItems(aligned, odds.pools, rounds);
  if (!items.length) return aligned;
  const paid = applyTrade(aligned, { kind: "settle", items }, now);
  return paid.ok ? paid.book : aligned;
}

export type TripWallet = { profileId: string; book: Book; granted: number };
/**
 * Runs `change` over every wallet on the trip and saves the ones it changed (owner 2026-12-29: the server pays decided
 * bets, nobody has to open the app). A wallet saved by its owner in the meantime is read again and redone. `ok` false =
 * something couldn't be read or saved. `changed` = how many were saved.
 */
export async function changeWallets(tripId: string, change: (book: Book) => Book): Promise<{ ok: boolean; changed: number }> {
  const { data, error } = await table().select("profile_id, balance, positions, version").eq("golf_trip_id", tripId);
  if (error) { if (missing(error.code)) return { ok: true, changed: 0 }; console.error("predict wallets read failed:", error.message); return { ok: false, changed: 0 }; }
  type Row = { profile_id: string; balance: unknown; positions: unknown; version: number };
  let changed = 0, ok = true;
  for (let row of (data ?? []) as Row[]) for (let attempt = 0; ; attempt++) {
    const book = parseBook(row);
    if (!book) { console.error("predict wallet not readable, left as it is:", row.profile_id); break; }
    const next = change(book);
    if (next === book) break;
    const saved = await table().update({ balance: next.balance, positions: next.positions, version: row.version + 1, updated_at: new Date().toISOString() })
      .eq("golf_trip_id", tripId).eq("profile_id", row.profile_id).eq("version", row.version).select("version");
    if (saved.error) { console.error("predict wallet update failed:", saved.error.message); ok = false; break; }
    if (saved.data?.length) { changed++; break; }
    const again = attempt < 4 ? await table().select("profile_id, balance, positions, version").eq("golf_trip_id", tripId).eq("profile_id", row.profile_id).maybeSingle() : null;
    if (!again?.data) { ok = false; break; }
    row = again.data as Row;
  }
  return { ok, changed };
}

/**
 * One buy or sell at the server's own odds (owner 2026-12-29): the phone's odds and results are never used
 * (predictTrust.ts). A buy puts its coins on the pool's candle as volume.
 */
/** `due`: rounds started (owner 2026-12-17, round bonus); 0 never takes a bonus away. */
export async function tradeWallet(tripId: string, profileId: string, version: number, trade: Trade, due = 0, odds: ServerOdds | null = null) {
  const wallet = store(tripId, profileId, due);
  let filled = trade;
  const result = await tradeOn(wallet, version, trade, (current, asked) => {
    if (!odds) return { book: current, error: "The odds are being worked out. Try again in a moment." };
    const book = upToDate(current, odds), checked = trustedTrade(asked, book, odds);
    if (!checked.ok) return { book, error: checked.error };
    filled = checked.trade;
    return { book, trade: checked.trade };
  });
  if (!result.ok) return result;
  result.wallet.granted = wallet.granted();
  if (filled.kind === "buy") {
    const { key, outcome, chance: own, chances, spend } = filled;
    await recordCandles(tripId, poolChances(own, outcome, chances).map((chance, i) => ({ key, outcome: i, price: modelPrice(chance), volume: i === outcome ? spend : 0 })));
  }
  return result;
}
export const importWallet = (tripId: string, profileId: string, book: Book, due = 0) => importTo(store(tripId, profileId, due), book);
export type { Wallet };

export interface Candle { outcome: number; t: string; o: number; h: number; l: number; c: number; v: number }
/**
 * List bets' charts start at the first odds with a fixed list order (model version 10, owner 2026-12-29): before that a
 * chart's line was a place in a list sorted by odds, so it mixed players. Null = no such odds yet.
 */
const LIST_BETS = new Set(["individualWinner", "topPointEarner", "bottomPointEarner", "lowTotal", "highTotalPlayer", "lowRoundToday", "highRoundToday", "lastPlace", "birdies", "doubles",
  "greensLeader", "fairwaysLeader", "puttsLeader", "matchMargin"]);
async function fixedOrderSince(tripId: string): Promise<string | null> {
  const { data } = await createSupabaseServiceRoleClient().from("golf_trip_predict_candles").select("bucket")
    .eq("golf_trip_id", tripId).eq("bet_key", MODEL_KEY).gte("close", 0.095).order("bucket", { ascending: true }).limit(1);
  return ((data ?? [])[0] as { bucket: string } | undefined)?.bucket ?? null;
}
/** One pool's candles (every outcome), oldest first. Empty when the table isn't there yet. */
export async function loadCandles(tripId: string, key: string): Promise<Candle[]> {
  // The newest candles first, a page at a time (the database hands back 1,000 rows a call: oldest-first left new ones off
  // the chart, owner 2026-12-07), then put back in order.
  const since = LIST_BETS.has(key.split(":")[0].split("@")[0]) ? await fixedOrderSince(tripId) : null;
  const data = (await allRows<{ outcome: number; bucket: string; open: number; high: number; low: number; close: number; volume: number }>((from, to) => createSupabaseServiceRoleClient().from("golf_trip_predict_candles")
    .select("outcome, bucket, open, high, low, close, volume").eq("golf_trip_id", tripId).eq("bet_key", key).gte("bucket", since ?? "1970-01-01T00:00:00Z").order("bucket", { ascending: false }).range(from, to), 10)).reverse();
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
  // Supabase clean-up 2026-12-24: the database picks the newest real price of each outcome (one row per outcome,
  // supabase/predict_latest_real_prices.sql) instead of Vercel downloading up to 20,000 candles to pick them itself.
  type Row = { bet_key: string; outcome: number; close: number };
  const viaFunction = (from: number, to: number) => createSupabaseServiceRoleClient().rpc("predict_last_real_prices", { p_trip: tripId })
    .order("bet_key").order("outcome").range(from, to);
  const first = await viaFunction(0, 999);
  if (!first.error) {
    const rows = (first.data ?? []) as Row[];
    if (rows.length === 1000) rows.push(...await allRows<Row>((from, to) => viaFunction(from + 1000, to + 1000), 19));
    return newestPrices(rows);
  }
  // The SQL file hasn't been run yet (the function isn't there): the old way, newest candles first.
  if (!noFunction(first.error.code)) console.error("predict last prices read failed:", first.error.message);
  const rows = await allRows<Row>((from, to) => createSupabaseServiceRoleClient().from("golf_trip_predict_candles")
    .select("bet_key, outcome, close").eq("golf_trip_id", tripId).gt("volume", 0).order("bucket", { ascending: false }).range(from, to), 20);
  return newestPrices(rows);
}
/** The database function isn't installed yet (PostgREST "no such function" / Postgres "undefined function"). */
const noFunction = (code?: string) => code === "PGRST202" || code === "42883";

/**
 * These pools' candles since `sinceMs`, oldest first (Predict notifications Part 2, owner 2026-12-21: price moves). One
 * query, at most 5 pages. Empty when nothing is asked for or it can't be read.
 */
export async function recentCandles(tripId: string, keys: string[], sinceMs: number): Promise<CandleRow[]> {
  if (!keys.length) return [];
  return allRows<CandleRow>((from, to) => createSupabaseServiceRoleClient().from("golf_trip_predict_candles")
    .select("bet_key, outcome, bucket, open, close, volume").eq("golf_trip_id", tripId).in("bet_key", [...new Set(keys)])
    .gte("bucket", new Date(sinceMs).toISOString()).order("bucket", { ascending: true }).range(from, to), 5).catch(() => []);
}

export async function loadMovers(tripId: string, limit = 400): Promise<Mover[]> { // every tab's movers (the phone shows its tab's top 5)
  const since = new Date(Date.now() - MOVER_WINDOW_MS - 60 * 60_000).toISOString(); // an hour more, for the price just before
  const rows = await allRows<CandleRow>((from, to) => createSupabaseServiceRoleClient().from("golf_trip_predict_candles")
    .select("bet_key, outcome, bucket, open, close, volume").eq("golf_trip_id", tripId).gt("volume", 0).not("bet_key", "like", "headToHead%").not("bet_key", "like", "holeBets%").gte("bucket", since).order("bucket", { ascending: true }).range(from, to), 50);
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
/** `due`: rounds started (owner 2026-12-17): each wallet's coins include the round bonuses it's owed; `granted` = all it was given. */
export async function tripWallets(tripId: string, due = 0): Promise<TripWallet[] | null> {
  let bonusColumn = true;
  const q = (cols: string) => table().select(cols).eq("golf_trip_id", tripId);
  let { data, error } = await q("profile_id, balance, positions, bonus_rounds");
  if (error && noColumn(error.code)) { bonusColumn = false; ({ data, error } = await q("profile_id, balance, positions")); }
  if (error) { if (!missing(error.code)) console.error("predict wallets load failed:", error.message); return missing(error.code) ? [] : null; }
  return ((data ?? []) as unknown as { profile_id: string; balance: unknown; positions: unknown; bonus_rounds?: unknown }[]).map((r) => {
    const had = bonusColumn ? Math.max(0, Number(r.bonus_rounds) || 0) : 0, given = bonusColumn ? Math.max(had, due) : 0;
    const book = parseBook({ balance: r.balance, positions: r.positions }) ?? freshBook();
    return { profileId: r.profile_id, book: { ...book, balance: Math.min(MAX_COINS, book.balance + ROUND_BONUS * (given - had)) }, granted: grantedCoins(given) };
  });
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
