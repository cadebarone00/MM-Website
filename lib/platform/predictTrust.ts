import type { Book, Trade } from "./predictBook";
import type { ParlayLegTrade } from "./predictParlay";
import { alignPick, lastingKey, legNow, pickIdOf, poolOfPick, type HeadToHeadNow, type Pools } from "./predictPicks";
import { splitNoKey } from "./predictPools";

/**
 * A trade as the server fills it (owner 2026-12-29): the phone only says which pick, how many coins and the price it
 * showed. The odds are always the server's own, so an altered app can't make up a price or a result.
 */
export type ServerOdds = { pools: Pools; h2h: HeadToHeadNow };
export const ODDS_CHANGED = "The odds just changed. Check the new price and try again.";
export const NO_PRICE = "This bet has no price right now. Try again in a moment.";
export const DECIDED = "That bet is already decided.";
export const LOCKED = "Betting is closed on this one.";
type Checked = { ok: true; trade: Trade } | { ok: false; error: string };

type Asked = { key: string; outcome: number; chance: number; chances?: number[]; pick?: string };
function askedPick(asked: Asked, odds: ServerOdds): { ok: true; key: string; outcome: number; pick?: string; chances: number[] } | { ok: false; error: string } {
  const key = lastingKey(asked.key, odds.h2h);
  const now = alignPick({ key, outcome: asked.outcome, ...(asked.pick !== undefined ? { pick: asked.pick } : {}) }, odds.pools);
  const at = now ? poolOfPick(now, odds.pools) : null;
  if (!now || !at) return { ok: false, error: NO_PRICE };
  if (at.pool.done) return { ok: false, error: DECIDED };
  if (at.pool.locked) return { ok: false, error: LOCKED };
  // An older app build sends a place in a list (or "today"), not who. Only taken when its odds are exactly the server's,
  // so its place means the same thing here.
  const vague = asked.pick === undefined && (key !== asked.key || pickIdOf(odds.pools, key, asked.outcome) !== undefined);
  const sent = asked.chances;
  if (vague && !(sent && sent.length === at.pool.chances.length && sent.every((c, i) => Math.abs(c - at.pool.chances[i]) < 1e-6))) return { ok: false, error: ODDS_CHANGED };
  // A match pick remembers which match it is on (owner 2026-12-31), whatever the phone sent.
  const pick = at.pool.match ?? now.pick;
  return { ok: true, key: now.key, outcome: now.outcome, ...(pick !== undefined ? { pick } : {}), chances: at.pool.chances };
}

export function trustedTrade(trade: Trade, book: Book, odds: ServerOdds): Checked {
  if (trade.kind === "settle") return { ok: true, trade }; // never used: the server pays decided bets itself
  if (trade.kind === "buy") {
    const p = askedPick(trade, odds);
    if (!p.ok) return p;
    return { ok: true, trade: { ...trade, key: p.key, outcome: p.outcome, pick: p.pick, chance: p.chances[p.outcome], chances: p.chances } };
  }
  if (trade.kind === "parlay") {
    const legs: ParlayLegTrade[] = [];
    for (const leg of trade.legs) {
      const p = askedPick(leg, odds);
      if (!p.ok) return p;
      legs.push({ ...leg, key: p.key, outcome: p.outcome, pick: p.pick, chance: p.chances[p.outcome], chances: p.chances });
    }
    return { ok: true, trade: { ...trade, legs } };
  }
  const position = book.positions[trade.index], key = lastingKey(trade.key, odds.h2h);
  // A "No" bet's key can have moved with its list: the bet underneath is what has to match.
  const same = position && (position.key === key || (!!splitNoKey(key) && splitNoKey(position.key)?.base === splitNoKey(key)!.base));
  if (!position || !same) return { ok: false, error: "That pick isn't in your wallet any more." };
  if (position.settled) return { ok: true, trade: { ...trade, key: position.key } };
  // A locked hole can't be sold either, alone or in a parlay (owner 2026-12-29).
  if ((position.legs ?? [position]).some((l) => { const p = poolOfPick(l, odds.pools)?.pool; return p?.locked && !p.done; })) return { ok: false, error: LOCKED };
  if (position.legs) {
    const now = position.legs.map((l) => legNow(l, odds.pools));
    if (now.some((x) => x === null)) return { ok: false, error: NO_PRICE };
    const legs = position.legs.map((l, i) => ({ key: l.key, outcome: l.outcome, chance: now[i]!, price: now[i]! }));
    return { ok: true, trade: { ...trade, key: position.key, legs } };
  }
  const at = poolOfPick(position, odds.pools);
  if (!at) return { ok: false, error: NO_PRICE };
  return { ok: true, trade: { ...trade, key: position.key, chance: at.pool.chances[at.outcome], chances: at.pool.chances } };
}
