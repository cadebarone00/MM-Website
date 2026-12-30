/**
 * Counting Scores (owner 2026-12-08, project_specs.md "Trips: counting scores team format"): everyone on each team plays,
 * the team's best `count` scores add up, and the lower team total wins the round's points (a tie splits them). Pure:
 * shared by the server (lib/platform/countingScoresServer.ts) and Predict's model.
 */

/** How a Counting Scores round counts (owner 2026-12-16): each player's strokes to par (lowest wins) or Stableford points (most wins). */
export type CountBy = "strokes" | "stableford";
export const countByOf = (settings: { countBy?: unknown } | null | undefined): CountBy => settings?.countBy === "stableford" ? "stableford" : "strokes";
/** `points` = the player's Stableford points so far (Stableford rounds only, else null). */
export interface CountingPlayer { name: string; toPar: number | null; thru: number; counted: boolean; points: number | null }
/** `points` = the team's counted Stableford points (Stableford rounds only, else null); `toPar` = its counted strokes to par (stroke rounds). */
export interface CountingTeam { toPar: number | null; points: number | null; players: CountingPlayer[] }
export interface CountingResult {
  by: CountBy;
  teams: [CountingTeam, CountingTeam];
  /** Every player on both teams has a full card. */
  final: boolean;
  /** Points won (final only; a tie splits them). */
  points: [number, number];
}

/** Stableford points for one hole from the (net) strokes: double bogey or worse 0, bogey 1, par 2, birdie 3, eagle 4… */
export const stablefordPoints = (strokes: number, par: number) => Math.max(0, 2 + par - strokes);

/**
 * `teams`: each team's player names. `holes`: each player's strokes per hole (null = not played). `par`: the course.
 * `received` (net rounds): each player's handicap strokes per hole, taken off before comparing. A player's running score
 * is to par over the holes they've played; the team's score adds its best `count` (all of them when it has fewer).
 */
export function countingResult(input: { teams: [string[], string[]]; holes: Record<string, (number | null)[]>; par: number[]; count: number; points: number; received?: Record<string, number[]>;
  /** Net on a course with no hole handicaps (owner 2026-12-30): each player's whole course handicap, taken off their
   *  stroke total once their card is full. Strokes are never placed on holes without hole handicaps, so a Stableford
   *  round there counts gross. */
  totals?: Record<string, number>;
  /** Stableford (owner 2026-12-16): each player's Stableford points, the team's best `count` added, most points wins. */
  by?: CountBy }): CountingResult {
  const by: CountBy = input.by === "stableford" ? "stableford" : "strokes";
  const holeCount = input.par.length;
  // Both teams count the same number of scores (owner 2026-12-10 trip check: a 4-player team counting 4 against a
  // 3-player team counting 3 compared different numbers of scores): never more than the smaller team has.
  const counted = Math.max(1, Math.min(input.count, ...input.teams.map((t) => t.length).filter((n) => n > 0)));
  const team = (names: string[]): CountingTeam => {
    const players = names.map((name): CountingPlayer => {
      const card = input.holes[name] ?? [];
      let toPar = 0, thru = 0, points = 0;
      for (let h = 0; h < holeCount; h++) {
        const strokes = card[h];
        if (strokes == null) continue;
        const net = strokes - (input.received?.[name]?.[h] ?? 0);
        toPar += net - input.par[h];
        points += stablefordPoints(net, input.par[h]);
        thru++;
      }
      if (thru === holeCount && holeCount > 0 && typeof input.totals?.[name] === "number") toPar -= input.totals[name];
      return { name, toPar: thru ? toPar : null, thru, counted: false, points: by === "stableford" && thru ? points : null };
    });
    // Best scores first (lower to par, or more Stableford points); players who haven't started can't count yet.
    const ranked = by === "stableford"
      ? players.filter((p) => p.points !== null).sort((a, b) => (b.points as number) - (a.points as number))
      : players.filter((p) => p.toPar !== null).sort((a, b) => (a.toPar as number) - (b.toPar as number));
    const counting = ranked.slice(0, Math.min(counted, names.length));
    counting.forEach((p) => { p.counted = true; });
    return { toPar: by === "strokes" && counting.length ? counting.reduce((a, p) => a + (p.toPar as number), 0) : null,
      points: by === "stableford" && counting.length ? counting.reduce((a, p) => a + (p.points as number), 0) : null, players };
  };
  const teams: [CountingTeam, CountingTeam] = [team(input.teams[0]), team(input.teams[1])];
  // A round with no pars (`par` empty) is never final: nothing is worked out without the course (owner 2026-12-30).
  const final = holeCount > 0 && input.teams.every((names) => names.length > 0) && teams.every((t) => t.players.every((p) => p.thru === holeCount));
  let points: [number, number] = [0, 0];
  // Strokes: the lower total wins; Stableford: the higher. A tie splits the points.
  const [a, b] = by === "stableford" ? [teams[0].points, teams[1].points].map((p) => p === null ? null : -p) : [teams[0].toPar, teams[1].toPar];
  if (final && a !== null && b !== null) points = a < b ? [input.points, 0] : a > b ? [0, input.points] : [input.points / 2, input.points / 2];
  return { by, teams, final, points };
}

/** One team's counting total from finished round totals (Predict's simulated rounds): its best `count` added up. */
export function countingTotal(totals: number[], count: number): number {
  return [...totals].sort((a, b) => a - b).slice(0, Math.min(Math.max(1, count), totals.length)).reduce((a, b) => a + b, 0);
}

/**
 * Owner 2026-12-16 rule: strokes and Stableford points can't be added together. When the team comp adds strokes across
 * the trip (won by Total Strokes, Counting Strokes or Best Players), no competition round may count Stableford; rounds
 * played for a point (won by Points) can each count their own way. Returns the note to show, or null when it's fine.
 */
export function stablefordMixError(values: Record<string, unknown>): string | null {
  const winBy = values.teamWinBy;
  if (winBy !== "strokes" && winBy !== "counting" && winBy !== "players") return null;
  const formats = (values.compFormats ?? {}) as Record<string, { format?: string; countBy?: unknown }>;
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const mixed = Object.entries(formats).some(([key, f]) => included[key] !== false && f?.format === "Counting Scores" && f.countBy === "stableford");
  return mixed ? "This trip adds up strokes across rounds, so a round can't count Stableford points. Change how the trip is won to Points to mix Strokes and Stableford rounds." : null;
}
