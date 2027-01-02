import { countingResult } from "../countingScores.ts";
import type { TeamWin } from "../teamWin.ts";
import type { TripRoundScoring } from "../tripScoring.ts";
import { ownStrokes } from "./holes.ts";
import { individualBoard, outOfContention, type IndividualRow } from "./individual.ts";
import { matchResult } from "./matches.ts";
import { isPressFormat } from "../tripPress.ts";
import { teamPointsScore, teamStrokesScore, type TeamScore } from "./teamScore.ts";
import { playerRecords, type PlayerRecord } from "./playerPoints.ts";
import { roundRoster, type RoundPart } from "./roster.ts";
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
  /** Withdrawn players (Round Moments Step 5c): the round they withdrew in and what happens to their match that round. */
  withdrawn?: Record<string, Withdrawn>;
  /** Rounds that were played but whose scores could not be read: the answer is then not whole (`complete` false). */
  notLoaded?: number[];
}
export type Withdrawn = { round: number; match: "forfeit" | "nullify" | null };

/** Formats a side can't play one player short (you can't alternate alone): that side forfeits (owner 2026-12-16). */
const NEEDS_FULL_SIDE = new Set(["Alternate Shot", "Chapman"]);

/** A match decided by a withdrawal: winner 0 / 1 takes every point, "half" splits them, null = nullified (no points). */
function decided(r: MatchResult, rule: RoundRules, winner: 0 | 1 | "half" | null, text: string): MatchResult {
  const total = rule.nassau && r.kind === "match" ? (rule.nassauPoints ?? [rule.pointsPerMatch / 2, rule.pointsPerMatch / 2, rule.pointsPerMatch]).reduce((x, y) => x + y, 0) : rule.pointsPerMatch;
  const points: [number, number] = winner === null ? [0, 0] : winner === "half" ? [total / 2, total / 2] : winner === 0 ? [total, 0] : [0, total];
  // The holes that were played stay listed (r.holes); the result is the organizer's choice, not the holes.
  return { ...r, finished: true, points, projected: points, text, lead: winner === 0 ? 1 : winner === 1 ? -1 : 0, decidedBy: winner === null ? "nullified" : "forfeit" };
}

export interface TripResults {
  matches: MatchResult[];
  /** Team players in no match that round (only rounds that have matches). */
  sitOuts: { round: number; team: Side; ids: string[] }[];
  team: TeamScore | null;
  individual: IndividualRow[];
  /** Each player's matches and points earned in the team competition (playerPoints.ts). */
  players: Record<string, PlayerRecord>;
  /** Each loaded round: who is playing, sitting out or withdrawn (roster.ts). */
  roster: Record<number, Record<string, RoundPart>>;
  /**
   * Is this answer whole? Not when a played round couldn't be loaded, or a net round had to be played gross because
   * someone has no strokes. Nothing is hidden because of it; a server caller never puts a not-whole answer over a whole one.
   */
  complete: boolean; incomplete: string[];
}

// Balata Press "Both" scores once, net: a Bank / Press choice belongs to one scorecard (spec 2026-12-17).
const modesOf = (rule: RoundRules): Mode[] => rule.scoring === "Gross" ? ["gross"] : rule.scoring === "Net" || isPressFormat(rule.format) ? ["net"] : ["gross", "net"];

export function tripResults(input: ResultsInput): TripResults {
  const { teams, rounds, scores, strokes } = input;
  const matches: MatchResult[] = [];
  const counting: { round: number; points: [number, number]; final: boolean; available: number }[] = [];
  const sitOuts: TripResults["sitOuts"] = [];
  const incomplete = (input.notLoaded ?? []).map((n) => `round ${n}: scores not loaded`);
  /** A round set to Net or Both that had to be played gross (someone has no strokes): said once per round. */
  const playedGross = (round: number) => { const why = `round ${round}: net not possible, played gross`; if (!incomplete.includes(why)) incomplete.push(why); };

  for (const rule of rounds) {
    if (!rule.inCompetition) continue;
    const scoring = scores[rule.round];

    if (rule.format === "Counting Scores") {
      if (!teams || !scoring) continue;
      const holes = Object.fromEntries(teams.flat().map(id => [id, ownStrokes(scoring, id, rule.par.length)]));
      const received = rule.scoring !== "Gross" ? strokes[rule.round] : undefined;
      if (rule.scoring !== "Gross" && !received) playedGross(rule.round);
      const result = countingResult({ teams, holes, par: rule.par, count: rule.count ?? 4, points: rule.pointsPerMatch, ...(received ? { received } : {}), ...(rule.countBy ? { by: rule.countBy } : {}) });
      counting.push({ round: rule.round, points: result.points, final: result.final, available: rule.pointsPerMatch });
      continue;
    }

    const roundMatches = input.matches[rule.round] ?? [];
    if (scoring) {
      const modes = modesOf(rule);
      const wd = input.withdrawn ?? {};
      roundMatches.forEach((m, index) => {
        // Round Moments Step 5c: withdrawn players. Before their WD round: normal. Their WD round with a match choice:
        // Forfeit / Nullify. After it (or that round with no choice): they're off the side; an empty side, or an
        // Alternate Shot / Chapman side one short, forfeits.
        const gone = (id: string) => !!wd[id] && (rule.round > wd[id].round || (rule.round === wd[id].round && !wd[id].match));
        const choice = (side: string[]) => side.map((id) => wd[id]).find((w) => w && w.round === rule.round && w.match)?.match ?? null;
        const a = m.a.filter((id) => !gone(id)), b = m.b.filter((id) => !gone(id));
        const short = (now: string[], was: string[]) => now.length === 0 || (NEEDS_FULL_SIDE.has(rule.format) && now.length < was.length);
        const [aOut, bOut] = [short(a, m.a), short(b, m.b)];
        const [aChoice, bChoice] = [choice(m.a), choice(m.b)];
        const settle = (r: MatchResult): MatchResult => {
          if (aChoice === "nullify" || bChoice === "nullify") return decided(r, rule, null, "Nullified");
          const aLoses = aChoice === "forfeit" || aOut, bLoses = bChoice === "forfeit" || bOut;
          if (aLoses && bLoses) return decided(r, rule, "half", "Halved");
          if (aLoses) return decided(r, rule, 1, "Forfeit");
          if (bLoses) return decided(r, rule, 0, "Forfeit");
          return r;
        };
        const ids = [...m.a, ...m.b];
        // The group holding every player of the match (its start hole); else any group with one of them.
        const group = scoring.groups.find(g => ids.every(id => g.players.some(p => p.profileId === id)))
          ?? scoring.groups.find(g => g.players.some(p => ids.includes(p.profileId)));
        for (const mode of modes) {
          const r = settle(matchResult({ rules: rule, index, a: a.length ? a : m.a, b: b.length ? b : m.b, scoring, mode, strokes: strokes[rule.round] ?? null, sideStrokes: m.sideStrokes ?? null, startHole: group?.startHole }));
          // Net wasn't possible (not everyone has strokes): it came out gross. Skip it when a gross result is already there.
          if (mode === "net" && r.mode === "gross") playedGross(rule.round);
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
        if (rule.scoring !== "Gross" && !net && scoring) playedGross(rule.round);
        for (const id of teams.flat()) {
          const received = net ? strokes[rule.round]?.[id] : undefined;
          let total = 0, thru = 0;
          own[id].forEach((s, i) => { if (s !== null) { total += s - rule.par[i] - (received?.[i] ?? 0); thru++; } });
          toPar[rule.round][id] = thru ? total : null;
        }
      }
      team = teamStrokesScore(input.teamWin, teams, rounds, toPar, outOfContention(input.players, rounds, scores),
        Object.fromEntries(Object.entries(input.withdrawn ?? {}).map(([id, w]) => [id, w.round])));
    }
  }

  const individual = input.individual
    ? individualBoard({ players: input.players, rounds, scores, strokes, kind: input.individual, liveRound: input.liveRound, withdrawn: new Set(Object.keys(input.withdrawn ?? {})) })
    : [];
  return { matches, sitOuts, team, individual, players: playerRecords(matches, rounds, input.withdrawn), roster: roundRoster(input.players, scores, input.withdrawn),
    complete: incomplete.length === 0, incomplete };
}
