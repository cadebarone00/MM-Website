import { COMPARE_METRICS } from "./compareMetrics.ts";
import type { RoundStats } from "./roundStats.ts";

/**
 * Profile → someone's Compare button → Head to Head (owner 2026-12-02): every stat two golfers can be compared on,
 * mine next to theirs. `better` says whose number wins: green for that side, red for the other; "even" or a missing
 * number colours neither.
 */
export interface HeadToHeadRow { key: string; label: string; mine: string; theirs: string; better: "mine" | "theirs" | "even" | null }

type Metric = { key: string; label: string; lowerIsBetter?: boolean; value: (s: RoundStats) => number | null; show: (n: number) => string };

const pct = (n: number) => `${n}%`;
const one = (n: number) => n.toFixed(1);
/** Profile's handicap sign: better than scratch "+", worse "-" (same as signedHandicap in mobile/src/lib/profileUi.ts). */
const handicap = (n: number) => { const r = Math.round(n * 10) / 10; return r === 0 ? "0.0" : r < 0 ? `+${Math.abs(r).toFixed(1)}` : `-${r.toFixed(1)}`; };

const METRICS: Metric[] = [
  { key: "handicap", label: "Handicap", lowerIsBetter: true, value: (s) => s.handicapIndex, show: handicap },
  { key: "average", label: "Scoring Avg.", lowerIsBetter: true, value: (s) => s.average18, show: one },
  { key: "low", label: "Low Score", lowerIsBetter: true, value: (s) => s.best18?.total ?? null, show: String },
  { key: "putts", label: "Putts / Round", lowerIsBetter: true, value: (s) => s.putting?.perRound ?? null, show: one },
  ...COMPARE_METRICS.map((m) => ({ ...m, show: pct })),
  ...([3, 4, 5] as const).map((par) => ({ key: `par${par}`, label: `Par ${par} Avg.`, lowerIsBetter: true, value: (s: RoundStats) => s.byPar.find((b) => b.par === par)?.average ?? null, show: (n: number) => n.toFixed(2) })),
];

export function headToHead(mine: RoundStats | null, theirs: RoundStats | null): HeadToHeadRow[] {
  return METRICS.map((m): HeadToHeadRow => {
    const a = mine ? m.value(mine) : null, b = theirs ? m.value(theirs) : null;
    const better: HeadToHeadRow["better"] = a === null || b === null ? null : a === b ? "even" : (m.lowerIsBetter ? a < b : a > b) ? "mine" : "theirs";
    return { key: m.key, label: m.label, mine: a === null ? "—" : m.show(a), theirs: b === null ? "—" : m.show(b), better };
  }).filter((row) => row.mine !== "—" || row.theirs !== "—");
}
