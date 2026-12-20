import { applyBox, boxResponse, boxStartError, boxTurn, catchUpBox, type BoxAction, type BoxResponse, type BoxSession, type BoxState } from "./matchSelectionBox.ts";
import { selectionMinutes, type MatchSelectionResponse, type SelectionRound, type SelectionType, type SelectionViewer, type Side } from "./matchSelection.ts";

/**
 * Mock Selection (docs/superpowers/specs/2026-12-06-mock-selection-design.md): any trip player plays out a Match Selection
 * on their own phone, as the organizer and both captains. It starts from the real box (players, teams, rounds, the
 * organizer's timers) and runs the same shared box rules the server does, but nothing is ever saved or sent. The player
 * picks how the mock runs with the Manual / Response / Ranks / Random pills; the real selection still runs the
 * organizer's way. Pure: no React, no fetch.
 */

export type MockType = SelectionType;
export const MOCK_PILLS: readonly { type: MockType; label: "Manual" | "Response" | "Ranks" | "Random" }[] = [
  { type: "Manual", label: "Manual" }, { type: "Response", label: "Response" }, { type: "Ranks", label: "Ranks" }, { type: "Randomized", label: "Random" },
];

export type MockBase = {
  /** The real box's rounds and timers (its type is replaced by the chosen pill). */
  session: BoxSession;
  members: BoxResponse["members"]; rosters: BoxResponse["rosters"]; captains: BoxResponse["captains"]; teamNames: BoxResponse["teamNames"];
  organizerType: MockType;
  profileId: string;
};

function baseFrom(id: string, type: MockType, firstTeam: Side, rounds: SelectionRound[], real: Pick<BoxResponse, "members" | "rosters" | "captains" | "teamNames" | "viewer">): MockBase {
  const first = rounds[0];
  return {
    session: { id, type, firstTeam, rounds, rankMinutes: selectionMinutes(first?.rankMinutes), putForwardMinutes: selectionMinutes(first?.putForwardMinutes), responseMinutes: selectionMinutes(first?.responseMinutes) },
    members: real.members, rosters: real.rosters, captains: real.captains, teamNames: real.teamNames, organizerType: type, profileId: real.viewer.profileId,
  };
}
export const mockBaseFromBox = (real: BoxResponse): MockBase => baseFrom(real.box.id, real.box.type, real.box.firstTeam, real.rounds, real);
/** A round with no box (old settings) mocks as a box of one. */
export const mockBaseFromRound = (real: MatchSelectionResponse): MockBase => baseFrom(real.round.key, real.round.type, 0, [real.round], real);

export function mockSession(base: MockBase, type: MockType): BoxSession {
  return { ...base.session, type, rounds: base.session.rounds.map(round => ({ ...round, type })) };
}

/** The mock player: organizer, and captain of whichever team the action is for. */
export function mockViewer(base: MockBase, team: Side | null): SelectionViewer {
  return { profileId: base.profileId, isOrganizer: true, captainOf: team, team };
}

export function mockAct(base: MockBase, type: MockType, state: BoxState | null, input: BoxAction, now: number, random: () => number = Math.random): { state: BoxState | null; error: string | null } {
  const session = mockSession(base, type);
  const team: Side | null = "team" in input ? input.team : input.action === "submit" && state ? boxTurn(session, state.spots)?.team ?? null : null;
  // No captains passed: the mock player is both captains, so the real captains don't need to be set.
  const out = applyBox(session, base.rosters, state, mockViewer(base, team), input, now, random);
  if (out.error || !out.state || type !== "Response" || input.action !== "place") return { state: out.state, error: out.error };
  // No Submit in a mock (owner 2026-12-20): the pick that fills the single / pairing hands the turn over by itself.
  const turn = boxTurn(session, out.state.spots);
  const placed = turn ? out.state.spots.filter(spot => spot.round === turn.round && spot.match === turn.match && spot.team === turn.team).length : 0;
  if (!turn || placed < session.rounds.find(round => round.key === turn.round)!.perSide) return { state: out.state, error: null };
  const sent = applyBox(session, base.rosters, out.state, mockViewer(base, turn.team), { action: "submit" }, now, random);
  return { state: sent.error ? out.state : sent.state, error: null };
}

/** Timers run out exactly as on the server. Returns the same object when nothing changed. */
export function mockTick(base: MockBase, type: MockType, state: BoxState | null, now: number, random: () => number = Math.random): BoxState | null {
  if (!state || state.completedAt) return state;
  const next = catchUpBox(mockSession(base, type), base.rosters, state, now, random).state;
  return next === state ? state : next;
}

/** What the room draws: the real box response shape, with every pick visible (the player is on both sides). */
export function mockResponse(base: MockBase, type: MockType, state: BoxState | null, now: number): BoxResponse {
  const session = mockSession(base, type);
  const response = boxResponse({ session, members: base.members, rosters: base.rosters, captains: base.captains, teamNames: base.teamNames, state, viewer: mockViewer(base, null), now });
  return {
    ...response,
    spots: (state?.spots ?? []).map(spot => ({ round: spot.round, match: spot.match, team: spot.team, slot: spot.slot, placedAt: spot.placedAt, submitted: spot.submitted, profileId: spot.profileId, hidden: false })),
    startError: boxStartError(session, base.rosters),
  };
}
