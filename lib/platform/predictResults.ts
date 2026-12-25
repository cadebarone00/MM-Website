import type { Book, Position } from "./predictBook";
import { poolByKey, splitNoKey, type Pool } from "./predictPools";

/**
 * Predict notifications, round 2, Part 3 (owner 2026-12-21, project_specs.md "Predict notifications, round 2" #10–#13,
 * #18, #19): the rules for how picks turned out. Pure, so tests load it; the server spots newly decided pools when it works
 * the odds out again (lib/notifications/predictResultsServer.ts) and sends Biggest Winner of the Day right then, once the
 * day's last round is settled (lib/notifications/predictDayWinnerServer.ts; owner 2026-12-24: not on a timer). Payouts themselves still happen on the phone (TripPredict.tsx settle).
 * Singles only (owner call): parlays and sold bets get none of these.
 */
export type Result = "won" | "lost" | "push";

/** Rounding slack (prices are 0–1). */
const EPS = 1e-9;

/** The phone's rule exactly (TripPredict.tsx settle): the pool is done; chance 1 → won, 0 → lost, else push. */
export function resultOf(pools: Map<string, Pool>, key: string, outcome: number): Result | null {
  const m = poolByKey(pools, key);
  if (!m?.done || outcome >= m.chances.length) return null;
  const chance = m.chances[outcome];
  return chance > 1 - EPS ? "won" : chance < EPS ? "lost" : "push";
}

/**
 * What a decided pool is claimed as. A Head To Head "today" / "day" pool keeps the same key every round / day (the pair
 * and spread only), so its claim carries the round (`@r<n>`) / day (`@d<n>`) it was decided for; every other key is
 * already unique. `h2h` = the trip's Head To Head market (null = none).
 */
export function decidedId(key: string, h2h: { round: number; scoreRound?: number; day?: number } | null | undefined): string {
  if (h2h && key.startsWith("headToHead:today:")) return `${key}@r${h2h.scoreRound ?? h2h.round}`;
  if (h2h && key.startsWith("headToHead:day:") && h2h.day !== undefined) return `${key}@d${h2h.day}`;
  return key;
}
/** The pool key back from a decided claim (drops a Head To Head round / day). */
export const decidedPoolKey = (id: string) => (id.startsWith("headToHead:") ? id.replace(/@[rd]\d+$/, "") : id);

/** The keys of decided pools not seen decided before (`known` = already claimed, so a pool that flips back stays known). */
export const newlyDecided = (pools: Pool[], known: Set<string>, idOf: (key: string) => string = (key) => key): string[] =>
  pools.filter((p) => p.done && !known.has(idOf(p.key))).map((p) => p.key);

export type DecidedItem = { position: Position; result: Result; profit: number; price: number };
/**
 * One wallet's singles (no parlay legs, not sold) on the `decided` pools (a "No" pick by its base pool), with how they
 * turned out: profit = won shares − paid, lost −paid, push 0; price = what was paid a contract.
 */
export function decidedFor(book: Book, decided: Set<string>, pools: Map<string, Pool>): DecidedItem[] {
  if (!decided.size) return [];
  return book.positions.flatMap((position) => {
    if (position.legs || position.settled?.sold || !(position.shares > 0)) return [];
    const no = splitNoKey(position.key);
    if (!decided.has(position.key) && !(no && decided.has(no.base))) return [];
    // Already paid by the phone: the result it was paid (a key reused round after round reads today's pool otherwise).
    const paidOut = position.settled ? position.settled.pays : null;
    const result: Result | null = paidOut !== null
      ? paidOut >= position.shares - 1e-6 ? "won" : paidOut <= 1e-9 ? "lost" : "push"
      : resultOf(pools, position.key, position.outcome);
    if (!result) return [];
    const profit = result === "won" ? position.shares - position.paid : result === "lost" ? -position.paid : 0;
    return [{ position, result, profit, price: position.paid / position.shares }];
  });
}

const fmt = (coins: number) => Math.round(coins).toLocaleString("en-US");
const signed = (coins: number) => (Math.round(coins) < 0 ? `−${fmt(-coins)}` : `+${fmt(coins)}`);

/** #10 Bet Settled's words: one bet on its own, several as one message (net coins with their sign, the first 3 picks). */
export function settledMessage(items: { pick: string; result: Result; profit: number; paid: number }[]): { title: string; body: string } {
  if (items.length === 1) {
    const [i] = items;
    const title = i.result === "won" ? `Won! ${signed(i.profit)}` : i.result === "lost" ? `Lost ${fmt(i.paid)}` : `Push: ${fmt(i.paid)} back`;
    return { title, body: i.pick };
  }
  const shown = items.slice(0, 3).map((i) => i.pick).join(", ");
  const body = items.length > 3 ? `${shown} +${items.length - 3} more` : shown;
  // Only pushes: the coins came back, never "+0".
  const net = items.every((i) => i.result === "push") ? `${fmt(items.reduce((s, i) => s + i.paid, 0))} back` : signed(items.reduce((s, i) => s + i.profit, 0));
  return { title: `${items.length} bets settled: ${net}`, body };
}

/** #11 Bad Beat: lost after being 90%+ at some point today (`dayHigh` = the outcome's highest price in the last 12 hours). */
export const badBeat = (result: Result, dayHigh: number | null) => result === "lost" && dayHigh !== null && dayHigh >= 0.9 - EPS;

/** #19 Called It: bought at 10% or less and won 300+ coins. */
export const calledIt = (price: number, result: Result, profit: number) => result === "won" && price <= 0.1 + EPS && Math.round(profit) >= 300;

/** Wins in a row, newest first by `at`, until a loss; pushes neither break nor add. */
export function winStreak(results: { result: Result; at: number }[]): number {
  let streak = 0;
  for (const r of [...results].sort((a, b) => b.at - a.at)) {
    if (r.result === "lost") break;
    if (r.result === "won") streak++;
  }
  return streak;
}

/** #18 Hot Hand: 5, then 10, wins in a row — the highest level crossed going from `before` to `after`. */
export function hotHandLevel(before: number, after: number): 5 | 10 | null {
  for (const level of [10, 5] as const) if (before < level && level <= after) return level;
  return null;
}

/** Places by pnl, best first (1 = top); ties keep the order of `order`. */
function ranks(rows: { id: string; pnl: number }[], order: string[]): Map<string, number> {
  const at = new Map(order.map((id, i) => [id, i]));
  const sorted = [...rows].sort((a, b) => b.pnl - a.pnl || (at.get(a.id) ?? 0) - (at.get(b.id) ?? 0));
  return new Map(sorted.map((r, i) => [r.id, i + 1]));
}

/**
 * #13 Leaderboard Change: everyone in the top 3 before who is lower now, with the nearest person above them now who was
 * below them before (`rank` = their place now). Nobody like that (someone above simply dropped) → no pass.
 */
export function passes(before: { id: string; pnl: number }[], after: { id: string; pnl: number }[]): { passed: string; by: string; rank: number }[] {
  const order = before.map((r) => r.id);
  const was = ranks(before, order), now = ranks(after.filter((r) => was.has(r.id)), order);
  const out: { passed: string; by: string; rank: number }[] = [];
  for (const id of order) {
    const rb = was.get(id)!, ra = now.get(id);
    if (rb > 3 || ra === undefined || ra <= rb) continue;
    const by = [...now].filter(([q, r]) => r < ra && (was.get(q) ?? 0) > rb).sort((x, y) => y[1] - x[1])[0];
    if (by) out.push({ passed: id, by: by[0], rank: ra });
  }
  return out;
}

/** #12 Biggest Winner of the Day: the biggest profit today, only when it's above 0. */
export function dayWinner(rows: { profileId: string; profit: number }[]): { profileId: string; profit: number } | null {
  const best = rows.reduce<{ profileId: string; profit: number } | null>((top, r) => (!top || r.profit > top.profit ? r : top), null);
  return best && Math.round(best.profit) > 0 ? best : null;
}

/**
 * Biggest Winner of the Day sends when the day settles (owner 2026-12-24: "Not on a timer"): every round dated today is
 * finished the way Predict counts it (`done` = roundsDone, by round index; `todays` = today's round numbers). One round
 * today or two, same rule. No round today, or a card still short: not settled.
 */
export const daySettled = (done: boolean[], todays: number[]): boolean => todays.length > 0 && todays.every((n) => done[n - 1] === true);

/** Milliseconds since midnight on a trip-local clock ("YYYY-MM-DDTHH:mm"): "today's" bets are the ones decided since then. */
export const msSinceMidnight = (local: string): number => (Number(local.slice(11, 13)) * 60 + Number(local.slice(14, 16))) * 60_000;
