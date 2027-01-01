import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { SavedGolfTrip } from "./golfTripCreate";
import { validSetup, type TripSetupSnapshot } from "./savedTripSetup";
import { tripSchedule } from "./tripScheduleView";
import { tripHasCompetition } from "./tripCompetition";
import { dayMarks, tripFlow, type TripFlow } from "./tripFlow";
import { loadSeats } from "./roundState/server";
import { flowFacts, roundDetail, type RoundDetail } from "./roundState/flow";
import { getTripRoundScoring } from "./tripScoringServer";

/**
 * The trip's flow on the server (owner 2027-01-01, lib/platform/tripFlow.ts): read the trip's facts, answer every
 * step's "allowed, and if not why". Every route that starts or ends a trip comp, a day or a round asks this first, so
 * the rules hold whatever the phone shows.
 */

/** At most this many rounds get their golf (holes through, scores) loaded per read: the open day's rounds. */
const DETAIL_ROUNDS = 4;

/**
 * The whole flow for Trip Control. `viewerId` = someone on the trip (the scoring read is done as them); with it, the
 * rounds being played in a day that is open also carry each player's holes through and score. null = it couldn't be read.
 */
export async function loadTripFlow(trip: SavedGolfTrip, setup: TripSetupSnapshot, viewerId?: string): Promise<TripFlow | null> {
  const loaded = await loadSeats(trip.trip.id);
  if (!loaded) return null;
  const plain = flowFacts(trip, setup, loaded.seats, loaded.turnedOn);
  if (!viewerId) return tripFlow(plain);
  const wanted = plain.days.filter((day) => day.started && !day.ended).flatMap((day) => day.rounds.filter((round) => round.turnedOn).map((round) => round.number)).slice(0, DETAIL_ROUNDS);
  if (!wanted.length) return tripFlow(plain);
  const detail = new Map<number, RoundDetail>();
  await Promise.all(wanted.map(async (number) => {
    // Best effort: without it the players still have their state, just no numbers.
    const scoring = await getTripRoundScoring(viewerId, trip.trip.id, number).catch(() => "failed" as const);
    if (scoring && scoring !== "failed") detail.set(number, roundDetail(scoring.entries));
  }));
  return tripFlow(flowFacts(trip, setup, loaded.seats, loaded.turnedOn, detail));
}

/**
 * May this round be turned on now? Null = yes; else what to tell the organizer. Asked by the Start round route, which
 * holds only a trip id: a round is turned on only inside a day the organizer has started and not ended, after the trip
 * comp is started (a trip with no competition has no comp step). `which` = the round, or one of its playing groups
 * (the organizer pressing their own Start turns the round on).
 * A round that is already on is never held here. If the trip can't be read the answer is yes: a hiccup never stops golf.
 */
export async function roundTurnOnProblem(tripId: string, which: { roundNumber: number } | { groupId: string }): Promise<string | null> {
  try {
    const db = createSupabaseServiceRoleClient();
    const [trip, setup, rounds] = await Promise.all([
      db.from("golf_trips").select("includes_tournament").eq("id", tripId).maybeSingle(),
      db.from("golf_trip_setup").select("settings, basis").eq("golf_trip_id", tripId).maybeSingle(),
      db.from("golf_trip_rounds").select("*").eq("golf_trip_id", tripId),
    ]);
    if (trip.error || setup.error || rounds.error || !trip.data) return null;
    const row = setup.data as { settings?: unknown; basis?: TripSetupSnapshot["basis"] | null } | null;
    if (!row?.basis || !validSetup(row.settings)) return null;
    const values = row.settings as Record<string, unknown>;
    const roundRows = rounds.data as { id: string; round_number: number; turned_on_at?: string | null }[];
    let roundNumber: number;
    if ("roundNumber" in which) roundNumber = which.roundNumber;
    else {
      const group = await db.from("scoring_groups").select("golf_trip_round_id").eq("id", which.groupId).eq("golf_trip_id", tripId).maybeSingle();
      const found = roundRows.find((r) => r.id === (group.data as { golf_trip_round_id?: string | null } | null)?.golf_trip_round_id);
      if (group.error || !found) return null;
      roundNumber = found.round_number;
    }
    const on = new Set(roundRows.filter((r) => r.turned_on_at).map((r) => r.round_number));
    if (on.has(roundNumber)) return null;
    const slots = tripSchedule(values, row.basis).slots;
    const slot = slots.find((s) => s.number === roundNumber);
    if (!slot) return null;
    const has = tripHasCompetition((trip.data as { includes_tournament?: unknown }).includes_tournament, values);
    if (has && values.compEnded === true) return "The trip comp has ended. Reopen it first.";
    if (has && values.compStarted !== true && on.size === 0) return "The organizer starts the trip competition first (Start Trip Comp in Trip Control).";
    const marks = dayMarks(values), key = String(slot.day);
    // Day 1, Day 2… among the days that have a round, the same numbering the flow shows.
    const dayNumber = [...new Set(slots.map((s) => s.day))].sort((a, b) => a - b).indexOf(slot.day) + 1;
    const started = marks.started[key] === true || slots.some((s) => s.day === slot.day && on.has(s.number));
    if (marks.ended[key] === true) return `Day ${dayNumber} has ended. Reopen it first.`;
    if (!started) return `The organizer starts Day ${dayNumber} first (Start Day ${dayNumber} in Trip Control).`;
    return null;
  } catch { return null; }
}
