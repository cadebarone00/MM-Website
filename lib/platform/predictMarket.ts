/**
 * Golf Trip → Predict prices (owner 2026-12-29, project_specs.md "Predict: prices come only from the model"): a price is
 * the odds model's chance, and nothing else. Nobody's bet, buy or sell, moves any price; prices move only when the
 * model's odds do. No house cut and no bet limit (owner 2026-12-04). Play-only Maroon Coins.
 */

/** Coins bet on each outcome of each pool: volume[poolKey][outcome]. */
export type Volume = Record<string, number[]>;

/**
 * A contract's price: the model's chance, kept between 1% and 99% while it can still go either way. A pick that can't win
 * any more is worth 0 and one that can't lose is worth 1 (owner 2026-12-29); neither can be bought. Unknown = 0.
 */
export const modelPrice = (chance: number) => !(chance > 0) ? 0 : chance >= 1 ? 1 : Math.min(0.99, Math.max(0.01, chance));
/** Still open to buy: not certain either way. */
export const canBuy = (chance: number) => chance > 0 && chance < 1;

/** Shares you get for `spend` coins on an outcome (each pays 1 coin if it comes true). */
export const buyShares = (chance: number, spend: number) => (spend > 0 && chance > 0 ? spend / modelPrice(chance) : 0);

/** Coins you get back for selling `shares` of an outcome now. */
export const sellValue = (chance: number, shares: number) => (shares > 0 ? shares * modelPrice(chance) : 0);

/** A pool as the screens show it: the prices you'd pay. A decided pool keeps its result (1 = won, 0 = lost). */
export const pricedPool = <P extends { chances: number[]; done?: boolean }>(pool: P): P => (pool.done ? pool : { ...pool, chances: pool.chances.map(modelPrice) });

/**
 * App builds from before 2026-12-29 still move prices themselves, from the `flow` (everyone's open shares) and
 * `liquidity` in the wallet reply. No flow and a very high liquidity make them show and pay the model's price too.
 * (Those builds ignore a liquidity of 1,000,000 or more.)
 */
export const OLD_APP_MARKET = { flow: {}, liquidity: 999_999 };

/** Coins bet on each outcome of each pool (open bets, every wallet on the trip): the cards' Volume (owner 2026-12-04). */
export function volumeFrom(books: { positions: { key: string; outcome: number; paid: number; settled?: unknown }[] }[]): Volume {
  const volume: Volume = {};
  for (const book of books) for (const p of book.positions) {
    if (p.key.startsWith("parlay:") || p.settled) continue;
    const list = volume[p.key] ?? (volume[p.key] = []);
    while (list.length <= p.outcome) list.push(0);
    list[p.outcome] += p.paid;
  }
  return volume;
}

/** A parsed volume from a reply, if well formed (only finite, non-negative numbers). */
export function parseVolume(value: unknown): Volume {
  const volume: Volume = {};
  if (!value || typeof value !== "object") return volume;
  for (const [key, list] of Object.entries(value as Record<string, unknown>)) {
    if (key.length <= 200 && Array.isArray(list) && list.length <= 60 && list.every((n) => typeof n === "number" && Number.isFinite(n) && n >= 0)) volume[key] = list as number[];
  }
  return volume;
}

/** A trade's whole-pool chances: the ones sent, or (an older phone / the website) the one chance spread over the rest. */
export function poolChances(chance: number, outcome: number, chances?: number[]): number[] {
  if (chances && chances.length > outcome) return chances;
  const count = Math.max(2, outcome + 1);
  return Array.from({ length: count }, (_, i) => (i === outcome ? chance : (1 - chance) / (count - 1)));
}
