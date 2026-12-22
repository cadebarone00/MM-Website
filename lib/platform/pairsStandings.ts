/**
 * Pairs competitions (owner 2026-12-08, project_specs.md "Trips: Pairs competitions with a pairs leaderboard"). Pure:
 * the server works the standings out from saved scores (pairsStandingsServer.ts); the app shows them.
 *   - match: each round a pair plays another pair (chosen in Match Selection → Matchups), hole by hole; win 1, halve ½.
 *   - score: each pair's score every round, whatever the format, added up (to par).
 * A pair's score on a hole is its better score there (best ball); in a shared-ball round both enter the team's one
 * score, so it's that. Net rounds take each player's handicap strokes off first.
 */

export type PairsMode = "match" | "score";

/**
 * How a Pairs trip competes (owner 2026-12-21: Settings → Competition → Scoring is the one switch): "Points per match"
 * → match play, "Total strokes" → score. Trips saved before that switch existed keep their old `pairsMode`.
 */
export function pairsModeOf(values: Record<string, unknown> | null | undefined): PairsMode {
  if (values && values.teamWinBy !== undefined && values.teamWinBy !== null) return values.teamWinBy === "points" ? "match" : "score";
  return values?.pairsMode === "score" ? "score" : "match";
}
export interface PairsRoundInput {
  number: number; par: number[];
  /** Each player's strokes per hole (null = not played), by name. */
  holes: Record<string, (number | null)[]>;
  /** Net rounds: each player's handicap strokes per hole, by name. */
  received?: Record<string, number[]>;
  /** Match mode: the round's matchups, as pair indexes. */
  matches: [number, number][];
}
export type PairMatchResult = "won" | "lost" | "halved" | null;
export interface PairRoundLine { round: number; toPar: number | null; thru: number; vs: number | null; result: PairMatchResult; status: string | null }
export interface PairRow {
  pair: number; names: string[]; place: number | null;
  points: number; won: number; lost: number; halved: number;
  toPar: number | null; today: number | null; thru: number | null;
  rounds: PairRoundLine[];
}

/** The pair's score on each hole: its better (net) score; null where neither has played it. */
export function pairHoles(names: string[], round: PairsRoundInput): (number | null)[] {
  return round.par.map((_, h) => {
    const scores = names.flatMap((n) => { const s = round.holes[n]?.[h]; return s == null ? [] : [s - (round.received?.[n]?.[h] ?? 0)]; });
    return scores.length ? Math.min(...scores) : null;
  });
}

/** One match between two pairs' hole scores: the lead (pair A up), holes compared, and whether it's over. */
export function matchStanding(a: (number | null)[], b: (number | null)[]): { lead: number; compared: number; final: boolean; status: string } {
  let lead = 0, compared = 0;
  for (let h = 0; h < a.length; h++) {
    if (a[h] == null || b[h] == null) continue;
    compared++;
    lead += (a[h] as number) < (b[h] as number) ? 1 : (a[h] as number) > (b[h] as number) ? -1 : 0;
  }
  const left = a.length - compared, final = compared === a.length || Math.abs(lead) > left;
  const status = !compared ? "Not started" : final
    ? lead === 0 ? "Halved" : left ? `${Math.abs(lead)}&${left}` : `${Math.abs(lead)} UP`
    : `${lead === 0 ? "AS" : `${Math.abs(lead)} UP`} thru ${compared}`;
  return { lead, compared, final, status };
}

const toParOf = (scores: (number | null)[], par: number[]) => {
  let toPar = 0, thru = 0;
  scores.forEach((s, h) => { if (s != null) { toPar += s - par[h]; thru++; } });
  return { toPar: thru ? toPar : null, thru };
};

export function pairsStandings(input: { pairs: string[][]; rounds: PairsRoundInput[]; mode: PairsMode }): PairRow[] {
  const rows: PairRow[] = input.pairs.map((names, pair) => ({ pair, names, place: null, points: 0, won: 0, lost: 0, halved: 0, toPar: null, today: null, thru: null, rounds: [] }));
  const rounds = [...input.rounds].sort((a, b) => a.number - b.number);
  for (const round of rounds) {
    const holes = input.pairs.map((names) => pairHoles(names, round));
    const opponent = new Map<number, number>();
    for (const [a, b] of round.matches) { opponent.set(a, b); opponent.set(b, a); }
    rows.forEach((row) => {
      const mine = toParOf(holes[row.pair], round.par);
      const vs = opponent.get(row.pair) ?? null;
      let result: PairMatchResult = null, status: string | null = null;
      if (input.mode === "match" && vs !== null) {
        const m = matchStanding(holes[row.pair], holes[vs]);
        status = m.status;
        if (m.final && m.compared) {
          result = m.lead > 0 ? "won" : m.lead < 0 ? "lost" : "halved";
          if (result === "won") { row.won++; row.points += 1; } else if (result === "lost") row.lost++; else { row.halved++; row.points += 0.5; }
        }
      }
      row.rounds.push({ round: round.number, toPar: mine.toPar, thru: mine.thru, vs, result, status });
      if (mine.toPar !== null) { row.toPar = (row.toPar ?? 0) + mine.toPar; row.today = mine.toPar; row.thru = mine.thru; }
    });
  }
  // Best first; ties share a place. Match: most points (then wins). Score: lowest to par (no score yet: last).
  const key = (r: PairRow) => input.mode === "match" ? -(r.points * 1000 + r.won) : r.toPar ?? Number.POSITIVE_INFINITY;
  const sorted = [...rows].sort((a, b) => key(a) - key(b) || a.pair - b.pair);
  for (const row of sorted) {
    const scored = input.mode === "match" ? row.won + row.lost + row.halved > 0 : row.toPar !== null;
    row.place = scored ? 1 + sorted.filter((o) => key(o) < key(row)).length : null;
  }
  return sorted;
}

/** "Cam & Cade" */
export const pairName = (names: string[]) => names.join(" & ");
