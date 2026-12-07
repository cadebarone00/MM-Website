/**
 * Turns a trip's saved setup into what Match Selection needs (pure; used by the server route and the simulator):
 * the round's settings, the two teams' players, the captains and team names, and the finished matches back into the
 * setup's member positions. Teams come from the team draft / Settings → Teams (submittedTeams, member positions).
 */
import { savedTripAsDraft, type SavedGolfTrip } from "./golfTripCreate.ts";
import { plannedRounds } from "./golfTripDraft.ts";
import type { MatchDraftRound } from "./matchDraft.ts";
import { selectionMinutes, type SelectionRosters, type SelectionRound, type SelectionState } from "./matchSelection.ts";

const TYPES = ["Response", "Ranks", "Randomized"] as const;

/**
 * The trip's rounds for Match Selection, built exactly like the trip page (tripHome.ts): from the trip's saved rounds.
 * Not setup.basis.rounds: that copy can be empty or stale (2026-12-06, The Maroon Masters had 8 rounds but an empty
 * basis), which made the server find no rounds, refuse the box, and leave the room on "Loading players…".
 */
export function selectionSourceRounds(trip: SavedGolfTrip): { number: number; date: string; course: string; format?: string }[] {
  const draft = savedTripAsDraft(trip);
  return plannedRounds(draft).map(round => ({ number: round.number, date: round.date, course: draft[`round${round.number}Course`] || "Course TBD",
    format: draft[`round${round.number}Format`] || undefined }));
}

/** A Match Draft round from Settings as a Match Selection round; null when its type isn't picked yet. */
export function selectionRoundFrom(round: MatchDraftRound): SelectionRound | null {
  const type = TYPES.find(item => item === round.type);
  if (!type) return null;
  return { key: round.key, number: round.number, course: round.course, format: round.format, type, matches: round.matches, perSide: round.perSide ?? 1,
    rankMinutes: selectionMinutes(round.rankMinutes), putForwardMinutes: selectionMinutes(round.putForwardMinutes), responseMinutes: selectionMinutes(round.responseMinutes) };
}

/** Keep started selections on their original slot layout, including records created before layouts were stored. */
export function selectionRoundWithSavedLayout(current: SelectionRound, state: SelectionState | null, legacy: SelectionRound | null): SelectionRound {
  if (!state) return current;
  if (state.layout) return { ...current, ...state.layout };
  const fallback = legacy ?? current;
  const recordedMatches = state.spots.reduce((max, spot) => Math.max(max, spot.match + 1), 0);
  const recordedSide = state.spots.reduce((max, spot) => Math.max(max, spot.slot + 1), 0);
  return { ...current, format: fallback.format, matches: Math.max(fallback.matches, recordedMatches), perSide: Math.max(fallback.perSide, recordedSide) };
}

/** The two teams (profile ids) from submittedTeams; null unless it's exactly two non-empty teams of known members. */
export function selectionTeamsFrom(values: Record<string, unknown>, memberIds: string[]): { rosters: SelectionRosters; captains: [string | null, string | null]; teamNames: [string, string] } | null {
  const teams = values.submittedTeams;
  if (!Array.isArray(teams) || teams.length !== 2) return null;
  const rosters = teams.map(team => Array.isArray(team) ? team.map(index => memberIds[index as number]).filter((id): id is string => !!id) : []) as SelectionRosters;
  if (rosters.some(team => !team.length)) return null;
  const captains = values.draftCaptains && typeof values.draftCaptains === "object" ? values.draftCaptains as Record<string, unknown> : {};
  const captainOf = (team: 0 | 1) => typeof captains[String(team)] === "string" && rosters[team].includes(captains[String(team)] as string) ? captains[String(team)] as string : null;
  const names = Array.isArray(values.teamNames) ? values.teamNames as unknown[] : [];
  const name = (team: 0 | 1) => typeof names[team] === "string" && (names[team] as string).trim() ? (names[team] as string).trim() : `Team ${team ? "B" : "A"}`;
  return { rosters, captains: [captainOf(0), captainOf(1)], teamNames: [name(0), name(1)] };
}

/**
 * The Selection Room's teams (owner 2026-12-01): like selectionTeamsFrom, but never null, so the room shows its full empty
 * board before the teams are set. Missing or unfinished teams come back empty; selectionStartError then blocks Start.
 */
export function selectionRoomTeams(values: Record<string, unknown>, memberIds: string[]): { rosters: SelectionRosters; captains: [string | null, string | null]; teamNames: [string, string] } {
  const full = selectionTeamsFrom(values, memberIds);
  if (full) return full;
  const teams = Array.isArray(values.submittedTeams) && values.submittedTeams.length === 2 ? values.submittedTeams as unknown[] : [[], []];
  const rosters = teams.map(team => Array.isArray(team) ? team.map(index => memberIds[index as number]).filter((id): id is string => !!id) : []) as SelectionRosters;
  const names = Array.isArray(values.teamNames) ? values.teamNames as unknown[] : [];
  const name = (team: 0 | 1) => typeof names[team] === "string" && (names[team] as string).trim() ? (names[team] as string).trim() : `Team ${team ? "B" : "A"}`;
  return { rosters, captains: [null, null], teamNames: [name(0), name(1)] };
}

/** The finished matches as the setup stores them (member positions). */
export function resultsAsPositions(results: { a: string[]; b: string[] }[], memberIds: string[]): { a: number[]; b: number[] }[] {
  const position = (id: string) => memberIds.indexOf(id);
  return results.map(match => ({ a: match.a.map(position).filter(index => index >= 0), b: match.b.map(position).filter(index => index >= 0) }));
}
