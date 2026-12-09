import { STARTING_COINS, type Book } from "./predictBook";
import { marketPrices, sellValue, type Flow } from "./predictMarket";
import { parlayPrice } from "./predictParlay";
import { poolByKey, type Pool } from "./predictPools";

/**
 * The Predict leaderboard (owner 2026-12-08: "a leaderboard of who has the best PnL of the people in the trip"): each
 * wallet's profit and loss, worked out the way a player's own PnL is on their phone — coins in hand, plus what every open
 * bet would sell for now (a parlay: its payout × each leg's house price now), minus the 1,000 starting coins. Paid-out
 * bets are already in the coins. `models` = the odds model's pools (before betting moves them), `flow` = everyone's bets.
 */
export function walletPnl(book: Book, models: Map<string, Pool>, flow: Flow, b: number): { pnl: number; open: number } {
  let value = 0, open = 0;
  for (const pos of book.positions) {
    if (pos.settled) continue;
    open++;
    if (pos.legs) {
      value += pos.shares * parlayPrice(pos.legs.map((l) => {
        const m = poolByKey(models, l.key);
        return m && l.outcome < m.chances.length ? marketPrices(m.chances, flow[l.key] ?? [], b)[l.outcome] : l.price;
      }));
      continue;
    }
    const m = poolByKey(models, pos.key);
    // A bet whose odds aren't known right now counts at what was paid.
    value += m && pos.outcome < m.chances.length ? sellValue(m.chances, flow[pos.key] ?? [], b, pos.outcome, pos.shares) : pos.paid;
  }
  return { pnl: book.balance + value - STARTING_COINS, open };
}

export interface PnlRow { name: string; pnl: number; open: number; place: number; me: boolean }
/** Best PnL first; ties share a place. */
export function pnlBoard(rows: Omit<PnlRow, "place">[]): PnlRow[] {
  const sorted = [...rows].sort((a, b) => b.pnl - a.pnl || a.name.localeCompare(b.name));
  return sorted.map((r) => ({ ...r, place: 1 + sorted.filter((o) => Math.round(o.pnl) > Math.round(r.pnl)).length }));
}
