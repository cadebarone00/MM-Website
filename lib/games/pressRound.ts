import { scorePressMatch, type PressHole, type PressResult } from "./pressMatch.ts";

/** Scores the contiguous, decided portion of a round in the supplied playing order. */
export function scorePressRound(options: {
  holes: readonly number[];
  scores: readonly (readonly (number | null | undefined)[])[];
  teams: readonly number[];
  decisions: readonly (boolean | PressDecision | undefined)[];
}): { result: PressResult; awaiting: "scores" | "decision" | null; nextHole: number | null } {
  const { holes, scores, teams, decisions } = options;
  if (![2, 4].includes(scores.length) || teams.length !== scores.length ||
      teams.some(t => t !== 0 && t !== 1) || teams.filter(t => t === 0).length !== scores.length / 2 ||
      new Set(holes).size !== holes.length || holes.some(h => !Number.isInteger(h) || h < 0)) {
    throw new Error("Balata Press needs two equal sides and a valid playing order.");
  }
  const entries: PressHole[] = [];
  let awaiting: "scores" | "decision" | null = null;
  let nextHole: number | null = null;
  for (const [position, hole] of holes.entries()) {
    const values = scores.map(row => row[hole]);
    if (values.some(v => v == null)) { awaiting = "scores"; nextHole = hole; break; }
    if (values.some(v => !Number.isInteger(v) || v! < 1)) throw new Error("Invalid hole score.");
    const a = values.filter((_, i) => teams[i] === 0) as number[];
    const b = values.filter((_, i) => teams[i] === 1) as number[];
    const tied = Math.min(...a) === Math.min(...b);
    const last = position === holes.length - 1;
    const raw = decisions[hole];
    const decision = typeof raw === "boolean" ? raw : confirmedPressDecision(raw, values, teams);
    if (!tied && !last && decision === undefined) { awaiting = "decision"; nextHole = hole; break; }
    entries.push({ a, b, press: !tied && !last && decision === true });
  }
  return { result: scorePressMatch(entries, holes.length), awaiting, nextHole };
}
/** A saved decision is bound to the scores and sides seen when it was made. */
export interface PressDecision { press: boolean; scores: number[]; teams: number[] }

/** Returns undefined when an earlier score or team edit requires a fresh decision. */
export function confirmedPressDecision(decision: PressDecision | undefined, scores: readonly (number | null | undefined)[], teams: readonly number[]): boolean | undefined {
  if (!decision || typeof decision.press !== "boolean" || !Array.isArray(decision.scores) || !Array.isArray(decision.teams) ||
      decision.scores.length !== scores.length || decision.teams.length !== teams.length ||
      scores.some((score, i) => score !== decision.scores[i]) || teams.some((side, i) => side !== decision.teams[i])) return undefined;
  return decision.press;
}
