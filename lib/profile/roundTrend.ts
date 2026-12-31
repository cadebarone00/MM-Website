import { ownBallRounds, type PlayerRoundHole } from "@/lib/platform/playerRounds";
import { oneDecimal, statsFor, wholePercent } from "@/lib/platform/stats/count";
import { cardFromSavedRound } from "@/lib/platform/stats/readers";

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
export type TrendRound = { id: string; datePlayed: string; course: { name: string }; holes: PlayerRoundHole[]; total: number; holesPlayed: 9 | 18; format?: string; /** Where it came from (old Maroon rounds read their blanks as misses). */ source?: string };
export type TrendMoney = { roundKey: string; datePlayed: string; money: number };
export type TrendPoint = { id: string; date: string; course: string; value: number };

/**
 * One round's value for a stat, or null when the round didn't record it. A VIEW only (Stats truth, owner 2026-12-30):
 * the number is `statsFor`'s for that one round. Putts is the round's own putts, a full 18 with every hole's putts in;
 * it is never scaled up from fewer holes.
 */
export function roundValue(round: TrendRound, stat: Exclude<TrendStat, "pnl">): number | null {
  const stats = statsFor([cardFromSavedRound({ source: "personal", ...round }, "me")]);
  if (stat === "score") return stats.holes ? stats.toPar : null;
  if (stat === "par3" || stat === "par4" || stat === "par5") {
    const of = stats.byPar.find((p) => p.par === Number(stat.slice(3)));
    return of ? Math.round((of.strokes / of.holes) * 100) / 100 : null;
  }
  if (stat === "fairways") return stats.fairways ? wholePercent(stats.fairways.hit, stats.fairways.holes) : null;
  if (stat === "gir") return stats.greens ? wholePercent(stats.greens.hit, stats.greens.holes) : null;
  if (stat === "putts") return oneDecimal(stats.putts?.perRound ?? null);
  return stats.scrambling ? wholePercent(stats.scrambling.made, stats.scrambling.chances) : null;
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
  const sorted = ownBallRounds(rounds).sort((a, b) => a.datePlayed.localeCompare(b.datePlayed));
  const shown = count ? sorted.slice(-count) : sorted;
  return shown.flatMap((r) => { const value = roundValue(r, stat); return value === null ? [] : [{ id: r.id, date: r.datePlayed, course: r.course.name, value }]; });
}

/** Total game $ for the last `count` rounds with money (null = all). */
export function pnlTotal(money: TrendMoney[], count: number | null): number {
  const sorted = [...money].sort((a, b) => a.datePlayed.localeCompare(b.datePlayed));
  return Math.round((count ? sorted.slice(-count) : sorted).reduce((sum, m) => sum + m.money, 0) * 100) / 100;
}

/** Stats where a lower number is the better one (to par, putts, strokes on a par). */
export const LOWER_IS_BETTER = new Set<TrendStat>(["score", "putts", "par3", "par4", "par5"]);

/**
 * Profile → Stats trend: the best and worst number over the points shown (owner 2026-12-02). P&L points are a running
 * total, so its best / worst are single rounds' money (the step from the point before). Null with no points.
 */
export function trendBestWorst(points: TrendPoint[], stat: TrendStat): { best: number; worst: number } | null {
  if (!points.length) return null;
  const values = stat === "pnl" ? points.map((p, i) => Math.round((p.value - (i ? points[i - 1].value : 0)) * 100) / 100) : points.map((p) => p.value);
  const hi = Math.max(...values), lo = Math.min(...values);
  return LOWER_IS_BETTER.has(stat) ? { best: lo, worst: hi } : { best: hi, worst: lo };
}

/**
 * The y axis: three labels (top, middle, bottom) for the graph's range. Whole numbers, except Par 3/4/5 averages (one
 * decimal) (owner 2026-12-02). Each label sits at its own value, so a rounded middle is still drawn in the right place.
 */
export function trendAxis(points: TrendPoint[], stat: TrendStat): number[] {
  if (!points.length) return [];
  const values = points.map((p) => p.value);
  const hi = Math.max(...values), lo = Math.min(...values);
  const decimals = stat === "par3" || stat === "par4" || stat === "par5";
  const r = (n: number) => (decimals ? Math.round(n * 10) / 10 : Math.round(n));
  return [...new Set(hi === lo ? [r(hi)] : [r(hi), r((hi + lo) / 2), r(lo)])];
}
