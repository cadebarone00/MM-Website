import type { TripRoundScoring } from "./tripScoring.ts";

/** Live signal: the broadcast channel of one trip. Public by name; it carries only "round N changed", never scores. */
export const tripChannel = (tripId: string) => `trip-scores:${tripId}`;

export function roundChangedMessage(round: number): { event: "round"; payload: { round: number } } {
  return { event: "round", payload: { round } };
}

/** The played rounds with `fresh` swapped in by round number (added in round order when new). */
export function mergePlayed(played: TripRoundScoring[], fresh: TripRoundScoring): TripRoundScoring[] {
  if (played.some((r) => r.roundNumber === fresh.roundNumber)) return played.map((r) => (r.roundNumber === fresh.roundNumber ? fresh : r));
  return [...played, fresh].sort((a, b) => a.roundNumber - b.roundNumber);
}

/** The parts of the trip page data the live updates touch (the rest is carried along untouched). */
export type LiveTripData = {
  scoring?: { scoring: TripRoundScoring } | null;
  played?: TripRoundScoring[];
  netInputs?: Record<number, unknown>;
};

/**
 * After a quiet reload (?played=skip, the server sends only today's other rounds): what the phone keeps.
 *   * played: the rounds on screen now (never an older copy taken before the reload), with the server's today rounds
 *     swapped in. When the live round moved on (overnight, or the trip's over) the old live round's scores join played,
 *     so a played round never drops off the board.
 *   * netInputs: the server's rounds swapped in, every other round kept (a past Net round never turns gross).
 */
export function afterQuietReload<T extends LiveTripData>(onScreen: T, fresh: T): T {
  const oldLive = onScreen.scoring?.scoring;
  const newLive = fresh.scoring?.scoring.roundNumber;
  let played = onScreen.played ?? [];
  if (oldLive && oldLive.roundNumber !== newLive) played = mergePlayed(played, oldLive);
  for (const round of fresh.played ?? []) played = mergePlayed(played, round);
  if (newLive !== undefined) played = played.filter((r) => r.roundNumber !== newLive);
  return { ...fresh, played, netInputs: { ...(onScreen.netInputs ?? {}), ...(fresh.netInputs ?? {}) } };
}

/**
 * One round's fresh scores (GET /api/golf-trips/<id>/scoring?round=n) into the page data: the live round's scoring is
 * swapped in place (keeping the tee times the trip page added to its groups), any other round goes into played.
 */
export function withFreshRound<T extends LiveTripData>(data: T, fresh: TripRoundScoring): T {
  const live = data.scoring?.scoring;
  if (data.scoring && live && live.roundNumber === fresh.roundNumber) {
    const before = new Map(live.groups.map((g) => [g.id, g]));
    const groups = fresh.groups.map((g) => {
      const old = before.get(g.id);
      return old ? { ...g, startHole: g.startHole ?? old.startHole, teeIndex: g.teeIndex ?? old.teeIndex, teeAt: g.teeAt ?? old.teeAt } : g;
    });
    return { ...data, scoring: { ...data.scoring, scoring: { ...live, ...fresh, groups } } };
  }
  return { ...data, played: mergePlayed(data.played ?? [], fresh) };
}
