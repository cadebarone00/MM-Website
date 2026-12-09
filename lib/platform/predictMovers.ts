/**
 * Biggest Movers maths (owner 2026-12-07), pure so it can be tested: lib/platform/predictBookServer.ts loadMovers reads the
 * trip's candles and passes them here.
 */
/** `spark` (owner 2026-12-08, the ticker's small chart): the price through the window, oldest first, at most 24 points. */
export interface Mover { key: string; outcome: number; from: number; to: number; spark?: number[] }
/** A price saved because of a real change (a score, a round, the server's own odds) carries this tiny volume: it rounds to 0 coins on the chart. */
export const REAL_MOVE = 1e-6;
/** The marker the server saves when the odds model itself changes (its price = the version ÷ 100): movers start over then. */
export const MODEL_KEY = "__model__";
/** How far back Biggest Movers looks for real changes (a day: covers today from midnight). */
export const MOVER_WINDOW_MS = 24 * 60 * 60_000;

export type CandleRow = { bet_key: string; outcome: number; bucket: string; open: number; close: number; volume: number | null };
/** Biggest Movers from a trip's candles (oldest first); pure, for tests. See loadMovers. */
export function moversFrom(candles: CandleRow[], now: number, resetAt = 0): Mover[] {
  // A model update (resetAt) starts the window over: its one-time price shift isn't a move.
  const cutoff = Math.max(now - MOVER_WINDOW_MS, resetAt);
  const byOutcome = new Map<string, { key: string; outcome: number; rows: { t: number; open: number; close: number; real: boolean }[] }>();
  for (const r of candles) {
    if (r.bet_key === MODEL_KEY) continue;
    const id = `${r.bet_key}#${r.outcome}`;
    const entry = byOutcome.get(id) ?? byOutcome.set(id, { key: r.bet_key, outcome: r.outcome, rows: [] }).get(id)!;
    entry.rows.push({ t: Date.parse(r.bucket), open: r.open, close: r.close, real: (r.volume ?? 0) > 0 });
  }
  const movers: Mover[] = [];
  for (const { key, outcome, rows } of byOutcome.values()) {
    const first = rows.findIndex((r) => r.real && r.t >= cutoff);
    if (first < 0) continue;
    // The candle opens at the price before the change (the server saves it first) and closes at the latest.
    const from = rows[first].open, to = rows[rows.length - 1].close;
    // A tenth of a cent or more (owner 2026-12-07: five movers on every tab); the biggest still come first.
    if (Math.abs(to - from) >= 0.001) movers.push({ key, outcome, from, to, spark: sparkOf([from, ...rows.slice(first).map((r) => r.close)]) });
  }
  return movers.sort((a, b) => Math.abs(b.to - b.from) - Math.abs(a.to - a.from));
}

/** At most `points` prices, evenly picked, always keeping the first and the last. */
export function sparkOf(prices: number[], points = 24): number[] {
  if (prices.length <= points) return prices.map((p) => Math.round(p * 1000) / 1000);
  return Array.from({ length: points }, (_, i) => Math.round(prices[Math.round(i * (prices.length - 1) / (points - 1))] * 1000) / 1000);
}
