import { countingResult } from "../countingScores.ts";
import type { TeamWin } from "../teamWin.ts";
import type { TripRoundScoring } from "../tripScoring.ts";
import { ownStrokes } from "./holes.ts";
import { individualBoard, outOfContention, type IndividualRow } from "./individual.ts";
import { matchResult } from "./matches.ts";
import { isPressFormat } from "../tripPress.ts";
import { teamPointsScore, teamStrokesScore, type TeamScore } from "./teamScore.ts";
import type { MatchResult, Mode, RoundRules, Side } from "./types.ts";

export interface ResultsInput {
  players: string[];
  teams: [string[], string[]] | null;
  rounds: RoundRules[];
  /** Per round, its matches. sideStrokes = shared-ball net strokes per side (worked out by the caller), passed to matchResult. */
  matches: Record<number, { a: string[]; b: string[]; sideStrokes?: [number[], number[]] }[]>;
  scores: Record<number, TripRoundScoring>;
  /** Handicap strokes received per hole: round → player id → 18 numbers. */
  strokes: Record<number, Record<string, number[]>>;
  teamWin: TeamWin;
  individual: "Stroke Play" | "Stableford" | null;
  liveRound: number | null;
}

export interface TripResults {
  matches: MatchResult[];
  /** Team players in no match that round (only rounds that have matches). */
  sitOuts: { round: number; team: Side; ids: string[] }[];
  team: TeamScore | null;
  individual: IndividualRow[];
}

// Balata Press "Both" scores once, net: a Bank / Press choice belongs to one scorecard (spec 2026-12-17).
const modesOf = (rule: RoundRules): Mode[] => rule.scoring === "Gross" ? ["gross"] : rule.scoring === "Net" || isPressFormat(rule.format) ? ["net"] : ["gross", "net"];

export function tripResults(input: ResultsInput): TripResults {
  const { teams, rounds, scores, strokes } = input;
  const matches: MatchResult[] = [];
  const counting: { round: number; points: [number, number]; final: boolean; available: number }[] = [];
  const sitOuts: TripResults["sitOuts"] = [];

  for (const rule of rounds) {
    if (!rule.inCompetition) continue;
    const scoring = scores[rule.round];

    if (rule.format === "Counting Scores") {
      if (!teams || !scoring) continue;
      const holes = Object.fromEntries(teams.flat().map(id => [id, ownStrokes(scoring, id, rule.par.length)]));
      const received = rule.scoring !== "Gross" ? strokes[rule.round] : undefined;
      const result = countingResult({ teams, holes, par: rule.par, count: rule.count ?? 4, points: rule.pointsPerMatch, ...(received ? { received } : {}), ...(rule.countBy ? { by: rule.countBy } : {}) });
      counting.push({ round: rule.round, points: result.points, final: result.final, available: rule.pointsPerMatch });
      continue;
    }

    const roundMatches = input.matches[rule.round] ?? [];
    if (scoring) {
      const modes = modesOf(rule);
      roundMatches.forEach((m, index) => {
        const ids = [...m.a, ...m.b];
        // The group holding every player of the match (its start hole); else any group with one of them.
        const group = scoring.groups.find(g => ids.every(id => g.players.some(p => p.profileId === id)))
          ?? scoring.groups.find(g => g.players.some(p => ids.includes(p.profileId)));
        for (const mode of modes) {
          const r = matchResult({ rules: rule, index, a: m.a, b: m.b, scoring, mode, strokes: strokes[rule.round] ?? null, sideStrokes: m.sideStrokes ?? null, startHole: group?.startHole });
          // Net wasn't possible (not everyone has strokes): it came out gross. Skip it when a gross result is already there.
          if (mode === "net" && r.mode === "gross" && modes.includes("gross")) continue;
          matches.push(r);
        }
      });
    }

    if (teams && roundMatches.length) {
      const inMatch = new Set(roundMatches.flatMap(m => [...m.a, ...m.b]));
      for (const side of [0, 1] as const) {
        const ids = teams[side].filter(id => !inMatch.has(id));
        if (ids.length) sitOuts.push({ round: rule.round, team: side, ids });
      }
    }
  }

  let team: TeamScore | null = null;
  if (teams) {
    if (input.teamWin.by === "points") {
      const matchCounts = Object.fromEntries(rounds.map(rule => [rule.round, (input.matches[rule.round] ?? []).length]));
      team = teamPointsScore(matches, counting, rounds, matchCounts);
    } else {
      const toPar: Record<number, Record<string, number | null>> = {};
      for (const rule of rounds) {
        if (!rule.inCompetition) continue;
        const scoring = scores[rule.round];
        toPar[rule.round] = {};
        const own = Object.fromEntries(teams.flat().map(id => [id, scoring ? ownStrokes(scoring, id, rule.par.length) : []]));
        // Net / Both: net only when every player with a score that round has strokes; else gross for everyone (like matchResult).
        const scored = teams.flat().filter(id => own[id].some(s => s !== null));
        const net = rule.scoring !== "Gross" && scored.every(id => !!strokes[rule.round]?.[id]);
        for (const id of teams.flat()) {
          const received = net ? strokes[rule.round]?.[id] : undefined;
          let total = 0, thru = 0;
          own[id].forEach((s, i) => { if (s !== null) { total += s - rule.par[i] - (received?.[i] ?? 0); thru++; } });
          toPar[rule.round][id] = thru ? total : null;
        }
      }
      team = teamStrokesScore(input.teamWin, teams, rounds, toPar, outOfContention(input.players, rounds, scores));
    }
  }

  const individual = input.individual
    ? individualBoard({ players: input.players, rounds, scores, strokes, kind: input.individual, liveRound: input.liveRound })
    : [];
  return { matches, sitOuts, team, individual };
}
