import type { PlayerRoundHole } from "@/lib/platform/playerRounds";

/**
 * Profile → Stats trend graph (owner 2026-11-30): one point per round, oldest first, for the stat picked. Same stat rules
 * as roundStats (fairways on par 4s and 5s, "center" = hit; scrambling = par or better after missing the green; putts
 * per 18). A round without that stat gives null (the graph skips it). P&L is a running total of game $ (owner only).
 */
export type TrendStat = "score" | "fairways" | "gir" | "putts" | "scrambling" | "par3" | "par4" | "par5" | "pnl";
export const TREND_STATS: { id: TrendStat; label: string }[] = [
  { id: "score", label: "Score" }, { id: "fairways", label: "Fairways %" }, { id: "gir", label: "GIR %" }, { id: "putts", label: "Putts" },
  { id: "scrambling", label: "Scrambling %" }, { id: "par3", label: "Par 3s" }, { id: "par4", label: "Par 4s" }, { id: "par5", label: "Par 5s" }, { id: "pnl", label: "P&L" },
];
export type TrendRound = { id: string; datePlayed: string; course: { name: string }; holes: PlayerRoundHole[]; total: number; holesPlayed: 9 | 18 };
export type TrendMoney = { roundKey: string; datePlayed: string; money: number };
export type TrendPoint = { id: string; date: string; course: string; value: number };

const pct = (n: number, of: number) => Math.round((n / of) * 100);
const avg = (values: number[]) => Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100;

/** One round's value for a stat, or null when the round didn't record it. */
export function roundValue(round: TrendRound, stat: Exclude<TrendStat, "pnl">): number | null {
  const holes = round.holes;
  if (stat === "score") {
    if (!holes.length) return null;
    return holes.reduce((sum, h) => sum + h.strokes - h.par, 0);
  }
  if (stat === "par3" || stat === "par4" || stat === "par5") {
    const par = Number(stat.slice(3));
    const of = holes.filter((h) => h.par === par);
    return of.length ? avg(of.map((h) => h.strokes)) : null;
  }
  if (stat === "fairways") {
    const driven = holes.filter((h) => h.par !== 3 && h.fairway);
    return driven.length ? pct(driven.filter((h) => h.fairway === "center").length, driven.length) : null;
  }
  if (stat === "gir") {
    const approached = holes.filter((h) => h.green);
    return approached.length ? pct(approached.filter((h) => h.green === "center").length, approached.length) : null;
  }
  if (stat === "putts") {
    const putted = holes.filter((h) => h.putts != null);
    return putted.length ? Math.round((putted.reduce((s, h) => s + (h.putts as number), 0) / putted.length) * 18 * 10) / 10 : null;
  }
  const missed = holes.filter((h) => h.green && h.green !== "center");
  return missed.length ? pct(missed.filter((h) => h.strokes <= h.par).length, missed.length) : null;
}

/** The graph's points for the last `count` rounds (null = all), oldest first. P&L counts only rounds with game $. */
export function trendPoints(rounds: TrendRound[], money: TrendMoney[], stat: TrendStat, count: number | null): TrendPoint[] {
  if (stat === "pnl") {
    const sorted = [...money].sort((a, b) => a.datePlayed.localeCompare(b.datePlayed));
    const shown = count ? sorted.slice(-count) : sorted;
    const courseOf = (key: string) => rounds.find((r) => r.id.endsWith(`:${key}`) || r.id === key)?.course.name ?? "";
    let running = 0;
    return shown.map((m) => { running = Math.round((running + m.money) * 100) / 100; return { id: m.roundKey, date: m.datePlayed, course: courseOf(m.roundKey), value: running }; });
  }
  const sorted = [...rounds].sort((a, b) => a.datePlayed.localeCompare(b.datePlayed));
  const shown = count ? sorted.slice(-count) : sorted;
  return shown.flatMap((r) => { const value = roundValue(r, stat); return value === null ? [] : [{ id: r.id, date: r.datePlayed, course: r.course.name, value }]; });
}

/** Total game $ for the last `count` rounds with money (null = all). */
export function pnlTotal(money: TrendMoney[], count: number | null): number {
  const sorted = [...money].sort((a, b) => a.datePlayed.localeCompare(b.datePlayed));
  return Math.round((count ? sorted.slice(-count) : sorted).reduce((sum, m) => sum + m.money, 0) * 100) / 100;
}
