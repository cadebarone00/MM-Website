import { countedPerTeam, teamStrokeTotals, type TeamWin, type TeamWinBy } from "../teamWin.ts";
import type { MatchResult, RoundRules } from "./types.ts";

export interface TeamScore {
  by: TeamWinBy;
  /** Points trips: points won so far, projected (live matches by their lead), and points still in play + won. */
  won: [number, number] | null; projected: [number, number] | null; available: number | null;
  /** Strokes trips: each team's total to par (null = nothing yet) and how many scores count per team. */
  strokes: [number | null, number | null] | null; counted: number | null;
  /** Points trips: each competition round that has a result, in round order (they add up to `won` / `projected`). Strokes trips: none. */
  byRound: { round: number; won: [number, number]; projected: [number, number] }[];
  /** Points trips: the points a team needs to win outright (half of what's available plus a half) and to keep the title on a tie (half). */
  toWin: number | null; retain: number | null;
  /** Points trips (owner 2027-01-01): a competition round has no groups and no matches yet, so `available` (and TO WIN)
   *  is only a guess. Boards show TO WIN blank while this is true. */
  pending?: boolean;
}

/**
 * The results that decide points. `matches` may hold a gross and a net result per match ("Both" rounds): Gross rounds count
 * gross, Net / Both count net; a net round with no strokes yet only has the gross result, so that one counts. Rounds left
 * out of the competition never count. THE one place this is decided: team points, player points and records all ask here.
 */
export function decidingMatches(matches: MatchResult[], rounds: RoundRules[]): MatchResult[] {
  const ruleOf = new Map(rounds.map((r) => [r.round, r]));
  return matches.filter((match) => {
    const rule = ruleOf.get(match.round);
    if (!rule?.inCompetition) return false;
    const want = rule.scoring === "Gross" ? "gross" : "net";
    const onlyGross = match.mode === "gross" && !matches.some((o) => o.round === match.round && o.index === match.index && o.mode === "net");
    return match.mode === want || onlyGross;
  });
}

/** One day's team points (the Golf tab's "TODAY"): the points won in those rounds. null = none of them has a result yet. */
export function dayPoints(team: TeamScore, rounds: number[]): [number, number] | null {
  const day = team.byRound.filter((r) => rounds.includes(r.round));
  return day.length ? [day.reduce((sum, r) => sum + r.won[0], 0), day.reduce((sum, r) => sum + r.won[1], 0)] : null;
}

/**
 * Team points, from the results that decide them (decidingMatches). `counting` = Counting Scores rounds (already worked
 * out, points won when final). Rounds left out of the competition don't count.
 */
export function teamPointsScore(matches: MatchResult[], counting: { round: number; points: [number, number]; final: boolean; available: number }[], rounds: RoundRules[],
  /** Each round's match count from the setup (rounds not played yet too). Left out: the matches that have results. */
  matchCounts?: Record<number, number>): TeamScore {
  const ruleOf = new Map(rounds.map((r) => [r.round, r]));
  const won: [number, number] = [0, 0], projected: [number, number] = [0, 0];
  const perRound = new Map<number, { round: number; won: [number, number]; projected: [number, number] }>();
  const add = (round: number, w: [number, number], p: [number, number]) => {
    const at = perRound.get(round) ?? { round, won: [0, 0] as [number, number], projected: [0, 0] as [number, number] };
    for (const s of [0, 1] as const) { won[s] += w[s]; projected[s] += p[s]; at.won[s] += w[s]; at.projected[s] += p[s]; }
    perRound.set(round, at);
  };
  for (const match of decidingMatches(matches, rounds)) add(match.round, match.points, match.projected);
  for (const round of counting) {
    if (!ruleOf.get(round.round)?.inCompetition) continue;
    // Still being played: half its points to each team in Projected (like a match with no lead yet).
    add(round.round, round.points, round.final ? round.points : [round.available / 2, round.available / 2]);
  }
  // TO WIN covers the whole trip (every competition round, played or not): matches × points (× 2 Nassau: ½ + ½ + 1); a Counting
  // Scores round pays its points; a round with no matches set yet uses its settings' total (teamPoints.ts roundScoringFrom).
  let available = 0, pending = false;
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
    if (count === 0 && rule.groupsSet === false) pending = true;
  }
  return { by: "points", won, projected, available, strokes: null, counted: null,
    byRound: [...perRound.values()].sort((x, y) => x.round - y.round), toWin: available / 2 + 0.5, retain: available / 2, ...(pending ? { pending: true } : {}) };
}

/**
 * Team strokes (lower wins). `toPar[round][id]` = the player's to par that round (null = no holes). Strokes / Counting
 * Strokes: each round each team's best `counted` scores added, then across rounds (the server's teamStrokeRounds math).
 * Best Players (Trip): each player's to par over every competition round, each team keeps its best `counted` players;
 * a Not in Contention player can't be counted (only in this mode).
 */
export function teamStrokesScore(win: TeamWin, teams: [string[], string[]], rounds: RoundRules[], toPar: Record<number, Record<string, number | null>>, outOfContention: Set<string>,
  /** Withdrawn players (owner 2027-01-02): player id → the round they withdrew in. From that round on they are out, and
   *  both teams count the same number of scores as the smaller team can post (the same rule as before a withdrawal). */
  withdrawnFrom: Record<string, number> = {}): TeamScore {
  const live = rounds.filter((r) => r.inCompetition);
  const inRound = (ids: string[], round: number) => ids.filter((id) => !(withdrawnFrom[id] !== undefined && withdrawnFrom[id] <= round));
  /** How many scores each team counts in a round: no more than the smaller team can post that round. */
  const countedIn = (round: number) => countedPerTeam(win, [inRound(teams[0], round).length, inRound(teams[1], round).length]);
  const best = (scores: number[], counted: number) => scores.length ? [...scores].sort((a, b) => a - b).slice(0, counted).reduce((a, b) => a + b, 0) : null;
  let strokes: [number | null, number | null], counted: number;
  if (win.by === "players") {
    // Best players over the trip: a withdrawn player is out of contention (they miss rounds), so count the players left.
    const inIt = (ids: string[]) => ids.filter((id) => !outOfContention.has(id));
    const smaller = Math.max(1, Math.min(inIt(teams[0]).length || inIt(teams[1]).length, inIt(teams[1]).length || inIt(teams[0]).length));
    counted = Math.max(1, Math.min(win.count, smaller));
    const team = (ids: string[]) => best(inIt(ids).flatMap((id) => {
      const entered = live.map((r) => toPar[r.round]?.[id]).filter((x): x is number => x != null);
      return entered.length ? [entered.reduce((a, b) => a + b, 0)] : [];
    }), counted);
    strokes = [team(teams[0]), team(teams[1])];
  } else {
    const team = (ids: string[], round: number) => best(inRound(ids, round).flatMap((id) => { const x = toPar[round]?.[id]; return x == null ? [] : [x]; }), countedIn(round));
    strokes = teamStrokeTotals(live.map((r) => ({ result: { teams: [{ toPar: team(teams[0], r.round) }, { toPar: team(teams[1], r.round) }] as never } })));
    // What the board says it counts ("Best 4"): the rounds still to play, i.e. the latest round's count.
    counted = live.length ? countedIn(live[live.length - 1].round) : countedPerTeam(win, [teams[0].length, teams[1].length]);
  }
  return { by: win.by, won: null, projected: null, available: null, strokes, counted, byRound: [], toWin: null, retain: null };
}
