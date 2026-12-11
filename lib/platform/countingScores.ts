/**
 * Counting Scores (owner 2026-12-08, project_specs.md "Trips: counting scores team format"): everyone on each team plays,
 * the team's best `count` scores add up, and the lower team total wins the round's points (a tie splits them). Pure:
 * shared by the server (lib/platform/countingScoresServer.ts) and Predict's model.
 */

export interface CountingPlayer { name: string; toPar: number | null; thru: number; counted: boolean }
export interface CountingTeam { toPar: number | null; players: CountingPlayer[] }
export interface CountingResult {
  teams: [CountingTeam, CountingTeam];
  /** Every player on both teams has a full card. */
  final: boolean;
  /** Points won (final only; a tie splits them). */
  points: [number, number];
}

/**
 * `teams`: each team's player names. `holes`: each player's strokes per hole (null = not played). `par`: the course.
 * `received` (net rounds): each player's handicap strokes per hole, taken off before comparing. A player's running score
 * is to par over the holes they've played; the team's score adds its best `count` (all of them when it has fewer).
 */
export function countingResult(input: { teams: [string[], string[]]; holes: Record<string, (number | null)[]>; par: number[]; count: number; points: number; received?: Record<string, number[]> }): CountingResult {
  const holeCount = input.par.length;
  // Both teams count the same number of scores (owner 2026-12-10 trip check: a 4-player team counting 4 against a
  // 3-player team counting 3 compared different numbers of scores): never more than the smaller team has.
  const counted = Math.max(1, Math.min(input.count, ...input.teams.map((t) => t.length).filter((n) => n > 0)));
  const team = (names: string[]): CountingTeam => {
    const players = names.map((name): CountingPlayer => {
      const card = input.holes[name] ?? [];
      let toPar = 0, thru = 0;
      for (let h = 0; h < holeCount; h++) {
        const strokes = card[h];
        if (strokes == null) continue;
        toPar += strokes - (input.received?.[name]?.[h] ?? 0) - input.par[h];
        thru++;
      }
      return { name, toPar: thru ? toPar : null, thru, counted: false };
    });
    // Best scores first (lower to par); players who haven't started can't count yet.
    const ranked = players.filter((p) => p.toPar !== null).sort((a, b) => (a.toPar as number) - (b.toPar as number));
    const counting = ranked.slice(0, Math.min(counted, names.length));
    counting.forEach((p) => { p.counted = true; });
    return { toPar: counting.length ? counting.reduce((a, p) => a + (p.toPar as number), 0) : null, players };
  };
  const teams: [CountingTeam, CountingTeam] = [team(input.teams[0]), team(input.teams[1])];
  const final = input.teams.every((names) => names.length > 0) && teams.every((t) => t.players.every((p) => p.thru === holeCount));
  let points: [number, number] = [0, 0];
  if (final && teams[0].toPar !== null && teams[1].toPar !== null) {
    const [a, b] = [teams[0].toPar, teams[1].toPar];
    points = a < b ? [input.points, 0] : a > b ? [0, input.points] : [input.points / 2, input.points / 2];
  }
  return { teams, final, points };
}

/** One team's counting total from finished round totals (Predict's simulated rounds): its best `count` added up. */
export function countingTotal(totals: number[], count: number): number {
  return [...totals].sort((a, b) => a - b).slice(0, Math.min(Math.max(1, count), totals.length)).reduce((a, b) => a + b, 0);
}
