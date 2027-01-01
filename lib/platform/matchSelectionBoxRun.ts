/**
 * One Match Selection box request, start to finish (pure): the real route and the app's simulator server both call this,
 * so they answer the same way. In: the trip's box settings, the saved state, who's asking and what they asked for (null =
 * just looking). Out: the answer, and the new state to save when it changed (plus each round's finished matches as
 * member positions when it was just confirmed).
 */
import type { MatchDraftRound } from "./matchDraft";
import type { SelectionMember, SelectionRosters, SelectionRound, SelectionViewer } from "./matchSelection";
import { selectionMinutes } from "./matchSelection";
import { applyBox, boxResponse, boxResults, catchUpBox, manualPrefill, sessionWithLayouts, type BoxAction, type BoxResponse, type BoxSession, type BoxState, type BoxType } from "./matchSelectionBox";
import { resultsAsPositions } from "./matchSelectionSetup";

const TYPES: readonly string[] = ["Response", "Ranks", "Randomized", "Manual", "Standings", "Players"];
/** The type the database stores (its check only knows the first four): Standings is drawn like Randomized, Players is set
 *  like Manual. The saved-type check compares through this too. */
export const storedBoxType = (type: string) => type === "Standings" ? "Randomized" : type === "Players" ? "Manual" : type;
export const BOX_ACTIONS = ["start", "place", "remove", "submit", "lock", "randomize", "reset", "confirm"] as const;

/** The box's session from the trip's Match Selection rounds (matchDraftRounds), or null when no such box can open. */
export function boxSessionFrom(draftRounds: MatchDraftRound[], boxId: string): BoxSession | null {
  const mine = draftRounds.filter(round => round.box === boxId).sort((x, y) => x.number - y.number);
  const type = mine[0]?.type;
  if (!mine.length || !TYPES.includes(type)) return null;
  const rounds: SelectionRound[] = mine.map(round => ({ key: round.key, number: round.number, course: round.course, format: round.format, type: type as BoxType, matches: round.matches,
    perSide: round.perSide ?? 1, rankMinutes: selectionMinutes(round.rankMinutes), putForwardMinutes: selectionMinutes(round.putForwardMinutes), responseMinutes: selectionMinutes(round.responseMinutes) }));
  return { id: boxId, type: type as BoxType, firstTeam: mine[0].firstTeam ?? 0, timer: mine[0].timer !== false, rounds, rankMinutes: rounds[0].rankMinutes, putForwardMinutes: rounds[0].putForwardMinutes, responseMinutes: rounds[0].responseMinutes };
}

export type BoxRunInput = {
  session: BoxSession;
  /** The rounds saved with the box's started state (null = not started / unknown). */
  savedRounds: string[] | null;
  /** The pick type the box started with (setup.startedMatchBoxes; null = not started / unknown). */
  savedType?: string | null;
  rosters: SelectionRosters; captains: [string | null, string | null]; teamNames: [string, string];
  members: SelectionMember[]; memberIds: string[];
  viewer: SelectionViewer;
  state: BoxState | null;
  /** setup.teeMatches (Manual boxes open pre-filled from it). */
  teeMatches: unknown;
  action: (BoxAction & Record<string, unknown>) | null;
  now: number; random?: () => number;
  /** Standings boxes: the trip leaderboard's profile ids, best first. */
  standings?: string[];
};
export type BoxRunOutput =
  | { status: 400 | 403 | 409; error: string }
  | { status: 200; state: BoxState | null; changed: boolean; results: Record<string, { a: number[]; b: number[] }[]> | null; body: BoxResponse };

export function runBoxRequest(input: BoxRunInput): BoxRunOutput {
  const { rosters, captains, viewer, now } = input;
  const random = input.random ?? Math.random;
  let state = input.state;
  const saved = sessionWithLayouts(input.session, state);
  // Reopened (owner 2026-12-31): whatever type it was picked with, it is now set by hand. Every spot is already filled
  // and final, so it is worked exactly like a Manual selection until it is confirmed again. The type it is STORED with
  // (and checked against below) stays the one it started with.
  const session: BoxSession = state?.reopenedAt ? { ...saved, type: "Manual" } : saved;
  const action = input.action;
  if (action && !BOX_ACTIONS.includes(action.action as never)) return { status: 400, error: "Invalid request." };
  // The box's rounds can't change once it started (Settings locks them); a mismatch can only be undone with Reset.
  const keys = session.rounds.map(round => round.key).sort().join(",");
  if (state && input.savedRounds && [...input.savedRounds].sort().join(",") !== keys && action?.action !== "reset")
    return { status: 409, error: "This match selection's rounds changed after it started. Put them back in Settings, or reset it." };
  // Same for the pick type: Response picks read as Ranks (or the other way) would mean something else.
  if (state && input.savedType && input.savedType !== storedBoxType(saved.type) && action?.action !== "reset")
    return { status: 409, error: "This match selection's pick type changed after it started. Change it back in Settings, or reset it." };
  let changed = false;
  if (state) {
    const caught = catchUpBox(session, rosters, state, now, random).state;
    if (caught !== state) { state = caught; changed = true; }
  }
  // Manual boxes open with the matches already entered for their rounds (saved with the organizer's first change).
  const shown = state ?? (session.type === "Manual" ? manualPrefill(session, input.teeMatches, input.memberIds, rosters, now) : null);
  let results: Record<string, { a: number[]; b: number[] }[]> | null = null;
  if (action) {
    const result = applyBox(session, rosters, shown, viewer, action as BoxAction, now, random, captains, input.standings);
    if (result.error) return { status: /^Only |turn/.test(result.error) ? 403 : 400, error: result.error };
    state = result.state;
    changed = true;
    if (state?.confirmedAt && action.action === "confirm")
      results = Object.fromEntries(Object.entries(boxResults(session, state)).map(([key, matches]) => [key, resultsAsPositions(matches, input.memberIds)]));
  }
  // Confirmed again: it reads as the type it was picked with once more.
  const after = action ? state : shown;
  const body = boxResponse({ session: after?.reopenedAt ? session : saved, members: input.members, rosters, captains, teamNames: input.teamNames, state: after, viewer, now });
  return { status: 200, state, changed, results, body };
}
