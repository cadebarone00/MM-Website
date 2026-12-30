import type { HolePenalties, ShotResult } from "@/lib/platform/playerRounds";
import type { HoleInput } from "@/lib/platform/roundGames";
import type { MyStats } from "./useRoundScoring.ts";
import { holeStop } from "@/lib/platform/stats/hole";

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

/**
 * An impossible hole stops Submit Hole (owner 2026-12-30, Stats truth): the words to show, or null when the hole is fine.
 * Putts must be lower than the score ("Score & Putts are not possible"); a green ticked as hit must fit the score and
 * putts ("Green & Putts are not possible"). Pass `par` and `green` only when the round tracks greens and the par is real.
 * The rules themselves live in lib/platform/stats/hole.ts. Never corrected quietly.
 */
export const puttsStop = (strokes: number, putts: number | null, par: number | null = null, green: ShotResult | null = null): string | null =>
  holeStop({ par, strokes, putts, greenHit: green === null ? null : green === "center" });

/** The bottom button on a hole: Round Summary on the last hole of play (it saves the hole, then opens the summary), Submit Hole on every other. */
export const holeButton = (order: number[], hole: number): "Round Summary" | "Submit Hole" => (hole === order[order.length - 1] ? "Round Summary" : "Submit Hole");

/**
 * Holes I went past without finishing (owner 2026-12-29): a hole that is missing something (a score, or a stat the round
 * asks for) AND has a later hole, in playing order, with a score in. Holes I haven't reached yet are never flagged.
 */
export function skippedHoles(order: number[], scored: (hole: number) => boolean, complete: (hole: number) => boolean): number[] {
  let furthest = -1;
  order.forEach((hole, at) => { if (scored(hole)) furthest = at; });
  return order.slice(0, Math.max(0, furthest)).filter((hole) => !complete(hole));
}

/**
 * The Round Summary's "Hole 4, 7" line: the holes not completed among the ones I went past and the one I am on (`on`, or
 * the furthest hole with a score if that is later). Holes still to come are never listed.
 */
export function holesToFinish(order: number[], scored: (hole: number) => boolean, complete: (hole: number) => boolean, on: number): number[] {
  let reached = order.indexOf(on);
  order.forEach((hole, at) => { if (scored(hole) && at > reached) reached = at; });
  return order.slice(0, reached + 1).filter((hole) => !complete(hole));
}
