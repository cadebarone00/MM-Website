import { calculateHandicapIndex, calculateLowIndex } from "@/lib/handicap/whs";
import type { ProfileHistoryRound } from "@/lib/platform/playerRoundsRows";
import { countingDifferentials, ownBallRounds } from "@/lib/platform/playerRounds";
import { oneDecimal, realEighteen, statsFor, wholePercent } from "@/lib/platform/stats/count";
import { cardFromSavedRound } from "@/lib/platform/stats/readers";

/**
 * Profile → Stats: everything the saved rounds can honestly tell us, worked out in one place so it's easy to test.
 * Hole-by-hole numbers only use holes that recorded them (stats are optional when scoring), and every section says how
 * many rounds / holes it is based on. Nothing is guessed: no data = that section is left out.
 *
 * Old Maroon rounds (source "legacy") only stored hits: a missed fairway / green came through blank, the same as "not
 * recorded". So in a legacy round that recorded at least one hit for that stat, a blank counts as a miss (direction
 * unknown); a legacy round with no hits at all for it is treated as not tracked.
 */

/** One round on the to-par trend: only rounds whose card has every hole's par (9 or 18 holes). */
export interface ScoreTrendPoint { date: string; total: number; course: string; toPar: number; holes: number }
export interface RoundStats {
  rounds: number;
  eighteens: number;
  nines: number;
  average18: number | null;
  /**
   * Handicap-style 18-hole average: every hole capped at double bogey (par + 2) before adding up, so one blow-up hole
   * doesn't drag it. Only 18-hole rounds with a full hole-by-hole card count. (The official WHS cap is net double bogey,
   * which needs hole stroke indexes the rounds don't store.)
   */
  adjustedAverage18: number | null;
  best18: { total: number; course: string; date: string } | null;
  average9: number | null;
  handicapIndex: number | null;
  lowIndex: number | null;
  countingRounds: number;
  /** Last 20 rounds with a full card (9 or 18 holes), oldest first, as strokes to par. */
  trend: ScoreTrendPoint[];
  /** Per 18 holes, from rounds with a hole-by-hole card. `birdies` is exactly birdies; `birdiePct` is birdies or better. */
  scoring: { holes: number; eagles: number; birdies: number; pars: number; bogeys: number; doubles: number;
    /** Share of holes: birdie or better, par or better, double bogey or worse. */
    birdiePct: number; parOrBetterPct: number; doublePct: number } | null;
  /** Average strokes and strokes over par, by hole par. */
  byPar: { par: 3 | 4 | 5; holes: number; average: number; overPar: number }[];
  /** `perRound`: average putts over full 18-hole rounds where every hole has putts (never scaled up from fewer holes); null without one. */
  putting: { holes: number; perRound: number | null; threePuttPct: number; onePuttPct: number } | null;
  /** Miss left / right are shares of the misses whose direction was recorded (null when none were). */
  driving: { holes: number; fairwayPct: number; missLeftPct: number | null; missRightPct: number | null } | null;
  approach: { holes: number; girPct: number } | null;
  /** Par or better after missing the green. */
  scrambling: { chances: number; pct: number } | null;
  courses: { name: string; rounds: number; best: number | null }[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function roundStats(rounds: ProfileHistoryRound[]): RoundStats | null {
  if (!rounds.length) return null;
  // A VIEW only (Stats truth, owner 2026-12-30): every stat below is `statsFor`'s number for this player's saved rounds
  // (their own copies, stat edits included). This file picks them, scales the mix to 18 holes and rounds them for show.
  // Shared-ball rounds (scramble, alternate shot) are left out: that score is the side's, not the player's.
  const newestFirst = ownBallRounds(rounds).sort((a, b) => b.datePlayed.localeCompare(a.datePlayed) || b.id.localeCompare(a.id));
  const cardOf = new Map(newestFirst.map((r) => [r.id, cardFromSavedRound(r, "me")]));
  const stats = statsFor([...cardOf.values()]);
  const counting = countingDifferentials(newestFirst);
  const eighteens = newestFirst.filter((r) => realEighteen(cardOf.get(r.id)!));
  const best = eighteens.reduce<ProfileHistoryRound | null>((low, r) => !low || r.total < low.total ? r : low, null);
  const per18 = (n: number) => round1((n / stats.holes) * 18);
  const share = (part: number, whole: number) => wholePercent(part, whole) ?? 0;

  const byCourse = new Map<string, { rounds: number; best: number | null }>();
  for (const r of newestFirst) {
    const entry = byCourse.get(r.course.name) ?? { rounds: 0, best: null };
    entry.rounds++;
    if (realEighteen(cardOf.get(r.id)!)) entry.best = entry.best === null ? r.total : Math.min(entry.best, r.total);
    byCourse.set(r.course.name, entry);
  }
  const aimed = stats.fairways ? stats.fairways.left + stats.fairways.right : 0;

  return {
    rounds: rounds.length, eighteens: stats.eighteens, nines: newestFirst.filter((r) => r.holesPlayed === 9).length,
    average18: oneDecimal(stats.scoringAvg),
    adjustedAverage18: oneDecimal(stats.scoringAvgCapped),
    best18: best ? { total: best.total, course: best.course.name, date: best.datePlayed } : null,
    average9: oneDecimal(stats.scoringAvg9),
    handicapIndex: calculateHandicapIndex(counting.slice(0, 20)),
    lowIndex: calculateLowIndex([...counting].reverse()),
    countingRounds: counting.length,
    trend: newestFirst.flatMap((r): ScoreTrendPoint[] => {
      const one = statsFor([cardOf.get(r.id)!]);
      if (r.holes.length !== r.holesPlayed || one.holes !== r.holesPlayed) return [];
      return [{ date: r.datePlayed, total: r.total, course: r.course.name, toPar: one.toPar, holes: r.holesPlayed }];
    }).slice(0, 20).reverse(),
    scoring: stats.holes ? { holes: stats.holes, eagles: per18(stats.mix.eagles), birdies: per18(stats.mix.birdies), pars: per18(stats.mix.pars), bogeys: per18(stats.mix.bogeys), doubles: per18(stats.mix.doubles),
      birdiePct: share(stats.birdiesOrBetter, stats.holes), parOrBetterPct: share(stats.parOrBetter, stats.holes), doublePct: share(stats.mix.doubles, stats.holes) } : null,
    byPar: stats.byPar.map((p) => ({ par: p.par, holes: p.holes, average: Math.round((p.strokes / p.holes) * 100) / 100, overPar: Math.round((p.strokes / p.holes - p.par) * 100) / 100 })),
    putting: stats.putts ? { holes: stats.putts.holes, perRound: oneDecimal(stats.putts.perRound), threePuttPct: share(stats.putts.threePutts, stats.putts.holes), onePuttPct: share(stats.putts.onePutts, stats.putts.holes) } : null,
    driving: stats.fairways ? { holes: stats.fairways.holes, fairwayPct: share(stats.fairways.hit, stats.fairways.holes),
      missLeftPct: aimed ? share(stats.fairways.left, aimed) : null, missRightPct: aimed ? share(stats.fairways.right, aimed) : null } : null,
    approach: stats.greens ? { holes: stats.greens.holes, girPct: share(stats.greens.hit, stats.greens.holes) } : null,
    scrambling: stats.scrambling ? { chances: stats.scrambling.chances, pct: share(stats.scrambling.made, stats.scrambling.chances) } : null,
    courses: [...byCourse.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.rounds - a.rounds || (a.best ?? 999) - (b.best ?? 999)).slice(0, 3),
  };
}