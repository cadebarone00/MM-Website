import type { HolePenalties, PlayerRound, PlayerRoundHole, ShotResult } from "./playerRounds.ts";
import { holeStop } from "./stats/hole.ts";

/**
 * Edit my stats after a round is submitted (project_specs.md "Edit my stats after a round is submitted", owner
 * 2026-12-10). Scores stay locked; only putts / fairway / green / penalties change, only on my own round, only a round
 * with a hole-by-hole card. Pure rules; the database re-checks (supabase/player_round_stat_edits.sql).
 */
export type HoleStatsEdit = { putts: number | null; fairway: ShotResult | null; green: ShotResult | null; penalties: HolePenalties | null };

const SHOTS: ReadonlySet<unknown> = new Set(["up", "left", "center", "right", "down"]);

/** Unlock stats shows only for a round with holes to put stats on. */
export const canEditStats = (round: Pick<PlayerRound, "holes">) => round.holes.length > 0;

/** My round's holes with new stats (same order as round.holes). Throws a short message for anything not allowed. */
export function withEditedStats(round: Pick<PlayerRound, "holes">, stats: unknown): PlayerRoundHole[] {
  if (!canEditStats(round)) throw new Error("This round was saved as a total only.");
  if (!Array.isArray(stats) || stats.length !== round.holes.length) throw new Error("Send stats for every hole.");
  return round.holes.map((hole, i) => {
    const raw = stats[i] as Partial<Record<keyof HoleStatsEdit, unknown>> | null;
    if (!raw || typeof raw !== "object") throw new Error(`Hole ${hole.number}: bad stats.`);
    const putts = raw.putts ?? null;
    if (putts !== null && !(Number.isInteger(putts) && (putts as number) >= 0 && (putts as number) <= 10)) throw new Error(`Hole ${hole.number}: putts must be 0–10.`);
    const fairway = raw.fairway ?? null;
    const green = raw.green ?? null;
    if ((fairway !== null && !SHOTS.has(fairway)) || (green !== null && !SHOTS.has(green))) throw new Error(`Hole ${hole.number}: bad fairway or green.`);
    // Impossible numbers are stopped, never corrected (owner 2026-12-30): putts lower than the score; a green ticked hit must fit them.
    const stop = holeStop({ par: hole.par, strokes: hole.strokes, putts: putts as number | null, greenHit: green === null ? null : green === "center" });
    if (stop) throw new Error(`Hole ${hole.number}: ${stop}.`);
    const pen = raw.penalties ?? null;
    if (pen !== null && (typeof pen !== "object" || typeof (pen as HolePenalties).fairway !== "boolean" || typeof (pen as HolePenalties).green !== "boolean")) throw new Error(`Hole ${hole.number}: bad penalties.`);
    const par3 = hole.par === 3; // no fairway on a par 3 (the Scoring page greys it out)
    const penalties = pen ? { fairway: !par3 && (pen as HolePenalties).fairway, green: (pen as HolePenalties).green } : null;
    // Every hole keeps its number, par and strokes exactly; only the stats are new.
    const { penalties: _old, ...kept } = hole;
    void _old;
    return { ...kept, putts: putts as number | null, fairway: par3 ? null : (fairway as ShotResult | null), green: green as ShotResult | null,
      ...(penalties && (penalties.fairway || penalties.green) ? { penalties } : {}) };
  });
}

/** The Scoring page's hole-indexed (0–17) arrays for a saved round, so THE scorecard can show it for a stats edit. */
export type ScorecardStats = { putts: (number | null)[]; fairways: (ShotResult | null)[]; greens: (ShotResult | null)[]; penalties: (HolePenalties | null)[] };
export function statsEditStart(round: Pick<PlayerRound, "holes">): { par: number[]; strokes: (number | null)[]; range: [number, number]; stats: ScorecardStats } {
  const blank = <T,>() => Array.from({ length: 18 }, () => null as T | null);
  const par = Array.from({ length: 18 }, () => 4);
  const strokes = blank<number>();
  const stats: ScorecardStats = { putts: blank(), fairways: blank(), greens: blank(), penalties: blank() };
  for (const h of round.holes) {
    const i = h.number - 1;
    par[i] = h.par; strokes[i] = h.strokes;
    stats.putts[i] = h.putts; stats.fairways[i] = h.fairway; stats.greens[i] = h.green; stats.penalties[i] = h.penalties ?? null;
  }
  const numbers = round.holes.map((h) => h.number);
  const range: [number, number] = numbers.length ? [Math.min(...numbers) - 1, Math.max(...numbers)] : [0, 18];
  return { par, strokes, range, stats };
}

/** What to send back: one entry per saved hole, same order as round.holes. */
export function statsEditBody(round: Pick<PlayerRound, "holes">, stats: ScorecardStats): HoleStatsEdit[] {
  return round.holes.map((h) => {
    const i = h.number - 1;
    return { putts: stats.putts[i] ?? null, fairway: stats.fairways[i] ?? null, green: stats.greens[i] ?? null, penalties: stats.penalties[i] ?? null };
  });
}
