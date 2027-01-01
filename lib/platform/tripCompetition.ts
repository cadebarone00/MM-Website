/**
 * The trip competition's start and end (owner 2026-12-31). Golf context: a trip's competition (Team and / or
 * Individual) is started and ended by the ORGANIZER, each after a warning:
 * - Start Trip Comp, before Round 1: the competition locks (its type, the teams, how it's won). No round can be turned
 *   on before it.
 * - End Trip Comp, once every competition round has been ended: the competition is final. "The trip is final" goes out
 *   and Predict's trip-long picks pay here, not with the last round.
 * A practice round outside the competition never holds the end up. A trip with no competition has neither button.
 * Both marks are Trip Settings values (`compStarted`, `compEnded`). Pure; the app and the server share it.
 */
export type CompState = {
  /** The trip has a competition at all. */
  has: boolean;
  /** Started: the organizer pressed Start Trip Comp, or a round was already turned on (a trip under way before this existed). */
  started: boolean;
  /** Every competition round has been ended by the organizer (and there is one): End Trip Comp can be pressed. */
  complete: boolean;
  /** The organizer pressed End Trip Comp (and hasn't reopened it). */
  ended: boolean;
};

/** Does this trip have a competition? `includesTournament` = golf_trips.includes_tournament. */
export function tripHasCompetition(includesTournament: unknown, values: Record<string, unknown>): boolean {
  if (includesTournament !== "yes") return false;
  const types = values.localCompetitionType as { individual?: unknown; team?: unknown } | undefined;
  return types ? Boolean(types.individual) || Boolean(types.team) : true;
}

/** What the organizer's row shows for the competition itself; null = the rounds' own buttons (or nothing to do). */
export function compButton(state: CompState | null): "start" | "end" | null {
  if (!state?.has || state.ended) return null;
  if (!state.started) return "start";
  return state.complete ? "end" : null;
}

export const START_COMP_WARNING = "This locks the trip competition: its type, the teams, how it's won, and each round's format once that round is turned on. After this you turn on Round 1.";
export const END_COMP_WARNING = "This makes the trip competition final. Everyone hears the trip is final, and Predict's trip picks pay out.";
