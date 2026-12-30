/**
 * THE one rule for turning two sides' hole scores into holes won and a lead (owner 2026-12-30, one truth:
 * docs/superpowers/specs/2026-12-30-results-truth-design.md). The trip results engine walks every match with it. Anything
 * else that needs a match hole by hole (imported trips, tourneys, simulators) reaches this same function with its own
 * scores; never write another match-play loop.
 */
const HOLES = 18;

/** One counted hole: `diff` > 0 = side a (match play: +1 won, 0 halved, -1 lost; stroke play: strokes saved); `lead` = side a's lead after it. */
export interface Walk { counted: { hole: number; diff: number; lead: number }[]; lead: number }

/** The hole numbers in the order played: from the start hole round to the hole before it. No / a bad start hole = hole 1. */
export function playOrder(startHole: number | undefined, holes = HOLES): number[] {
  const start = startHole !== undefined && Number.isInteger(startHole) && startHole >= 1 && startHole <= holes ? startHole : 1;
  return Array.from({ length: holes }, (_, i) => (start + i - 1) % holes + 1);
}

/**
 * `a` / `b`: each side's counted score per hole in card order (index 0 = hole 1); null = no score yet.
 * `order`: the holes in the order played. Stops at the first hole either side has no score for.
 * `stroke`: a stroke-play match (the difference in strokes). `closeOut`: stop once the lead is bigger than the holes left
 * (match play without Nassau).
 */
export function walkHoles(a: (number | null)[], b: (number | null)[], order: number[], opts: { stroke: boolean; closeOut: boolean }): Walk {
  const counted: Walk["counted"] = [];
  let lead = 0;
  for (let n = 1; n <= order.length; n++) {
    const hole = order[n - 1], x = a[hole - 1] ?? null, y = b[hole - 1] ?? null;
    if (x === null || y === null) break;
    const diff = opts.stroke ? y - x : x < y ? 1 : x > y ? -1 : 0;
    lead += diff;
    counted.push({ hole, diff, lead });
    if (opts.closeOut && Math.abs(lead) > order.length - n) break;
  }
  return { counted, lead };
}

/**
 * Best ball of a side: the lowest score among its players on each hole, counted only once every player has one.
 * `strokes[i]` = player i's handicap strokes per hole (null / missing = none).
 */
export function bestBall(players: (number | null)[][], strokes?: (number[] | null)[]): (number | null)[] {
  return Array.from({ length: HOLES }, (_, h) => {
    const scores = players.map((p, i) => { const s = p[h] ?? null; return s === null ? null : s - (strokes?.[i]?.[h] ?? 0); });
    return scores.length && scores.every((s): s is number => s !== null) ? Math.min(...(scores as number[])) : null;
  });
}
