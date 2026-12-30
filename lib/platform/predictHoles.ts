import { seeded } from "./predictModel";

/**
 * Golf Trip → Predict, Hole Bets (owner 2026-12-29, project_specs.md "Predict: two new bets"): which holes a round offers,
 * when a player's bets on a hole lock, and how a hole's fairway, green or score turned out. Pure, so tests load it.
 *
 * Pool keys: `holeBets:<round>:<hole>:fw:<player>` (Hit | Miss the fairway), `…:gr:<player>` (Hit | Miss the green in
 * regulation), `…:sc:<player>:<line>` (over | under on the score). `<round>` is 0-based, `<hole>` is 1–18.
 */
export type HoleShot = "fw" | "gr";
/** A player's scorecard for a round beyond the scores: what they tapped (1 hit, 0 miss, null not tapped) and where it stands. */
export interface PlayerCard { fairways: (0 | 1 | null)[]; greens: (0 | 1 | null)[]; putts: (number | null)[];
  /** The hole they tee off on (1–18). */ start: number; /** Their round has started. */ started: boolean; /** Submitted (or its day is long gone): blanks stay blank. */ closed: boolean }

export const FAIRWAY_HOLES = 3;
/** A player's bets on a hole lock once they have a score on any of this many holes played before it. */
export const LOCK_HOLES = 3;

/** The round's fairway bet holes, low to high: hole 1 (unless it's a par 3; owner 2026-12-29) and 3 random other par 4s / 5s, always the same ones for the same trip, round and pars. */
export function drawFairwayHoles(tripId: string, roundNumber: number, par: number[]): number[] {
  let h = 2166136261;
  for (const c of `${tripId}:${roundNumber}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const rand = seeded(h), order = par.map((_, i) => i + 1);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const random = order.filter((hole) => hole !== 1 && par[hole - 1] > 3).slice(0, FAIRWAY_HOLES);
  return [...(par[0] > 3 ? [1] : []), ...random].sort((a, b) => a - b);
}

/**
 * Locked: a score on the hole, on any of the 3 holes played before it, or on a later one, in the order they play (a back
 * nine or shotgun start wraps around). Their first hole of the day locks when their round starts. Hole 1 has no 3-hole wait
 * (owner 2026-12-29): on a later start it stays open until the hole right before it is in.
 */
export function holeLocked(hole: number, strokes: (number | null | undefined)[], start = 1, started = false, count = 18): boolean {
  const place = (h: number) => (h - start + count) % count, at = place(hole);
  if (at === 0 && started) return true;
  return strokes.some((s, i) => s != null && place(i + 1) >= at - (hole === 1 ? 1 : LOCK_HOLES));
}

/** How a shot turned out: 1 hit, 0 miss, 0.5 = never entered or no such bet on this hole any more (coins back), null = not known yet. */
export function shotResult(shot: HoleShot, par: number, counts: boolean, tapped: 0 | 1 | null | undefined, strokes: number | null | undefined, closed: boolean): 0 | 1 | 0.5 | null {
  if (!counts || (shot === "fw") === (par === 3)) return 0.5;
  if (tapped != null && (strokes != null || closed)) return tapped;
  return closed ? 0.5 : null;
}

/** The pools with today's locks: every Hole Bets pool whose player's card (`cardOf`) says it's closed by now. */
export function withLocks<P extends { locked?: boolean }>(pools: Map<string, P>, cardOf: (round: number, player: string) => { strokes: (number | null)[]; start: number; started: boolean; closed: boolean } | null): Map<string, P> {
  return new Map([...pools].map(([key, pool]) => {
    const at = pool.locked ? null : holeKeyParts(key), card = at && cardOf(at.round, at.player);
    return [key, at && card && (card.closed || holeLocked(at.hole, card.strokes, card.start, card.started)) ? { ...pool, locked: true } : pool];
  }));
}

/** The parts of a Hole Bets key, or null when it isn't one. */
export function holeKeyParts(key: string): { round: number; hole: number; type: HoleShot | "sc"; player: string } | null {
  const m = key.match(/^holeBets:(\d+):(\d+):(fw|gr):(.+)$/) ?? key.match(/^holeBets:(\d+):(\d+):(sc):(.+):\d+(?:\.\d+)?$/);
  return m ? { round: Number(m[1]), hole: Number(m[2]), type: m[3] as HoleShot | "sc", player: m[4] } : null;
}
