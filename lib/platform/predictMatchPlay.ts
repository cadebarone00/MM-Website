import { OUTCOMES, profileMean, seeded, shifted, type PlayerModel } from "./predictModel";

/**
 * Golf Trip → Predict: what's different about playing a match (owner 2026-12-29, project_specs.md "Predict: closer matches,
 * and past points count for Points Earned"). Scores, totals and their swings are untouched. Pure, so tests load it.
 */

/**
 * Matches come out closer than the players' scores say: in the 2025 and 2026 replays the average margin was 2.4 holes, the
 * model said 3.2. So in a match only this much of the players' skill gap counts.
 */
export const MATCH_GAP_KEPT = 0.5;
/** A player's usual strokes over par per hole; `received` = their handicap strokes in a net match (the gap is after them). */
export function matchSkill(model: PlayerModel, received?: number[]): number {
  const usual = (4 * profileMean(model.byPar[3]) + 10 * profileMean(model.byPar[4]) + 4 * profileMean(model.byPar[5])) / 18;
  return usual - (received?.length ? received.reduce((a, b) => a + b, 0) / received.length : 0);
}
/** Strokes per hole to add to each player of one match, so MATCH_GAP_KEPT of the gap between them is left. */
export function matchShifts(skills: number[]): number[] {
  const average = skills.reduce((a, b) => a + b, 0) / (skills.length || 1);
  return skills.map((x) => (1 - MATCH_GAP_KEPT) * (average - x));
}
type ParOdds = Record<3 | 4 | 5, number[]>;
/** A player's odds of each hole outcome (added up) before and after their match shift. */
export interface MatchMove { before: ParOdds; after: ParOdds }
export function matchMove(model: PlayerModel, shift: number): MatchMove | null {
  if (Math.abs(shift) < 1e-9) return null;
  const sums = (m: PlayerModel): ParOdds => { const add = (d: number[]) => { let a = 0; return d.map((x) => (a += x)); }; return { 3: add(m.byPar[3]), 4: add(m.byPar[4]), 5: add(m.byPar[5]) }; };
  return { before: sums(model), after: sums(shifted(model, shift)) };
}
/**
 * One pretend round's holes as they count in the match. Each hole keeps its luck: a hole better than 80% of theirs becomes
 * the one better than 80% on the shifted odds, so no extra swing is added. Holes really played stay as they are.
 */
export function matchHoles(holes: number[], par: number[], move: MatchMove | null, played: (number | null)[] | undefined, rand: () => number): number[] {
  if (!move) return holes;
  return holes.map((x, h) => {
    const u = rand();
    if (played?.[h] != null) return x;
    const kind = Math.min(5, Math.max(3, par[h])) as 3 | 4 | 5, from = move.before[kind], to = move.after[kind];
    const at = Math.min(OUTCOMES.length - 1, Math.max(0, x - par[h] - OUTCOMES[0])), low = at ? from[at - 1] : 0;
    const luck = low + u * (from[at] - low);
    let next = 0; while (next < to.length - 1 && luck > to[next]) next++;
    return Math.max(1, x + next - at);
  });
}

/**
 * Past points (owner 2026-12-29: "people can score worse on average but still score more points for their team"): how many
 * more of the points a player won in past Maroon Masters matches than the odds expected from scores alone, per match.
 * Made by scripts/replay-past-matches.ts (fourball and singles, 2025 and 2026); run it again after each trip.
 */
export const PAST_POINTS: Record<string, { won: number; expected: number; matches: number }> = {
  "cade-barone": { won: 6, expected: 6.6, matches: 10 },
  "cam-latto": { won: 7, expected: 4.7, matches: 10 },
  "collin-ross": { won: 6, expected: 5.1, matches: 10 },
  "dalton-spriggs": { won: 2.5, expected: 3.7, matches: 10 },
  "drew-weisser": { won: 5.5, expected: 4.2, matches: 10 },
  "hugo-moebel": { won: 2, expected: 3.5, matches: 6 },
  "jackson-collins": { won: 2, expected: 2.5, matches: 6 },
  "kyle-schnabel": { won: 2.5, expected: 3.4, matches: 6 },
  "luke-sherrell": { won: 6.5, expected: 4.8, matches: 10 },
  "nate-wojciechowski": { won: 5, expected: 4.9, matches: 10 },
  "pete-peabody": { won: 0.5, expected: 2.7, matches: 6 },
  "peyton-vos": { won: 3, expected: 2.4, matches: 4 },
  "quez-currier": { won: 3.5, expected: 3.4, matches: 6 },
};
/** Luck is most of it in a few matches: this many matches count as much as "no edge" (11 matches keep about a quarter). */
export const PAST_POINTS_PRIOR = 30;
/** Off (owner 2026-12-29): in a fairer test it didn't predict better (error 0.209 with it, 0.206 without). Test again after the 2027 trip. */
export const PAST_POINTS_ON = false;
export function pointsEdge(playerSlug: string | null | undefined, on = PAST_POINTS_ON): number {
  if (!on) return 0;
  const past = playerSlug && Object.hasOwn(PAST_POINTS, playerSlug) ? PAST_POINTS[playerSlug] : null;
  return past ? (past.won - past.expected) / (past.matches + PAST_POINTS_PRIOR) : 0;
}
/**
 * A pretend match's result for the Points Earned bets only (1 = left wins, 0.5 = halved, 0 = right wins): moved `edge`
 * toward a side on average by giving that side the match now and then, so points stay whole and ties still happen.
 * `open` = the share of it still to play, `u` = the match's random number.
 */
export function pointsSwing(edge: number, open: number, u: number): 0 | 1 | null {
  return u < Math.min(0.5, 2 * Math.abs(edge) * open) ? (edge > 0 ? 1 : 0) : null;
}
/** The share of a match's holes (`from` to `to`) not played yet by everyone; 0 once it's decided, holes left or not. */
export function openShare(holes: Record<number, number[]>, left: number[], right: number[], played: ((number | null)[] | undefined)[], from: number, to: number, received: number[][] | null): number {
  let lead = 0, open = 0;
  for (let h = from; h < to; h++) {
    if (played.some((list) => list?.[h] == null)) { open++; continue; }
    const best = (side: number[]) => Math.min(...side.map((p) => holes[p][h] - (received ? received[p][h] : 0)));
    lead += Math.sign(best(right) - best(left));
  }
  return Math.abs(lead) > open ? 0 : open / (to - from);
}
export const matchRandom = (seed: number, player: number) => seeded(seed * 6151 + (player + 1) * 15485863);
