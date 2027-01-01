import type { SavedGolfTrip } from "../golfTripCreate.ts";
import type { TripSetupSnapshot } from "../savedTripSetup.ts";
import { playerStarted, type TripRoundScoring } from "../tripScoring.ts";
import { tripSchedule } from "../tripScheduleView.ts";
import type { RoundFacts, SeatFacts, TripFacts } from "./state.ts";

/**
 * A database without Start round has no time for "started" (the old way counts every group as started): this stands in
 * for the missing time. Only "is it null?" is ever asked of a seat's startedAt, so don't show it as a time.
 */
export const STARTED_NO_TIME = "1970-01-01T00:00:00Z";

/**
 * A saved golf trip, as the app already loads it, turned into the facts state.ts answers from. The only place that knows
 * how a trip stores them (docs/superpowers/specs/2026-12-30-round-state-truth-design.md).
 *
 * - Rounds are the schedule's slots, the same list the results engine scores (tripResults/fromTrip.ts). A round deleted
 *   in Golf Schedule is simply not in the schedule, so `deleted` is never set here.
 * - `scoring` = every round that has been loaded. Pass a round with no groups yet as its (empty) scoring. A round missing
 *   from the list is marked `unknown`: state.ts throws if asked about it, so a caller that loaded only today's rounds
 *   can ask about today but can never get a silent wrong "not complete" for the trip.
 * - A round switched out of the competition (setup compRounds, the same switch the results engine reads) is marked.
 * - "Started" always equals today's playerStarted (tripScoring.ts): my own Start, or my group's.
 * - The competition's end stamp (golf_trips.competition_ended_at) arrives with End Competition; until then it is null.
 */
export function tripFacts(trip: SavedGolfTrip, setup: TripSetupSnapshot, scoring: TripRoundScoring[]): TripFacts {
  const values = setup.values as Record<string, unknown>;
  const endedEarly = (values.endedEarly ?? {}) as Record<string, boolean>;
  const inComp = (values.compRounds ?? {}) as Record<string, boolean>;
  const official = (values.roundsFinal ?? {}) as Record<string, boolean>; // the organizer's Finish Round (owner 2026-12-31)
  const byRound = new Map(scoring.map((s) => [s.roundNumber, s]));
  const rounds = tripSchedule(values, setup.basis).slots.map((slot): RoundFacts => ({
    number: slot.number, date: slot.date || null, ...(endedEarly[slot.key] ? { endedEarly: true } : {}),
    ...(inComp[slot.key] === false ? { inCompetition: false } : {}),
    ...(official[slot.key] ? { official: true } : {}),
    ...(byRound.has(slot.number) ? {} : { unknown: true as const }),
    seats: (byRound.get(slot.number)?.groups ?? []).flatMap((group) => group.players.map((p): SeatFacts => ({
      id: p.profileId, submittedAt: p.submittedAt ?? null,
      startedAt: playerStarted(group, p.profileId) ? p.startedAt ?? group.startedAt ?? STARTED_NO_TIME : null,
    }))),
  }));
  const ended = (trip.trip as { competition_ended_at?: string | null }).competition_ended_at;
  return {
    rounds,
    withdrawn: Object.fromEntries((trip.withdrawals ?? []).map((w) => [w.profileId, w.round])),
    // End Trip Comp (owner 2026-12-31) is a Trip Settings mark, `compEnded`; it has no time of its own.
    competitionEndedAt: values.compEnded === true ? "ended" : typeof ended === "string" && ended ? ended : null,
    endDate: trip.trip.end_date ?? null,
  };
}
