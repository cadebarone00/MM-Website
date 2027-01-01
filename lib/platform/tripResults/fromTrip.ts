import type { SavedGolfTrip } from "../golfTripCreate.ts";
import type { TripSetupSnapshot } from "../savedTripSetup.ts";
import type { TripRoundScoring } from "../tripScoring.ts";
import type { BoardNetInputs } from "../boardTripMatches.ts";
import { memberPlaceIds } from "../predictFromSaved.ts";
import { tripRoundMatches } from "../tripRoundMatches.ts";
import { tripSchedule } from "../tripScheduleView.ts";
import { tripTeeSheet } from "../tripTeeSheet.ts";
import { countOf, defaultRoundComp, isCountingScores, roundPointsAvailable, type RoundCompSettings } from "../roundCompetition.ts";
import { countByOf } from "../countingScores.ts";
import { courseHandicap, strokesReceived } from "../roundGames.ts";
import { roundInputs } from "../roundInputs/roundInputs.ts";
import { selectionTeamsFrom } from "../matchSelectionSetup.ts";
import { teamWinOf } from "../teamWin.ts";
import { indiRoundCounts, indiRoundState } from "../indiRounds.ts";
import type { ResultsInput } from "./index.ts";
import { DEFAULT_PAR, SHARED_BALL_FORMATS, type RoundRules } from "./types.ts";

/**
 * Reads a saved golf trip's setup (formats, rounds in/out of the competition, tee matches, teams) and its scores into the
 * engine's input. The only place that knows how a trip is stored. `net` = each round's course numbers + handicaps (JSON-safe).
 */
export function resultsInputFromTrip(trip: SavedGolfTrip, setup: TripSetupSnapshot, scores: TripRoundScoring[], net: Record<number, BoardNetInputs>, liveRound: number | null): ResultsInput {
  const values = setup.values as Record<string, unknown>;
  const slots = tripSchedule(values, setup.basis).slots;
  const formats = (values.compFormats ?? {}) as Record<string, RoundCompSettings>;
  const included = (values.compRounds ?? {}) as Record<string, boolean>;
  const places = memberPlaceIds(trip.members);

  const rawTeams = values.submittedTeams;
  const complete = Array.isArray(rawTeams) && rawTeams.length === 2 && rawTeams.every(team => Array.isArray(team) && team.length > 0 && team.every(index => Number.isInteger(index) && !!places[index])) && new Set(rawTeams.flat()).size === rawTeams.flat().length;
  const rosters = complete ? selectionTeamsFrom(values, places.map(id => id ?? ""))?.rosters ?? null : null;
  const teams: [string[], string[]] | null = rosters ? [[...rosters[0]], [...rosters[1]]] : null;

  const players = [...new Set([...places.filter((id): id is string => !!id), ...(teams?.flat() ?? [])])];
  const scoresByRound: Record<number, TripRoundScoring> = Object.fromEntries(scores.map(s => [s.roundNumber, s]));

  const rounds: RoundRules[] = [], matches: ResultsInput["matches"] = {}, strokes: ResultsInput["strokes"] = {};
  // Same default and tee slots as the Golf tab's roundScoringFrom (tripHome.ts), so TO WIN matches the round settings.
  const playerTotal = Number(values.playerTotal) || trip.members.filter(m => m.profileId && m.invitationStatus === "accepted").length;
  const teeTimes = (values.teeTimes ?? {}) as Record<string, string[]>;
  // Who tees off when (owner 2027-01-01: the board shows a player's tee time until their first hole is in). The tee sheet
  // names players by their place on the trip, so passing the ids as the names gives ids back.
  let teeSheet: ReturnType<typeof tripTeeSheet> = [];
  try { teeSheet = tripTeeSheet(values, setup.basis, places.map(id => id ?? ""), true); } catch { teeSheet = []; }
  const teeTimeOf = (key: string): Record<string, string> => {
    const groups = teeSheet.find(round => round.key === key)?.groups ?? [];
    const times = [...new Set(groups.flatMap(group => (group.time ? [group.time] : [])))];
    const out: Record<string, string> = {};
    if (times.length === 1) for (const id of players) out[id] = times[0];
    for (const group of groups) if (group.time) for (const id of group.players) if (id) out[id] = group.time;
    return out;
  };
  for (const slot of slots) {
    const comp = formats[slot.key] ?? defaultRoundComp(playerTotal);
    const pars = scoresByRound[slot.number]?.pars?.pars;
    const par = pars?.length === 18 ? pars : DEFAULT_PAR;
    rounds.push({
      round: slot.number, inCompetition: included[slot.key] !== false, format: comp.format, matchType: comp.matchType,
      // A trip with no Individual comp leaves it unset (the engine's own-ball rule stands for anything that still reads it).
      ...(indiRoundState(values, slot.key) === "none" ? {} : { inIndividual: indiRoundCounts(values, slot.key) }),
      pointsPerMatch: comp.format === "Counting Scores" ? 1 : comp.pointsPerMatch ?? 1, nassau: comp.nassau, scoring: comp.scoring, par,
      ...(comp.nassauPoints ? { nassauPoints: comp.nassauPoints } : {}),
      ...(isCountingScores(comp) ? { count: countOf(comp), ...(countByOf(comp) === "stableford" ? { countBy: "stableford" as const } : {}) } : {}),
      pointsAvailable: roundPointsAvailable(comp, teeTimes[slot.key], (values.groupSizes as Record<string, number[]> | undefined)?.[slot.key]),
      ...((values.endedEarly as Record<string, boolean> | undefined)?.[slot.key] ? { endedEarly: true } : {}),
      teeTimeOf: teeTimeOf(slot.key),
      groupsSet: isCountingScores(comp) || comp.matchType !== "Match Play" || (teeTimes[slot.key]?.length ?? 0) > 0,
    });

    const inputs = net[slot.number];
    const course = inputs && inputs.par.length === 18 && inputs.strokeIndex.length === 18
      ? { par: inputs.par, rating: inputs.rating, slope: inputs.slope, strokeIndex: inputs.strokeIndex } : null;
    // THE strokes answer (lib/platform/roundInputs, Lane 3, owner 2026-12-30): every player in the round gets their
    // strokes on the hardest holes. A player with no handicap plays as a 0 (no strokes); everyone else still plays net.
    const handicapOf = (id: string): number => course && Number.isFinite(inputs.handicapById[id]) ? inputs.handicapById[id] : 0;
    const strokesFor = (handicap: number) => strokesReceived(courseHandicap(handicap, course!, [0, 18]), course!, [0, 18]);

    if (course) strokes[slot.number] = roundInputs({ pars: inputs.par, rating: inputs.rating, slope: inputs.slope, strokeIndex: inputs.strokeIndex }, players, inputs.handicapById).strokes;

    const shared = SHARED_BALL_FORMATS.has(comp.format);
    const teamFor = (ids: string[]) => teams?.find(roster => ids.every(id => roster.includes(id))) ?? null;
    matches[slot.number] = tripRoundMatches(values, setup.basis, slot.number, places, true).map(pair => {
      const out: ResultsInput["matches"][number][number] = { a: pair.a, b: pair.b };
      if (shared && course) {
        const left = teamFor(pair.a), right = teamFor(pair.b);
        if (left && right && left !== right) {
          const average = (ids: string[]) => ids.reduce((sum, id) => sum + handicapOf(id), 0) / ids.length;
          out.sideStrokes = [strokesFor(average(left)), strokesFor(average(right))];
        }
      }
      return out;
    });
  }

  const kind = (values.localCompetitionType as { individual?: unknown } | undefined)?.individual;
  return {
    players, teams, rounds, matches, scores: scoresByRound, strokes, teamWin: teamWinOf(values),
    individual: kind === "Stroke Play" || kind === "Stableford" ? kind : null, liveRound,
    ...(trip.withdrawals?.length ? { withdrawn: Object.fromEntries(trip.withdrawals.map((w) => [w.profileId, { round: w.round, match: w.match }])) } : {}),
  };
}
