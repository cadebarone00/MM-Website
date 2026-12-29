import type { HolePenalties, ShotResult } from "@/lib/platform/playerRounds";
import type { HoleInput } from "@/lib/platform/roundGames";
import type { MyStats } from "./useRoundScoring.ts";

/**
 * Submit Hole (owner 2026-12-29): what I tap on a hole stays on my screen (a draft) until I press Submit Hole. Every
 * hole starts at par, so an untouched hole submits par.
 */
export type HoleStats = { putts: number | null; fairway: ShotResult | null; green: ShotResult | null; penalties: HolePenalties | null };
export type HoleDraft = { strokes?: Record<string, number>; stats?: HoleStats; pick?: HoleInput };
export type HoleSubmission = { strokes: Record<string, number>; changed: string[]; stats: MyStats; statsChanged: boolean };

/** One hole's saved stats. */
export const holeStatsOf = (stats: MyStats, hole: number): HoleStats =>
  ({ putts: stats.putts[hole] ?? null, fairway: stats.fairways[hole] ?? null, green: stats.greens[hole] ?? null, penalties: stats.penalties[hole] ?? null });

/** My stats with one hole replaced. */
export function withHoleStats(stats: MyStats, hole: number, next: HoleStats): MyStats {
  const put = <T,>(list: (T | null)[], value: T | null) => list.map((old, h) => (h === hole ? value : old));
  return { putts: put(stats.putts, next.putts), fairways: put(stats.fairways, next.fairway), greens: put(stats.greens, next.green), penalties: put(stats.penalties, next.penalties) };
}

/** What Submit Hole saves: each person's number (my change, else the saved score, else par) and who it is new for. */
export function holeToSubmit(people: { key: string; strokes: (number | null)[] }[], hole: number, par: number, draft: HoleDraft | undefined, myStats: MyStats): HoleSubmission {
  const strokes: Record<string, number> = {};
  const changed: string[] = [];
  for (const person of people) {
    const saved = person.strokes[hole] ?? null;
    const value = draft?.strokes?.[person.key] ?? saved ?? par;
    strokes[person.key] = value;
    if (value !== saved) changed.push(person.key);
  }
  return { strokes, changed, stats: draft?.stats ? withHoleStats(myStats, hole, draft.stats) : myStats, statsChanged: !!draft?.stats };
}

/** The bottom button on a hole: Finish Round on the last hole of play, Submit Hole on every other. */
export const holeButton = (order: number[], hole: number): "Finish Round" | "Submit Hole" => (hole === order[order.length - 1] ? "Finish Round" : "Submit Hole");
