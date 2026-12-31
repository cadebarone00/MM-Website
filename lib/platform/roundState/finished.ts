import type { SavedGolfTrip } from "../golfTripCreate.ts";
import type { TripSetupSnapshot } from "../savedTripSetup.ts";
import type { TripRoundScoring } from "../tripScoring.ts";
import { tripSchedule } from "../tripScheduleView.ts";
import { tripFacts } from "./fromTrip.ts";
import { finishStep, playerDone, playersIn, roundOfficial, type TripFacts } from "./state.ts";

/** One seat of one trip round, as read straight from the scoring tables (server.ts). */
export interface SeatLoad { round: number; id: string; submittedAt: string | null }

/** Every scheduled round's facts from every seat of the trip in one go (no round is `unknown`: one with no seats has nobody in it yet). */
function factsFromSeats(trip: SavedGolfTrip, setup: TripSetupSnapshot, seats: SeatLoad[]): TripFacts {
  const empty = tripFacts(trip, setup, []);
  const scoring = empty.rounds.map((r) => ({
    roundId: "", roundNumber: r.number, entries: [],
    groups: [{ id: "", groupNumber: 1, lockedAt: null, startedAt: null,
      players: seats.filter((s) => s.round === r.number).map((s) => ({ profileId: s.id, displayName: "", playOrder: 0, side: null, attesterProfileId: null, submittedAt: s.submittedAt, startedAt: null })) }],
  })) satisfies TripRoundScoring[];
  return tripFacts(trip, setup, scoring);
}

/**
 * Is each scheduled round OFFICIAL? One answer per round, in round order (index 0 = the first round). For callers that
 * settle things on a round being over (Predict paying out, the day being done) and so don't load each round's full
 * scoring. Golf context (owner 2026-12-31): that is the organizer's Finish Round, not the last card going in. The rule
 * itself is roundOfficial in state.ts; nothing is decided here.
 */
export function roundsFinished(trip: SavedGolfTrip, setup: TripSetupSnapshot, seats: SeatLoad[]): boolean[] {
  const facts = factsFromSeats(trip, setup, seats);
  return facts.rounds.map((r) => roundOfficial(facts, r.number));
}

/** A round waiting for the organizer's Finish Round. `waiting` = the names of players whose card is still out. */
export interface FinishItem { roundNumber: number; slotKey: string; waiting: string[]; step: "round" | "day" | "trip" }

/**
 * The rounds the organizer still has to finish (owner 2026-12-31), in round order: turned on, somebody seated, and not
 * official yet. A round that was marked official while a card was still out (the save landed, closing the cards did
 * not) stays in the list until those cards are closed, so the organizer can press Finish again.
 */
export function finishQueue(trip: SavedGolfTrip, setup: TripSetupSnapshot, seats: SeatLoad[], turnedOn: ReadonlySet<number>): FinishItem[] {
  const facts = factsFromSeats(trip, setup, seats);
  const keyOf = new Map(tripSchedule(setup.values as Record<string, unknown>, setup.basis).slots.map((slot) => [slot.number, slot.key]));
  const nameOf = new Map(trip.members.flatMap((m) => (m.profileId ? [[m.profileId, m.displayName] as const] : [])));
  return facts.rounds.flatMap((r): FinishItem[] => {
    const slotKey = keyOf.get(r.number), players = playersIn(facts, r.number);
    if (!slotKey || !turnedOn.has(r.number) || !players.length) return [];
    const out = players.filter((s) => !playerDone(s));
    if (roundOfficial(facts, r.number) && !out.length) return [];
    return [{ roundNumber: r.number, slotKey, waiting: out.map((s) => nameOf.get(s.id) ?? "A player"), step: finishStep(facts, r.number) }];
  });
}

/** Has the organizer finished this round (Trip Settings `roundsFinal`)? For callers that hold only the saved settings. */
export function roundStamped(values: Record<string, unknown>, basis: TripSetupSnapshot["basis"], roundNumber: number): boolean {
  const key = tripSchedule(values, basis).slots.find((slot) => slot.number === roundNumber)?.key;
  return !!key && (values.roundsFinal as Record<string, boolean> | undefined)?.[key] === true;
}
