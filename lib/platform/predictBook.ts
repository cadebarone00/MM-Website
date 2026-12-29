/**
 * Golf Trip → Predict wallet maths, shared by the website (components/platform/GolfTripPredict.tsx), the app and the server
 * route /api/golf-trips/<trip>/predict-book (project_specs.md "Predict follows the account"). Maroon Coins are play only:
 * no money, no prizes, no cash-out.
 *
 * Buying locks in today's price (the model's chance, kept between 1% and 99%): shares = coins ÷ price, and each share pays
 * 1 coin if it comes true. Selling cashes out at today's price. Bets never move a price (owner 2026-12-29, predictMarket.ts).
 */
import { buyShares, canBuy, poolChances, sellValue } from "./predictMarket";
import { isParlayKey, legPrice, LEG_MAX, LEG_MIN, newParlayKey, parlayPrice, parseLegs, parseLegTrades, pickOk, type ParlayLeg, type ParlayLegTrade } from "./predictParlay";

export const STARTING_COINS = 1000;
/**
 * Round bonus (owner 2026-12-17, project_specs.md "Predict coins: start + round bonus"): every wallet gets ROUND_BONUS
 * more coins when each of the trip's rounds starts (its day arrives), so longer trips get more and nobody busts for good.
 * `granted` = every coin a wallet has been given; profit is measured against it.
 */
export const ROUND_BONUS = 500;
export const grantedCoins = (bonusRounds: number) => STARTING_COINS + ROUND_BONUS * Math.max(0, bonusRounds);
/**
 * How many of the trip's rounds have started, for the round bonus. A day's first round: its day has arrived (any time
 * zone's today counts). A later round on the same day (owner 2026-12-17, 36-hole days): only once it has started
 * (`started` = round numbers someone has opened to score), so the afternoon's coins come in the afternoon.
 */
export function roundsStarted(rounds: { roundNumber: number; playDate: string | null | undefined }[], started: ReadonlySet<number> = new Set(), now = Date.now()): number {
  const today = new Date(now + 14 * 3600_000).toISOString().slice(0, 10);
  const firstOfDay = new Map<string, number>();
  for (const r of rounds) if (typeof r.playDate === "string") {
    const day = r.playDate.slice(0, 10), first = firstOfDay.get(day);
    if (first === undefined || r.roundNumber < first) firstOfDay.set(day, r.roundNumber);
  }
  return rounds.filter((r) => typeof r.playDate === "string" && r.playDate.slice(0, 10) <= today
    && (firstOfDay.get(r.playDate.slice(0, 10)) === r.roundNumber || started.has(r.roundNumber))).length;
}
/** Largest wallet we accept (a moved-over device wallet could have grown past 1,000 through good picks). */
const MAX_COINS = 1_000_000;
const MAX_POSITIONS = 500;

/** `at` = when it was bought (ms), for the 10-minute hold before selling (SELL_HOLD_MS). */
/** `legs`: a parlay (key `parlay:<id>`, outcome 0, shares = its payout): its picks and their locked-in prices (predictParlay.ts). */
/** `settled` (owner 2026-12-07: "payouts should go to winner"): paid out when its bet was decided — `pays` coins credited at `at`; kept as history. */
/** `settled.sold` (owner 2026-12-08: the leaderboard's Closed / biggest win / loss): sold early for `pays`, kept as history too. */
/** `pick` (owner 2026-12-29): who or what was picked in a list bet, so the bet can never move to someone else (predictPicks.ts). */
export type Position = { key: string; outcome: number; pick?: string; shares: number; paid: number; at?: number; legs?: ParlayLeg[]; settled?: { pays: number; at: number; sold?: true } };
export type Book = { balance: number; positions: Position[] };
/**
 * `chances`: the whole pool's model chances (one per outcome), for its price and the chart; older senders only send `chance`.
 * `price`: the price the player saw (the safety net, owner 2026-12-04: a fill far from it is refused).
 */
export type Trade =
  | { kind: "buy"; key: string; outcome: number; pick?: string; chance: number; spend: number; chances?: number[]; price?: number; oddsAt?: number }
  | { kind: "sell"; index: number; key: string; chance: number; chances?: number[]; price?: number; oddsAt?: number; legs?: ParlayLegTrade[] }
  /** A parlay (owner 2026-12-07): `price` on each leg = the price the player saw. */
  | { kind: "parlay"; legs: ParlayLegTrade[]; spend: number; oddsAt?: number }
  /** Settlement (owner 2026-12-07): decided slips pay `rate` coins per contract (1 won, 0 lost, a tie's share). */
  | { kind: "settle"; items: { index: number; key: string; rate: number }[]; oddsAt?: undefined };

/** A bet can be sold 10 minutes after it was bought (owner 2026-12-04: stops quick buy-then-sell flips with a friend). */
export const SELL_HOLD_MS = 10 * 60_000;
/** The odds a trade was priced from must be under 2 minutes old (owner 2026-12-04: no betting on a score others can't see yet). */
export const ODDS_MAX_AGE_MS = 2 * 60_000;

/** The safety net: a fill whose average price is this far (or further) from the price shown is refused. */
const PRICE_TOLERANCE = (shown: number) => Math.max(0.05, shown * 0.25);

export const freshBook = (): Book => ({ balance: STARTING_COINS, positions: [] });
const DEAD_PICK = "That pick can't win any more, so there's nothing to sell.";
const PRICE_MOVED = "The price changed. Check the new price and try again.";

const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const chanceOk = (n: unknown): n is number => finite(n) && n >= 0 && n <= 1;

/** A stored or sent wallet if it is well formed (coins never negative, sensible sizes), else null. */
export function parseBook(value: unknown): Book | null {
  if (!value || typeof value !== "object") return null;
  const { balance, positions } = value as { balance?: unknown; positions?: unknown };
  if (!finite(balance) || balance < 0 || balance > MAX_COINS || !Array.isArray(positions) || positions.length > MAX_POSITIONS) return null;
  const clean: Position[] = [];
  for (const p of positions) {
    const { key, outcome, pick, shares, paid, at, legs, settled } = (p ?? {}) as Partial<Position>;
    if (typeof key !== "string" || !key || key.length > 200 || !Number.isInteger(outcome) || (outcome as number) < 0 || (outcome as number) > 50
      || !finite(shares) || shares <= 0 || shares > MAX_COINS * 100 || !finite(paid) || paid <= 0 || paid > MAX_COINS) return null;
    const parlay = isParlayKey(key) ? parseLegs(legs) : null;
    if (isParlayKey(key) && !parlay) return null;
    const done = settled && finite(settled.pays) && settled.pays >= 0 && settled.pays <= MAX_COINS * 100 && finite(settled.at) ? { pays: settled.pays, at: settled.at, ...(settled.sold === true ? { sold: true as const } : {}) } : null;
    clean.push({ key, outcome: outcome as number, ...(pickOk(pick) ? { pick } : {}), shares, paid, ...(finite(at) && at > 0 ? { at } : {}), ...(parlay ? { legs: parlay } : {}), ...(done ? { settled: done } : {}) });
  }
  return { balance, positions: clean };
}

/** A trade sent to the server, if well formed. */
export function parseTrade(value: unknown): Trade | null {
  const t = (value ?? {}) as Record<string, unknown>;
  if (t.kind === "settle") {
    const items = Array.isArray(t.items) && t.items.length > 0 && t.items.length <= MAX_POSITIONS ? t.items.map((i) => (i ?? {}) as Record<string, unknown>) : null;
    if (!items || items.some((i) => !Number.isInteger(i.index) || (i.index as number) < 0 || typeof i.key !== "string" || !i.key || !chanceOk(i.rate))) return null;
    return { kind: "settle", items: items.map((i) => ({ index: i.index as number, key: i.key as string, rate: i.rate as number })) };
  }
  if (t.kind === "parlay") {
    const legs = parseLegTrades(t.legs);
    return legs && finite(t.spend) && t.spend > 0 ? { kind: "parlay", legs, spend: t.spend, ...(finite(t.oddsAt) && t.oddsAt > 0 ? { oddsAt: t.oddsAt } : {}) } : null;
  }
  if (typeof t.key !== "string" || !t.key || t.key.length > 200 || !chanceOk(t.chance)) return null;
  const chances = Array.isArray(t.chances) && t.chances.length >= 2 && t.chances.length <= 51 && t.chances.every(chanceOk) ? t.chances as number[] : undefined;
  const price = { ...(chanceOk(t.price) ? { price: t.price } : {}), ...(finite(t.oddsAt) && t.oddsAt > 0 ? { oddsAt: t.oddsAt } : {}) };
  if (t.kind === "buy" && Number.isInteger(t.outcome) && (t.outcome as number) >= 0 && (t.outcome as number) <= 50 && finite(t.spend) && t.spend > 0)
    return { kind: "buy", key: t.key, outcome: t.outcome as number, chance: t.chance, spend: t.spend, ...(pickOk(t.pick) ? { pick: t.pick } : {}), ...(chances ? { chances } : {}), ...price };
  if (t.kind === "sell" && Number.isInteger(t.index) && (t.index as number) >= 0) {
    const legs = t.legs === undefined ? undefined : parseLegTrades(t.legs, 1);
    if (legs === null) return null;
    return { kind: "sell", index: t.index as number, key: t.key, chance: t.chance, ...(chances ? { chances } : {}), ...price, ...(legs ? { legs } : {}) };
  }
  return null;
}

/**
 * Applies one buy or sell. Returns the new wallet, or an error: you can't spend more coins than you have (a buy spends
 * at most your balance), and you can only sell a position you own.
 */
export function applyTrade(book: Book, trade: Trade, now = Date.now()): { ok: true; book: Book } | { ok: false; error: string } {
  // Fresh odds: a trade priced from odds over 2 minutes old is refused (older phones that don't send a time pass).
  if (trade.oddsAt !== undefined && now - trade.oddsAt > ODDS_MAX_AGE_MS) return { ok: false, error: "The odds are updating. Try again in a moment." };
  if (trade.kind === "settle") return settle(book, trade, now);
  if (trade.kind === "parlay") return placeParlay(book, trade, now);
  if (trade.kind === "buy") {
    const paid = Math.min(trade.spend, book.balance);
    if (paid <= 0) return { ok: false, error: "Not enough coins." };
    if (book.positions.length >= MAX_POSITIONS) return { ok: false, error: "Too many open picks. Sell one first." };
    const chance = poolChances(trade.chance, trade.outcome, trade.chances)[trade.outcome];
    if (!canBuy(chance)) return { ok: false, error: chance > 0 ? "That pick is as good as won, so it can't be bought." : "That pick can't win any more." };
    const shares = buyShares(chance, paid);
    if (!(shares > 0) || !Number.isFinite(shares)) return { ok: false, error: "That pick can't be priced right now. Try again." };
    if (trade.price !== undefined && Math.abs(paid / shares - trade.price) > PRICE_TOLERANCE(trade.price)) return { ok: false, error: PRICE_MOVED };
    return { ok: true, book: { balance: book.balance - paid, positions: [...book.positions, { key: trade.key, outcome: trade.outcome, ...(trade.pick !== undefined ? { pick: trade.pick } : {}), shares, paid, at: now }] } };
  }
  const position = book.positions[trade.index];
  if (!position || position.key !== trade.key) return { ok: false, error: "That pick isn't in your wallet any more." };
  if (position.settled) return { ok: false, error: "That bet has already paid out." };
  if (position.at !== undefined && now - position.at < SELL_HOLD_MS) {
    const left = Math.ceil((SELL_HOLD_MS - (now - position.at)) / 60_000);
    return { ok: false, error: `You can sell this in ${left} minute${left === 1 ? "" : "s"}.` };
  }
  if (position.legs) return sellParlay(book, trade, position);
  const value = sellValue(poolChances(trade.chance, position.outcome, trade.chances)[position.outcome], position.shares);
  if (!(value > 0)) return { ok: false, error: DEAD_PICK };
  if (trade.price !== undefined && Math.abs(value / position.shares - trade.price) > PRICE_TOLERANCE(trade.price)) return { ok: false, error: PRICE_MOVED };
  return { ok: true, book: { balance: Math.min(MAX_COINS, book.balance + value), positions: soldAt(book.positions, trade.index, value) } };
}

/** Settled slips kept as history, newest first; older ones drop off so the wallet stays under its size limit. */
const SETTLED_KEEP = 150;
/** A sold bet stays on the wallet as a closed slip ("Sold"), like a paid-out one; the newest 150 closed ones are kept. */
function soldAt(positions: Position[], index: number, value: number): Position[] {
  const next = positions.map((p, i) => i === index ? { ...p, settled: { pays: value, at: Date.now(), sold: true as const } } : p);
  const old = next.filter((p) => p.settled).sort((a, b) => b.settled!.at - a.settled!.at).slice(SETTLED_KEEP);
  return next.filter((p) => !old.includes(p));
}
function settle(book: Book, trade: Extract<Trade, { kind: "settle" }>, now: number): { ok: true; book: Book } | { ok: false; error: string } {
  let balance = book.balance;
  const positions = book.positions.map((p) => ({ ...p }));
  for (const item of trade.items) {
    const p = positions[item.index];
    if (!p || p.key !== item.key || p.settled) continue; // already paid, or the wallet changed: skip it
    const pays = p.shares * item.rate;
    balance += pays;
    p.settled = { pays, at: now };
  }
  const settled = positions.filter((p) => p.settled).sort((a, b) => b.settled!.at - a.settled!.at).slice(SETTLED_KEEP);
  return { ok: true, book: { balance: Math.min(MAX_COINS, balance), positions: positions.filter((p) => !settled.includes(p)) } };
}

function placeParlay(book: Book, trade: Extract<Trade, { kind: "parlay" }>, now: number): { ok: true; book: Book } | { ok: false; error: string } {
  const paid = Math.min(trade.spend, book.balance);
  if (paid <= 0) return { ok: false, error: "Not enough coins." };
  if (book.positions.length >= MAX_POSITIONS) return { ok: false, error: "Too many open picks. Sell one first." };
  if (new Set(trade.legs.map((l) => l.key)).size !== trade.legs.length) return { ok: false, error: "Each leg has to be a different bet." };
  const prices = trade.legs.map(legPrice);
  if (prices.some((p) => !(p >= LEG_MIN && p <= LEG_MAX))) return { ok: false, error: "A leg's odds are out of range. Remove it and try again." };
  if (trade.legs.some((l, i) => Math.abs(prices[i] - l.price) > PRICE_TOLERANCE(l.price))) return { ok: false, error: PRICE_MOVED };
  const shares = paid / parlayPrice(prices);
  if (!(shares > 0) || !Number.isFinite(shares)) return { ok: false, error: "That parlay can't be priced right now. Try again." };
  const legs = trade.legs.map((l, i) => ({ key: l.key, outcome: l.outcome, price: prices[i], ...(l.pick !== undefined ? { pick: l.pick } : {}) }));
  return { ok: true, book: { balance: book.balance - paid, positions: [...book.positions, { key: newParlayKey(now), outcome: 0, shares, paid, at: now, legs }] } };
}

function sellParlay(book: Book, trade: Extract<Trade, { kind: "sell" }>, position: Position): { ok: true; book: Book } | { ok: false; error: string } {
  const legs = position.legs ?? [];
  const now = trade.legs;
  if (!now || now.length !== legs.length || now.some((l, i) => l.key !== legs[i].key || l.outcome !== legs[i].outcome)) return { ok: false, error: "That parlay can't be priced right now. Try again." };
  const value = position.shares * parlayPrice(now.map(legPrice));
  if (!(value > 0)) return { ok: false, error: DEAD_PICK };
  if (trade.price !== undefined && Math.abs(value / position.shares - trade.price) > PRICE_TOLERANCE(trade.price)) return { ok: false, error: PRICE_MOVED };
  return { ok: true, book: { balance: Math.min(MAX_COINS, book.balance + value), positions: soldAt(book.positions, trade.index, value) } };
}

/** True when a wallet is just the untouched starting one (nothing worth moving over from a device). */
export const untouched = (book: Book) => book.positions.length === 0 && Math.abs(book.balance - STARTING_COINS) < 1e-9;

/** A wallet as stored: version 0 = nothing saved yet (a fresh 1,000-coin wallet). */
/** `granted` (owner 2026-12-17): coins given so far (start + round bonuses); unset = STARTING_COINS. */
export type Wallet = { book: Book; version: number; granted?: number };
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

/**
 * One buy or sell from the wallet at `version`: refused if another device saved since, or if the maths doesn't allow it.
 * `prepare` (the server): the wallet brought up to date (decided bets paid) and the trade priced from the server's own odds.
 */
export async function tradeOn(store: WalletStore, version: number, trade: Trade, prepare?: (book: Book, trade: Trade) => { book: Book; trade: Trade } | { book: Book; error: string }): Promise<SaveResult> {
  const current = await store.load();
  if (typeof current === "string") return { ok: false, code: current };
  if (current.version !== version) return { ok: false, code: "conflict", wallet: current };
  const ready = prepare ? prepare(current.book, trade) : { book: current.book, trade };
  // A phone asking for its payouts: the server has just worked out what's due itself, whatever the phone says.
  if (prepare && trade.kind === "settle") return ready.book === current.book ? { ok: true, wallet: current } : saveTo(store, version, ready.book);
  if ("error" in ready) return { ok: false, code: "refused", message: ready.error };
  const next = applyTrade(ready.book, ready.trade);
  return next.ok ? saveTo(store, version, next.book) : { ok: false, code: "refused", message: next.error };
}

/** The one-time move of a device's wallet onto the account: only when nothing is saved there yet. */
export const importTo = (store: WalletStore, book: Book) => saveTo(store, 0, book);
