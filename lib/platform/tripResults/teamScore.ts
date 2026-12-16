import { countedPerTeam, teamStrokeTotals, type TeamWin, type TeamWinBy } from "../teamWin.ts";
import type { MatchResult, RoundRules } from "./types.ts";

export interface TeamScore {
  by: TeamWinBy;
  /** Points trips: points won so far, projected (live matches by their lead), and points still in play + won. */
  won: [number, number] | null; projected: [number, number] | null; available: number | null;
  /** Strokes trips: each team's total to par (null = nothing yet) and how many scores count per team. */
  strokes: [number | null, number | null] | null; counted: number | null;
}

/**
 * Team points. `matches` may hold a gross and a net result per match ("Both" rounds); only the mode that decides points
 * counts: Gross rounds → gross, Net / Both → net. `counting` = Counting Scores rounds (already worked out, points won
 * when final). Rounds left out of the competition don't count.
 */
export function teamPointsScore(matches: MatchResult[], counting: { round: number; points: [number, number]; final: boolean; available: number }[], rounds: RoundRules[],
  /** Each round's match count from the setup (rounds not played yet too). Left out: the matches that have results. */
  matchCounts?: Record<number, number>): TeamScore {
  const ruleOf = new Map(rounds.map((r) => [r.round, r]));
  const won: [number, number] = [0, 0], projected: [number, number] = [0, 0];
  for (const match of matches) {
    const rule = ruleOf.get(match.round);
    if (!rule?.inCompetition) continue;
    // Gross rounds count gross, Net / Both count net. A net round with no strokes yet only has the gross result: count that.
    const want = rule.scoring === "Gross" ? "gross" : "net";
    const onlyGross = match.mode === "gross" && !matches.some((o) => o.round === match.round && o.index === match.index && o.mode === "net");
    if (match.mode !== want && !onlyGross) continue;
    for (const s of [0, 1] as const) { won[s] += match.points[s]; projected[s] += match.projected[s]; }
  }
  for (const round of counting) {
    if (!ruleOf.get(round.round)?.inCompetition) continue;
    // Still being played: half its points to each team in Projected (like a match with no lead yet).
    for (const s of [0, 1] as const) { won[s] += round.points[s]; projected[s] += round.final ? round.points[s] : round.available / 2; }
  }
  // TO WIN covers the whole trip (every competition round, played or not): matches × points (× 2 Nassau: ½ + ½ + 1); a Counting
  // Scores round pays its points; a round with no matches set yet uses its settings' total (teamPoints.ts roundScoringFrom).
  let available = 0;
  for (const rule of rounds) {
    if (!rule.inCompetition) continue;
    const countingRound = counting.find((c) => c.round === rule.round);
    if (countingRound) { available += countingRound.available; continue; }
    if (rule.format === "Counting Scores") { available += rule.pointsAvailable ?? 1; continue; }
    const count = matchCounts?.[rule.round] ?? new Set(matches.filter((m) => m.round === rule.round).map((m) => m.index)).size;
    const pointsPerMatch = rule.nassau && rule.matchType === "Match Play"
      ? (rule.nassauPoints ?? [rule.pointsPerMatch / 2, rule.pointsPerMatch / 2, rule.pointsPerMatch]).reduce((sum, points) => sum + points, 0)
      : rule.pointsPerMatch;
    available += count > 0 ? count * pointsPerMatch : rule.pointsAvailable ?? 0;
  }
  return { by: "points", won, projected, available, strokes: null, counted: null };
}

/**
 * Team strokes (lower wins). `toPar[round][id]` = the player's to par that round (null = no holes). Strokes / Counting
 * Strokes: each round each team's best `counted` scores added, then across rounds (the server's teamStrokeRounds math).
 * Best Players (Trip): each player's to par over every competition round, each team keeps its best `counted` players;
 * a Not in Contention player can't be counted (only in this mode).
 */
export function teamStrokesScore(win: TeamWin, teams: [string[], string[]], rounds: RoundRules[], toPar: Record<number, Record<string, number | null>>, outOfContention: Set<string>): TeamScore {
  const live = rounds.filter((r) => r.inCompetition);
  const smaller = Math.max(1, Math.min(teams[0].length || teams[1].length, teams[1].length || teams[0].length));
  const counted = win.by === "players" ? Math.max(1, Math.min(win.count, smaller)) : countedPerTeam(win, [teams[0].length, teams[1].length]);
  const best = (scores: number[]) => scores.length ? [...scores].sort((a, b) => a - b).slice(0, counted).reduce((a, b) => a + b, 0) : null;
  let strokes: [number | null, number | null];
  if (win.by === "players") {
    const team = (ids: string[]) => best(ids.filter((id) => !outOfContention.has(id)).flatMap((id) => {
      const entered = live.map((r) => toPar[r.round]?.[id]).filter((x): x is number => x != null);
      return entered.length ? [entered.reduce((a, b) => a + b, 0)] : [];
    }));
    strokes = [team(teams[0]), team(teams[1])];
  } else {
    const team = (ids: string[], round: number) => best(ids.flatMap((id) => { const x = toPar[round]?.[id]; return x == null ? [] : [x]; }));
    strokes = teamStrokeTotals(live.map((r) => ({ result: { teams: [{ toPar: team(teams[0], r.round) }, { toPar: team(teams[1], r.round) }] as never } })));
  }
  return { by: win.by, won: null, projected: null, available: null, strokes, counted };
}
