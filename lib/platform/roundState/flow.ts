import type { SavedGolfTrip } from "../golfTripCreate.ts";
import type { TripSetupSnapshot } from "../savedTripSetup.ts";
import type { HoleScoreEntry } from "../tripScoring.ts";
import { tripSchedule } from "../tripScheduleView.ts";
import { tripHasCompetition } from "../tripCompetition.ts";
import { dayMarks, type FlowDayFacts, type FlowFacts, type FlowPlayer } from "../tripFlow.ts";
import { factsFromSeats, type SeatLoad } from "./finished.ts";
import { playerDone, playerStarted, playersIn, roundOfficial } from "./state.ts";

/** One round's golf so far, by player: the holes they are through and their strokes on those holes. */
export type RoundDetail = Map<string, { thru: number; score: number | null }>;

/**
 * Holes through and strokes per player from a round's hole entries. A hole counts once it has strokes; a player's own
 * entry is used when there is one, else whoever entered it (their attester, or the scorekeeper).
 */
export function roundDetail(entries: readonly Pick<HoleScoreEntry, "scoredProfileId" | "enteredByProfileId" | "hole" | "strokes">[]): RoundDetail {
  const holes = new Map<string, Map<number, { strokes: number; own: boolean }>>();
  for (const entry of entries) {
    if (entry.strokes === null) continue;
    const mine = holes.get(entry.scoredProfileId) ?? new Map<number, { strokes: number; own: boolean }>();
    const own = entry.enteredByProfileId === entry.scoredProfileId, had = mine.get(entry.hole);
    if (!had || (own && !had.own)) mine.set(entry.hole, { strokes: entry.strokes, own });
    holes.set(entry.scoredProfileId, mine);
  }
  return new Map([...holes].map(([id, mine]) => [id, { thru: mine.size, score: mine.size ? [...mine.values()].reduce((sum, h) => sum + h.strokes, 0) : null }]));
}

/**
 * The trip as the flow's facts (lib/platform/tripFlow.ts): its golf days, each day's rounds, and each round's players.
 * - A day is the schedule's golf day. Its start and end are the organizer's saved flips. A day with a round already
 *   turned on counts as started (a trip that was under way before Start Day existed).
 * - A round is ended when it is official: the organizer ended it (roundOfficial, state.ts).
 * - A withdrawn player is not in the round, so the round never waits for them.
 * `detail` = the golf so far for the rounds it was loaded for (holes through, score); without it a player still has
 * their state, just no numbers.
 */
export function flowFacts(trip: SavedGolfTrip, setup: TripSetupSnapshot, seats: SeatLoad[], turnedOn: ReadonlySet<number>, detail: ReadonlyMap<number, RoundDetail> = new Map()): FlowFacts {
  const values = setup.values as Record<string, unknown>;
  const facts = factsFromSeats(trip, setup, seats);
  const marks = dayMarks(values);
  const nameOf = new Map(trip.members.flatMap((m) => (m.profileId ? [[m.profileId, m.displayName] as const] : [])));
  const days = new Map<string, FlowDayFacts>();
  for (const slot of tripSchedule(values, setup.basis).slots) {
    const key = String(slot.day);
    const day = days.get(key) ?? { key, date: slot.date, started: marks.started[key] === true, ended: marks.ended[key] === true, rounds: [] };
    const golf = detail.get(slot.number);
    const players = playersIn(facts, slot.number).map((seat): FlowPlayer => {
      const so = golf?.get(seat.id);
      const state = playerDone(seat) ? "submitted" : playerStarted(seat) || (so?.thru ?? 0) > 0 ? "live" : "notStarted";
      return { id: seat.id, name: nameOf.get(seat.id) ?? "A player", state, thru: state === "live" ? so?.thru ?? 0 : null, score: state === "submitted" ? so?.score ?? null : null };
    });
    const on = turnedOn.has(slot.number);
    day.rounds.push({ number: slot.number, slotKey: slot.key, course: slot.course, turnedOn: on, ended: roundOfficial(facts, slot.number), players });
    if (on) day.started = true;
    days.set(key, day);
  }
  const has = tripHasCompetition(trip.trip.includes_tournament, values);
  return { comp: { has, started: values.compStarted === true || turnedOn.size > 0, ended: values.compEnded === true }, days: [...days.values()] };
}
