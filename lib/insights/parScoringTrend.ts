import type { ProfileHistoryRound } from "../platform/playerRoundsRows";

/** Running career strokes per recorded hole, weighted by the number of holes played. */
export function parScoringTrends(rounds: ProfileHistoryRound[]) {
  const totals = { 3: { strokes: 0, holes: 0 }, 4: { strokes: 0, holes: 0 }, 5: { strokes: 0, holes: 0 } };
  const trends: Record<3 | 4 | 5, { date: string; value: number }[]> = { 3: [], 4: [], 5: [] };
  const ordered = [...rounds].sort((a, b) => a.datePlayed.localeCompare(b.datePlayed) || a.id.localeCompare(b.id));
  for (const round of ordered) {
    const touched = new Set<3 | 4 | 5>();
    for (const hole of round.holes) {
      if ((hole.par !== 3 && hole.par !== 4 && hole.par !== 5) || !Number.isFinite(hole.strokes) || hole.strokes <= 0) continue;
      const par = hole.par;
      totals[par].strokes += hole.strokes;
      totals[par].holes++;
      touched.add(par);
    }
    for (const par of touched) trends[par].push({ date: round.datePlayed, value: totals[par].strokes / totals[par].holes });
  }
  return trends;
}
