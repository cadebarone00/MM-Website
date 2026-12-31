import type { SettleFacts, Settled } from "./facts.ts";
import { parsePoolKey } from "./keys.ts";

/**
 * The Predict settler: what a FINISHED pool pays, read from real cards (owner 2026-12-30). Never from the simulation.
 *
 * Owner rules it follows:
 * - A bet on a number that wasn't fully played is refunded (a player who sat out, withdrew or was a no show has no card;
 *   a round ended early leaves holes without a score).
 * - A bet about the field (Low Round) is decided among the players who played all of it.
 * - Not finished, or not covered here = null: the pool stays as it is. Never a guess.
 *
 * Conventions kept from today's grading so an ordinary round settles exactly as before (crossCheck.test.ts proves it):
 * a tie for a field bet gives each tied player an equal share.
 */
export function settlePool(pool: { key: string; outcomes: string[]; ids?: string[] }, facts: SettleFacts): Settled {
  const key = parsePoolKey(pool.key);
  if (!key) return null;
  const round = facts.rounds[key.round];
  if (!round || !round.finished || round.par.length !== 18) return null; // only 18-hole rounds are covered
  const unclear = new Set(facts.ambiguous ?? []);
  const sum = (holes: (number | null)[], from: number, to: number): number | null => {
    let total = 0;
    for (let i = from; i < to; i++) { const s = holes[i] ?? null; if (s === null) return null; total += s; }
    return total;
  };

  if (key.kind === "playerLine") {
    if (unclear.has(key.id)) return null; // two players share that name: left to today's grading
    const card = round.cards[key.id];
    const [from, to] = key.bet === "frontNine" ? [0, 9] : key.bet === "backNine" ? [9, 18] : [0, 18];
    const score = card ? sum(card, from, to) : null;
    if (score === null || score === key.line) return { refund: true };
    return { chances: score > key.line ? [1, 0] : [0, 1] }; // outcomes: [over, under]
  }

  // Low / High Round: who each outcome is comes from the pool's ids.
  if (!pool.ids || pool.ids.length !== pool.outcomes.length) return null;
  // A net trip's Low / High Round are net (predictBets.ts takes each player's strokes off); these are gross cards.
  if (facts.net || pool.ids.some((id) => unclear.has(id))) return null;
  const totals = pool.ids.map((id) => { const card = round.cards[id]; return card ? sum(card, 0, 18) : null; });
  const played = totals.filter((t): t is number => t !== null);
  if (!played.length) return { refund: true };
  const best = key.bet === "lowRoundToday" ? Math.min(...played) : Math.max(...played);
  const winners = totals.filter((t) => t === best).length;
  return { chances: totals.map((t) => (t === best ? 1 / winners : 0)) };
}
