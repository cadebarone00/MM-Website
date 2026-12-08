/**
 * Biggest Movers maths (owner 2026-12-07), pure so it can be tested: lib/platform/predictBookServer.ts loadMovers reads the
 * trip's candles and passes them here.
 */
export interface Mover { key: string; outcome: number; from: number; to: number }
/** A price saved because of a real change (a score, a round, the server's own odds) carries this tiny volume: it rounds to 0 coins on the chart. */
export const REAL_MOVE = 1e-6;
/** How far back Biggest Movers looks for real changes (a day: covers today from midnight). */
export const MOVER_WINDOW_MS = 24 * 60 * 60_000;

export type CandleRow = { bet_key: string; outcome: number; bucket: string; open: number; close: number; volume: number | null };
/** Biggest Movers from a trip's candles (oldest first); pure, for tests. See loadMovers. */
export function moversFrom(candles: CandleRow[], now: number): Mover[] {
  const cutoff = now - MOVER_WINDOW_MS;
  const byOutcome = new Map<string, { key: string; outcome: number; rows: { t: number; open: number; close: number; real: boolean }[] }>();
  for (const r of candles) {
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
    if (Math.abs(to - from) >= 0.005) movers.push({ key, outcome, from, to });
  }
  return movers.sort((a, b) => Math.abs(b.to - b.from) - Math.abs(a.to - a.from));
}
