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

/**
 * The newest price of each bet outcome, keyed "bet_key#outcome" (lastRealPrices in predictBookServer.ts). The rows come
 * newest first, so the first row of each outcome wins. Works for the database function's one row per outcome
 * (supabase/predict_latest_real_prices.sql) and for the old newest-first candle list alike.
 */
export function newestPrices(rows: { bet_key: string; outcome: number; close: number }[]): Map<string, number> {
  const last = new Map<string, number>();
  for (const r of rows) { const id = `${r.bet_key}#${r.outcome}`; if (!last.has(id)) last.set(id, r.close); }
  return last;
}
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

/**
 * The ticker's small chart drawn like the bet page's line chart (owner 2026-12-08: "the lines … don't look like the lines in
 * the charts"): the price at `points` even steps from `since` to `now`, from every saved price of that outcome (not just
 * real changes), each step's last close carried on through quiet stretches, starting at `start`.
 */
export function sparkSteps(rows: { bucket: string; close: number }[], since: number, now: number, start: number, points = 24): number[] {
  const sorted = [...rows].map((r) => ({ t: Date.parse(r.bucket), c: r.close })).sort((a, b) => a.t - b.t);
  const size = Math.max(1, (now - since) / points), out: number[] = [];
  let price = sorted.filter((r) => r.t < since).pop()?.c ?? start, at = 0;
  while (at < sorted.length && sorted[at].t < since) at++;
  for (let i = 0; i < points; i++) {
    const end = since + (i + 1) * size;
    while (at < sorted.length && sorted[at].t < end) price = sorted[at++].c;
    out.push(Math.round(price * 1000) / 1000);
  }
  return out;
}
