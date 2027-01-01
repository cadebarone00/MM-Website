/**
 * What the Predict settler decides from (owner 2026-12-30, docs/superpowers/specs/2026-12-30-predict-on-the-engine-design.md):
 * real cards and real results only. Never a simulated number: pricing is a forecast, deciding is a fact.
 */

/** One trip round, by Predict's round index. */
export interface SettleRound {
  /** lib/platform/roundState's answer: every player in the round has submitted, or the organizer ended it early. */
  finished: boolean;
  par: number[];
  /** Predict player id → their real gross score per hole in card order (null = no score for that hole). Only players
   *  who PLAYED the round are listed: a sit-out, a withdrawn player or a no show has no card here. */
  cards: Record<string, (number | null)[]>;
}
export interface SettleFacts {
  rounds: SettleRound[];
  /** A net trip: Predict's Low / High Round are net there. This settler only has gross cards, so it leaves those pools alone. */
  net?: boolean;
  /** Predict ids (display names) that more than one player on the trip has: a bet can't tell them apart, so any pool
   *  naming one is left alone (never refunded, never lost). */
  ambiguous?: string[];
}

/**
 * A pool decided from the facts: its outcomes' final chances (1 = won, 0 = lost, a share for a tie), or a refund (the
 * number it was about wasn't fully played). null = not decided here: the round isn't finished, or this settler doesn't
 * cover the bet yet. null is never a guess; the pool simply stays with today's grading.
 */
export type Settled = { chances: number[] } | { refund: true } | null;
