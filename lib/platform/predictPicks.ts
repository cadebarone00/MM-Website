import type { Book, Position } from "./predictBook";
import type { Market } from "./predictBets";
import { modelPrice } from "./predictMarket";
import { parlayPrice, type ParlayLeg } from "./predictParlay";
import { isMatchKey, poolByKey, splitNoKey, noKey, type Pool } from "./predictPools";
import { statsBetCancelled } from "./predictStats";

/**
 * Golf Trip → Predict: what a bet is on, what it's worth, and when it pays (owner 2026-12-29, project_specs.md "Predict:
 * every bet keeps its pick, always pays, and PnL is right"). One set of rules for the server, the app and the website, so
 * a player's own PnL and the leaderboard always match. Pure, so tests load it.
 *
 * A bet in a list (winner, most points…) saves WHO was picked (`pick` = the option's id), not only its place in the list:
 * a place can come to mean someone else, a pick can't.
 */
export type Pools = Map<string, Pool>;
type Pick = { key: string; outcome: number; pick?: string };

/** The id of the option a pick is on (a "No" pick: the option it's against); undefined = not a list bet. */
export function pickIdOf(pools: Pools, key: string, outcome: number): string | undefined {
  const no = splitNoKey(key);
  return pools.get(no ? no.base : key)?.ids?.[no ? no.option : outcome];
}

/** The pick with its place in today's list; null = the option isn't in the list any more (a player who left the trip). */
export function alignPick<P extends Pick>(p: P, pools: Pools): P | null {
  const no = splitNoKey(p.key), ids = pools.get(no ? no.base : p.key)?.ids;
  if (!ids) return p;
  if (p.pick === undefined) {
    const id = ids[no ? no.option : p.outcome];
    return id === undefined ? p : { ...p, pick: id };
  }
  const at = ids.indexOf(p.pick);
  if (at < 0) return null;
  return no ? (at === no.option ? p : { ...p, key: noKey(no.base, at) }) : at === p.outcome ? p : { ...p, outcome: at };
}

/** The pool a pick is on and its place in it, or null when it has no odds right now. */
export function poolOfPick(p: Pick, pools: Pools): { pool: Pool; outcome: number } | null {
  const now = alignPick(p, pools), pool = now ? poolByKey(pools, now.key) : undefined;
  return now && pool && now.outcome < pool.chances.length ? { pool, outcome: now.outcome } : null;
}

/** Head To Head's current round (0-based) and golf day, for bets saved before their key carried them. */
export type HeadToHeadNow = { round: number; day?: number } | null;
export function headToHeadNow(markets: Market[]): HeadToHeadNow {
  const m = markets.find((x) => x.kind === "headToHead");
  return m?.kind === "headToHead" ? { round: m.scoreRound ?? m.round, ...(m.day !== undefined ? { day: m.day } : {}) } : null;
}
/** "headToHead:today:…" → "headToHead:round2:…" ("day" → "day1"): the key an older app build sends, made to last. */
export const lastingKey = (key: string, now: HeadToHeadNow) => !now ? key
  : key.replace(/^(headToHead(?:@\w+)?):today:/, `$1:round${now.round + 1}:`).replace(/^(headToHead(?:@\w+)?):day:/, now.day === undefined ? "$1:day:" : `$1:day${now.day}:`);
/** The other way, for a reply to an older app build (it only knows today's keys). */
export const oldAppKey = (key: string, now: HeadToHeadNow) => !now ? key
  : key.replace(new RegExp(`^(headToHead(?:@\\w+)?):round${now.round + 1}:`), "$1:today:").replace(new RegExp(`^(headToHead(?:@\\w+)?):day${now.day}:`), "$1:day:");
const mapKeys = (book: Book, f: (key: string) => string): Book => ({ ...book, positions: book.positions.map((p) => ({ ...p, key: f(p.key), ...(p.legs ? { legs: p.legs.map((l) => ({ ...l, key: f(l.key) })) } : {}) })) });
export const oldAppBook = (book: Book, now: HeadToHeadNow): Book => mapKeys(book, (k) => oldAppKey(k, now));

/**
 * Every open bet tied to who or what it's on, with its place in today's list. A bet with no saved pick (placed before
 * 2026-12-29) takes the one it points at in `pools`. The same book back when nothing changed.
 */
export function alignBook(book: Book, pools: Pools, now: HeadToHeadNow): Book {
  let changed = false;
  const one = <P extends Pick>(p: P): P => {
    const key = lastingKey(p.key, now), next = alignPick(key === p.key ? p : { ...p, key }, pools) ?? p;
    if (next !== p) changed = true;
    return next;
  };
  const positions = book.positions.map((p) => {
    if (p.settled) return p;
    if (!p.legs) return one(p);
    const legs = p.legs.map((l) => one(l));
    return legs.some((l, i) => l !== p.legs![i]) ? { ...p, legs } : p;
  });
  return changed ? { ...book, positions } : book;
}

/** Every open pick's pool key (parlay legs too): the odds keep pricing these lines even once they aren't offered. */
export function heldKeys(books: Book[]): string[] {
  const keys = new Set<string>();
  for (const b of books) for (const p of b.positions) if (!p.settled) for (const x of p.legs ?? [p]) keys.add(x.key);
  return [...keys].sort();
}

/**
 * Owner 2026-12-31: a round's matches are set in stone when the organizer confirms them. If they are opened up again,
 * the picks taken on them are void. A match pick is void when its match is no longer offered (the round's matches are
 * not signed off any more), or when a different match now sits in its slot (the pick remembers which match it was on:
 * `pick` = the pool's match stamp, set by the server when the pick is taken). Void = the coins paid come back.
 * Nothing is void while there are no odds at all (`pools` empty: they just have not loaded).
 */
export function matchPickVoid(p: Pick, pools: Pools): boolean {
  if (!isMatchKey(p.key) || pools.size === 0) return false;
  const pool = poolByKey(pools, p.key);
  if (!pool) return true;
  return p.pick !== undefined && pool.match !== undefined && p.pick !== pool.match;
}

export type PickResult = "won" | "lost" | "push";
type StatRounds = Parameters<typeof statsBetCancelled>[1];
const EPS = 1e-9;
/** How a pick turned out: null = not decided. A tie, or a stats bet whose round has stats switched off, is a push. */
export function resultOfPick(p: Pick, pools: Pools, rounds: StatRounds = []): PickResult | null {
  if (statsBetCancelled(p.key, rounds)) return "push";
  if (matchPickVoid(p, pools)) return "push";
  const at = poolOfPick(p, pools);
  if (!at?.pool.done) return null;
  const chance = at.pool.chances[at.outcome];
  return chance > 1 - EPS ? "won" : chance < EPS ? "lost" : "push";
}

/** Coins a contract pays once decided (won 1, lost 0, push = the stake back), or null while it's open. */
export function rateOf(p: Position, pools: Pools, rounds: StatRounds = []): number | null {
  if (p.legs) {
    // A parlay ends at 0 as soon as a leg loses, pays once every leg is decided, and drops its pushed legs.
    const results = p.legs.map((l) => resultOfPick(l, pools, rounds));
    if (results.includes("lost")) return 0;
    return results.includes(null) ? null : parlayPrice(p.legs.filter((_, i) => results[i] === "push").map((l) => l.price));
  }
  const r = resultOfPick(p, pools, rounds);
  return r === null ? null : r === "won" ? 1 : r === "lost" ? 0 : p.shares > 0 ? p.paid / p.shares : 0;
}
/** The open bets that are decided, as settle items. */
export const dueItems = (book: Book, pools: Pools, rounds: StatRounds = []): { index: number; key: string; rate: number }[] =>
  book.positions.flatMap((p, index) => {
    const rate = p.settled ? null : rateOf(p, pools, rounds);
    return rate === null ? [] : [{ index, key: p.key, rate: Math.min(1, Math.max(0, rate)) }];
  });

/** A leg's price now: a decided one counts as its result (a push drops out, so it keeps the price it was bought at). */
export function legNow(leg: ParlayLeg, pools: Pools): number | null {
  const r = resultOfPick(leg, pools);
  if (r) return r === "won" ? 1 : r === "lost" ? 0 : leg.price;
  const at = poolOfPick(leg, pools);
  return at ? modelPrice(at.pool.chances[at.outcome]) : null;
}
/**
 * What an open bet is worth now. Decided: exactly what it will pay (so PnL doesn't jump at payout). `priced` false = no
 * odds for it right now: it counts at what was paid and can't be sold.
 */
export function positionValue(p: Position, pools: Pools): { value: number; priced: boolean } {
  const rate = rateOf(p, pools);
  if (rate !== null) return { value: p.shares * rate, priced: true };
  if (p.legs) {
    const prices = p.legs.map((l) => legNow(l, pools));
    return prices.some((x) => x === null) ? { value: p.paid, priced: false } : { value: p.shares * parlayPrice(prices as number[]), priced: true };
  }
  const at = poolOfPick(p, pools);
  return at ? { value: p.shares * modelPrice(at.pool.chances[at.outcome]), priced: true } : { value: p.paid, priced: false };
}
