/**
 * Golf Trip → Predict wallet maths, shared by the website (components/platform/GolfTripPredict.tsx), the app and the server
 * route /api/golf-trips/<trip>/predict-book (project_specs.md "Predict follows the account"). Maroon Coins are play only:
 * no money, no prizes, no cash-out.
 *
 * Buying locks in today's price (the model's chance, kept between 1% and 99%): shares = coins ÷ price, and each share pays
 * 1 coin if it comes true. Selling cashes out at the current chance.
 * With a market context (owner 2026-12-04, predictMarket.ts) the house prices the trade instead: the model's chances moved
 * by everyone's bets, and the fill moves the price as it buys / sells. The server always passes one.
 */
import { buyShares, poolChances, sellValue, type MarketContext } from "./predictMarket";

export const STARTING_COINS = 1000;
/** Largest wallet we accept (a moved-over device wallet could have grown past 1,000 through good picks). */
const MAX_COINS = 1_000_000;
const MAX_POSITIONS = 500;

/** `at` = when it was bought (ms), so its push on the price can fade (predictMarket BET_HALF_LIFE_MS). */
export type Position = { key: string; outcome: number; shares: number; paid: number; at?: number };
export type Book = { balance: number; positions: Position[] };
/**
 * `chances`: the whole pool's model chances (one per outcome), so the house can price it; older senders only send `chance`.
 * `price`: the price the player saw (the safety net, owner 2026-12-04: a fill far from it is refused).
 */
export type Trade =
  | { kind: "buy"; key: string; outcome: number; chance: number; spend: number; chances?: number[]; price?: number; oddsAt?: number }
  | { kind: "sell"; index: number; key: string; chance: number; chances?: number[]; price?: number; oddsAt?: number };

/** A bet can be sold 10 minutes after it was bought (owner 2026-12-04: stops quick buy-then-sell flips with a friend). */
export const SELL_HOLD_MS = 10 * 60_000;
/** The odds a trade was priced from must be under 2 minutes old (owner 2026-12-04: no betting on a score others can't see yet). */
export const ODDS_MAX_AGE_MS = 2 * 60_000;

/** The safety net: a fill whose average price is this far (or further) from the price shown is refused. */
const PRICE_TOLERANCE = (shown: number) => Math.max(0.05, shown * 0.25);

export const freshBook = (): Book => ({ balance: STARTING_COINS, positions: [] });
const PRICE_MOVED = "The price changed. Check the new price and try again.";

/** The price you buy at: the chance, kept between 1% and 99% so nothing is free or impossible to buy. */
export const buyPrice = (chance: number) => Math.min(0.99, Math.max(0.01, chance));

const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const chanceOk = (n: unknown): n is number => finite(n) && n >= 0 && n <= 1;

/** A stored or sent wallet if it is well formed (coins never negative, sensible sizes), else null. */
export function parseBook(value: unknown): Book | null {
  if (!value || typeof value !== "object") return null;
  const { balance, positions } = value as { balance?: unknown; positions?: unknown };
  if (!finite(balance) || balance < 0 || balance > MAX_COINS || !Array.isArray(positions) || positions.length > MAX_POSITIONS) return null;
  const clean: Position[] = [];
  for (const p of positions) {
    const { key, outcome, shares, paid, at } = (p ?? {}) as Partial<Position>;
    if (typeof key !== "string" || !key || key.length > 200 || !Number.isInteger(outcome) || (outcome as number) < 0 || (outcome as number) > 50
      || !finite(shares) || shares <= 0 || shares > MAX_COINS * 100 || !finite(paid) || paid <= 0 || paid > MAX_COINS) return null;
    clean.push({ key, outcome: outcome as number, shares, paid, ...(finite(at) && at > 0 ? { at } : {}) });
  }
  return { balance, positions: clean };
}

/** A trade sent to the server, if well formed. */
export function parseTrade(value: unknown): Trade | null {
  const t = (value ?? {}) as Record<string, unknown>;
  if (typeof t.key !== "string" || !t.key || t.key.length > 200 || !chanceOk(t.chance)) return null;
  const chances = Array.isArray(t.chances) && t.chances.length >= 2 && t.chances.length <= 51 && t.chances.every(chanceOk) ? t.chances as number[] : undefined;
  const price = { ...(chanceOk(t.price) ? { price: t.price } : {}), ...(finite(t.oddsAt) && t.oddsAt > 0 ? { oddsAt: t.oddsAt } : {}) };
  if (t.kind === "buy" && Number.isInteger(t.outcome) && (t.outcome as number) >= 0 && (t.outcome as number) <= 50 && finite(t.spend) && t.spend > 0)
    return { kind: "buy", key: t.key, outcome: t.outcome as number, chance: t.chance, spend: t.spend, ...(chances ? { chances } : {}), ...price };
  if (t.kind === "sell" && Number.isInteger(t.index) && (t.index as number) >= 0) return { kind: "sell", index: t.index as number, key: t.key, chance: t.chance, ...(chances ? { chances } : {}), ...price };
  return null;
}

/**
 * Applies one buy or sell. Returns the new wallet, or an error: you can't spend more coins than you have (a buy spends
 * at most your balance), and you can only sell a position you own.
 */
export function applyTrade(book: Book, trade: Trade, market?: MarketContext, now = Date.now()): { ok: true; book: Book } | { ok: false; error: string } {
  // Fresh odds (server): a trade priced from odds over 2 minutes old is refused (older phones that don't send a time pass).
  if (market && trade.oddsAt !== undefined && now - trade.oddsAt > ODDS_MAX_AGE_MS) return { ok: false, error: "The odds are updating. Try again in a moment." };
  if (trade.kind === "buy") {
    const paid = Math.min(trade.spend, book.balance);
    if (paid <= 0) return { ok: false, error: "Not enough coins." };
    if (book.positions.length >= MAX_POSITIONS) return { ok: false, error: "Too many open picks. Sell one first." };
    const shares = market ? buyShares(poolChances(trade.chance, trade.outcome, trade.chances), market.sold, market.b, trade.outcome, paid) : paid / buyPrice(trade.chance);
    if (!(shares > 0) || !Number.isFinite(shares)) return { ok: false, error: "That pick can't be priced right now. Try again." };
    if (trade.price !== undefined && Math.abs(paid / shares - trade.price) > PRICE_TOLERANCE(trade.price)) return { ok: false, error: PRICE_MOVED };
    return { ok: true, book: { balance: book.balance - paid, positions: [...book.positions, { key: trade.key, outcome: trade.outcome, shares, paid, at: now }] } };
  }
  const position = book.positions[trade.index];
  if (!position || position.key !== trade.key) return { ok: false, error: "That pick isn't in your wallet any more." };
  if (position.at !== undefined && now - position.at < SELL_HOLD_MS) {
    const left = Math.ceil((SELL_HOLD_MS - (now - position.at)) / 60_000);
    return { ok: false, error: `You can sell this in ${left} minute${left === 1 ? "" : "s"}.` };
  }
  const value = market ? sellValue(poolChances(trade.chance, position.outcome, trade.chances), market.sold, market.b, position.outcome, position.shares) : position.shares * trade.chance;
  if (trade.price !== undefined && Math.abs(value / position.shares - trade.price) > PRICE_TOLERANCE(trade.price)) return { ok: false, error: PRICE_MOVED };
  return { ok: true, book: { balance: Math.min(MAX_COINS, book.balance + value), positions: book.positions.filter((_, i) => i !== trade.index) } };
}

/** True when a wallet is just the untouched starting one (nothing worth moving over from a device). */
export const untouched = (book: Book) => book.positions.length === 0 && Math.abs(book.balance - STARTING_COINS) < 1e-9;

/** A wallet as stored: version 0 = nothing saved yet (a fresh 1,000-coin wallet). */
export type Wallet = { book: Book; version: number };
export type SaveResult =
  | { ok: true; wallet: Wallet }
  | { ok: false; code: "not_installed" | "failed" }
  | { ok: false; code: "conflict"; wallet: Wallet }
  | { ok: false; code: "refused"; message: string };
/** Where wallets live (the database on the server, memory in tests). `write` only saves if the stored version is still `version`. */
export interface WalletStore {
  load(): Promise<Wallet | "not_installed" | "failed">;
  write(version: number, book: Book): Promise<"ok" | "conflict" | "not_installed" | "failed">;
}

async function saveTo(store: WalletStore, version: number, book: Book): Promise<SaveResult> {
  const result = await store.write(version, book);
  if (result === "ok") return { ok: true, wallet: { book, version: version + 1 } };
  if (result !== "conflict") return { ok: false, code: result };
  const now = await store.load();
  return typeof now === "string" ? { ok: false, code: now } : { ok: false, code: "conflict", wallet: now };
}

/** One buy or sell from the wallet at `version`: refused if another device saved since, or if the maths doesn't allow it. */
export async function tradeOn(store: WalletStore, version: number, trade: Trade, market?: (trade: Trade) => Promise<MarketContext | undefined>): Promise<SaveResult> {
  const current = await store.load();
  if (typeof current === "string") return { ok: false, code: current };
  if (current.version !== version) return { ok: false, code: "conflict", wallet: current };
  const next = applyTrade(current.book, trade, await market?.(trade));
  return next.ok ? saveTo(store, version, next.book) : { ok: false, code: "refused", message: next.error };
}

/** The one-time move of a device's wallet onto the account: only when nothing is saved there yet. */
export const importTo = (store: WalletStore, book: Book) => saveTo(store, 0, book);
