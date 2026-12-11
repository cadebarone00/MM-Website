import { nineTotal } from "./roundBoard";
import { thruAndToPar } from "./roundScoring";

/** Only played-range entries contribute; blank holes stay blank rather than becoming par. */
export function scorecardOverview(strokes: (number | null)[], par: number[], range: [number, number]) {
  const holes = Array.from({ length: range[1] - range[0] }, (_, i) => range[0] + i);
  return { ...thruAndToPar(strokes, par, range), total: nineTotal(holes, strokes), holes: holes.length };
}

type ShotStat = "up" | "left" | "center" | "right" | "down" | null | undefined;
export type StatTotals = { putts: number | null; fairways: { hit: number; of: number }; greens: { hit: number; of: number }; penalties: number };

/**
 * The Card's round summary of my stats (owner 2026-12-10): totals that add up as stats go in, not hole by hole. Putts =
 * sum of entered putts (null when none yet); fairways / greens = hits of the holes with an answer (no fairway on par 3s);
 * penalties = every penalty tap (a hole can have a fairway and a green one).
 */
export function statTotals(stats: { putts: (number | null)[]; fairways: ShotStat[]; greens: ShotStat[]; penalties: ({ fairway: boolean; green: boolean } | null)[] }, par: number[], range: [number, number]): StatTotals {
  const holes = Array.from({ length: range[1] - range[0] }, (_, i) => range[0] + i);
  const putts = holes.map((h) => stats.putts[h]).filter((p): p is number => typeof p === "number");
  const fairwayHoles = holes.filter((h) => par[h] !== 3 && stats.fairways[h] != null);
  const greenHoles = holes.filter((h) => stats.greens[h] != null);
  return {
    putts: putts.length ? putts.reduce((t, p) => t + p, 0) : null,
    fairways: { hit: fairwayHoles.filter((h) => stats.fairways[h] === "center").length, of: fairwayHoles.length },
    greens: { hit: greenHoles.filter((h) => stats.greens[h] === "center").length, of: greenHoles.length },
    penalties: holes.reduce((t, h) => t + (stats.penalties[h]?.fairway ? 1 : 0) + (stats.penalties[h]?.green ? 1 : 0), 0),
  };
}

/** FWY / GIR on the Card (owner 2026-12-10): a whole-number percent of the holes answered; "—" before any. */
export const statPercent = (part: { hit: number; of: number }) => part.of ? `${Math.round((part.hit / part.of) * 100)}%` : "—";
