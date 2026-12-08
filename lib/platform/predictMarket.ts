/**
 * Golf Trip → Predict as a Kalshi-style market (owner 2026-12-04, project_specs.md "Predict: a Kalshi-style market"):
 * the house is a market maker. Each bet's prices start at the odds model's chances and move a little with the money bet
 * on it (75% model, 25% betting that fades over time: BETTING_WEIGHT, BET_HALF_LIFE_MS), the betting part being the standard LMSR market maker seeded with the model:
 *
 *   price(outcome) = model(outcome) · e^(sold(outcome) / b)  ÷  Σ model(o) · e^(sold(o) / b)
 *
 * `sold` = the shares of each outcome the house has sold to everyone on the trip (the "flow"), `b` = liquidity (how many
 * coins it takes to move a price). Buying pays the area under the price curve, so a big bet moves its own price as it
 * fills (slippage) and one-sided action makes that side dearer for the next bettor. No house cut and no bet limit
 * (owner 2026-12-04): you trade at the market price itself. Play-only Maroon Coins.
 */

/** Coins of liquidity per player on the trip (with BETTING_WEIGHT: in an 8-player trip, 100 coins on a 50% player moves them about 2 points). */
export const LIQUIDITY_PER_PLAYER = 40; // with BETTING_WEIGHT 0.25: 100 coins on a 50% player ≈ +3.5 points
export const liquidity = (players: number) => LIQUIDITY_PER_PLAYER * Math.max(2, Math.round(players) || 2);

/** Net shares the house has sold on each outcome of each pool, from every wallet on the trip: flow[poolKey][outcome]. */
export type Flow = Record<string, number[]>;
/** The market context a trade needs: the pool's sold shares and the trip's liquidity. */
/** `flow`: every pool's open shares, for parlays (each leg priced on its own pool). */
export interface MarketContext { sold: number[]; b: number; flow?: Flow }

/** The model's chances as the market maker's starting point: each kept between 1% and 99%, then scaled to add up to 1. */
function prior(chances: number[]): number[] {
  const clipped = chances.map((c) => Math.min(0.99, Math.max(0.01, Number.isFinite(c) ? c : 0.5)));
  const total = clipped.reduce((a, b) => a + b, 0);
  return clipped.map((c) => c / total);
}

/** log Σ p_i e^(q_i / b), computed safely for big numbers. */
function logSum(p: number[], sold: number[], b: number): number {
  const terms = p.map((pi, i) => Math.log(pi) + (sold[i] ?? 0) / b);
  const top = Math.max(...terms);
  return top + Math.log(terms.reduce((a, t) => a + Math.exp(t - top), 0));
}

/** The market price of every outcome: the model's chances moved by what's been bet. Adds up to 1. */
/**
 * How much betting can move a price (owner 2026-12-04, "75/25 with fading"): every price is 75% the odds model and 25% the
 * betting market. In an 8-player trip 100 coins on a 50% player moves them about 3.5 points and 250 coins about 8, and no
 * amount of betting moves a price more than 25% of the way. Each bet's push fades (BET_HALF_LIFE_MS), so the candles
 * spike on a bet and drift back to the golf unless more money comes in.
 */
export const BETTING_WEIGHT = 0.25;
/** A bet's push on the price halves every 30 minutes (gone in about 2 hours); bets with no time count as already faded. */
export const BET_HALF_LIFE_MS = 30 * 60_000;

/** The betting market alone (LMSR): the model moved by the shares sold. */
function lmsrPrices(p: number[], sold: number[], b: number): number[] {
  const log = logSum(p, sold, b);
  return p.map((pi, i) => Math.exp(Math.log(pi) + (sold[i] ?? 0) / b - log));
}

/** The market price of every outcome: 75% the model, 25% moved by what's been bet. Adds up to 1. */
export function marketPrices(chances: number[], sold: number[] = [], b: number): number[] {
  const p = prior(chances);
  const market = lmsrPrices(p, sold, b);
  return p.map((pi, i) => (1 - BETTING_WEIGHT) * pi + BETTING_WEIGHT * market[i]);
}

/** What the betting part charges in total for the market as it stands (the LMSR cost function). */
const cost = (p: number[], sold: number[], b: number) => b * logSum(p, sold, b);

/** Coins `shares` of `outcome` cost on top of the market as it stands: 75% at the model's price, 25% along the betting curve. */
function fillCost(p: number[], s: number[], b: number, outcome: number, shares: number): number {
  const after = s.map((q, i) => (i === outcome ? q + shares : q));
  return (1 - BETTING_WEIGHT) * p[outcome] * shares + BETTING_WEIGHT * (cost(p, after, b) - cost(p, s, b));
}

/** Shares you get for `spend` coins on `outcome` (each pays 1 coin if it comes true). */
export function buyShares(chances: number[], sold: number[], b: number, outcome: number, spend: number): number {
  if (!(spend > 0)) return 0;
  const p = prior(chances);
  const s = p.map((_, i) => sold[i] ?? 0);
  // The cost rises with every share, so find the share count that costs exactly `spend` (halving the gap each step).
  let lo = 0, hi = spend / ((1 - BETTING_WEIGHT) * p[outcome]);
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (fillCost(p, s, b, outcome, mid) > spend) hi = mid; else lo = mid; }
  return lo;
}

/** Coins you get back for selling `shares` of `outcome` to the house now. */
export function sellValue(chances: number[], sold: number[], b: number, outcome: number, shares: number): number {
  if (!(shares > 0)) return 0;
  const p = prior(chances);
  const s = p.map((_, i) => sold[i] ?? 0);
  const after = s.map((q, i) => (i === outcome ? q - shares : q));
  return Math.max(0, (1 - BETTING_WEIGHT) * p[outcome] * shares + BETTING_WEIGHT * (cost(p, s, b) - cost(p, after, b)));
}

/** Everyone's open shares per pool and outcome, from the trip's wallets, each faded by its age (BET_HALF_LIFE_MS). */
export function flowFrom(books: { positions: { key: string; outcome: number; shares: number; at?: number; settled?: unknown }[] }[], now = Date.now()): Flow {
  const flow: Flow = {};
  for (const book of books) for (const p of book.positions) {
    if (p.key.startsWith("parlay:") || p.settled) continue; // parlays and paid-out bets don't move any bet's price
    const list = flow[p.key] ?? (flow[p.key] = []);
    while (list.length <= p.outcome) list.push(0);
    const age = typeof p.at === "number" ? Math.max(0, now - p.at) : Infinity;
    list[p.outcome] += p.shares * Math.pow(0.5, age / BET_HALF_LIFE_MS);
  }
  return flow;
}

/** Coins bet on each outcome of each pool (open bets, every wallet on the trip): the cards' Volume (owner 2026-12-04). */
export function volumeFrom(books: { positions: { key: string; outcome: number; paid: number; settled?: unknown }[] }[]): Flow {
  const volume: Flow = {};
  for (const book of books) for (const p of book.positions) {
    if (p.key.startsWith("parlay:") || p.settled) continue;
    const list = volume[p.key] ?? (volume[p.key] = []);
    while (list.length <= p.outcome) list.push(0);
    list[p.outcome] += p.paid;
  }
  return volume;
}

/** A parsed flow from a reply, if well formed (only finite, non-negative numbers). */
export function parseFlow(value: unknown): Flow {
  const flow: Flow = {};
  if (!value || typeof value !== "object") return flow;
  for (const [key, list] of Object.entries(value as Record<string, unknown>)) {
    if (key.length <= 200 && Array.isArray(list) && list.length <= 60 && list.every((n) => typeof n === "number" && Number.isFinite(n) && n >= 0)) flow[key] = list as number[];
  }
  return flow;
}

/** A trade's whole-pool chances: the ones sent, or (an older phone / the website) the one chance spread over the rest. */
export function poolChances(chance: number, outcome: number, chances?: number[]): number[] {
  if (chances && chances.length > outcome) return chances;
  const count = Math.max(2, outcome + 1);
  return Array.from({ length: count }, (_, i) => (i === outcome ? chance : (1 - chance) / (count - 1)));
}
