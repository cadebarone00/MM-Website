import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { SavedGolfTrip } from "../golfTripCreate.ts";
import type { TripSetupSnapshot } from "../savedTripSetup.ts";
import { compState, finishQueue, roundStamped, roundsFinished, type FinishItem, type SeatLoad } from "./finished.ts";
import type { CompState } from "../tripCompetition.ts";

/** Every seat of the trip's rounds, and which rounds are turned on, in three small queries whatever the number of rounds. null = it couldn't be read. */
export async function loadSeats(tripId: string): Promise<{ seats: SeatLoad[]; turnedOn: Set<number> } | null> {
  const db = createSupabaseServiceRoleClient();
  const [rounds, groups] = await Promise.all([
    db.from("golf_trip_rounds").select("*").eq("golf_trip_id", tripId),
    db.from("scoring_groups").select("*").eq("golf_trip_id", tripId),
  ]);
  if (rounds.error || groups.error) return null;
  // turned_on_at arrives with golf_trip_round_moments.sql; before it no round counts as turned on.
  const roundRows = rounds.data as { id: string; round_number: number; turned_on_at?: string | null }[];
  const turnedOn = new Set(roundRows.filter((r) => r.turned_on_at).map((r) => r.round_number));
  const numberOf = new Map(roundRows.map((r) => [r.id, r.round_number]));
  const groupRows = groups.data as { id: string; golf_trip_round_id: string | null; started_at?: string | null }[];
  // A group that has started counts as a start for each of its players (tripScoring.ts playerStarted).
  const groupStart = new Map(groupRows.map((g) => [g.id, g.started_at ?? null]));
  const roundOfGroup = new Map(groupRows.flatMap((g) => {
    const n = g.golf_trip_round_id ? numberOf.get(g.golf_trip_round_id) : undefined;
    return n === undefined ? [] : [[g.id, n] as const];
  }));
  if (!roundOfGroup.size) return { seats: [], turnedOn };
  const players = await db.from("scoring_group_players").select("*").in("group_id", [...roundOfGroup.keys()]);
  if (players.error) return null;
  const seats: SeatLoad[] = (players.data as { group_id: string; profile_id: string; submitted_at: string | null; started_at?: string | null }[])
    .map((p) => ({ round: roundOfGroup.get(p.group_id)!, id: p.profile_id, submittedAt: p.submitted_at, startedAt: p.started_at ?? groupStart.get(p.group_id) ?? null }));
  return { seats, turnedOn };
}

/**
 * Which of the trip's scheduled rounds are official (index 0 = the first round): the organizer finished them (owner
 * 2026-12-31). null = it couldn't be read: the caller keeps its own fallback and never guesses "finished".
 * The rule is lib/platform/roundState/state.ts; this only fetches the seats.
 */
export async function loadRoundsFinished(trip: SavedGolfTrip, setup: TripSetupSnapshot): Promise<boolean[] | null> {
  const loaded = await loadSeats(trip.trip.id);
  return loaded && roundsFinished(trip, setup, loaded.seats);
}

/** The rounds waiting for the organizer's Finish Round (finishQueue in finished.ts). null = it couldn't be read. */
export async function loadFinishQueue(trip: SavedGolfTrip, setup: TripSetupSnapshot): Promise<FinishItem[] | null> {
  const loaded = await loadSeats(trip.trip.id);
  return loaded && finishQueue(trip, setup, loaded.seats, loaded.turnedOn);
}

/** The finish list and where the trip competition stands, from one read of the seats. null = it couldn't be read. */
export async function loadFinishBoard(trip: SavedGolfTrip, setup: TripSetupSnapshot): Promise<{ rounds: FinishItem[]; comp: CompState } | null> {
  const loaded = await loadSeats(trip.trip.id);
  return loaded && { rounds: finishQueue(trip, setup, loaded.seats, loaded.turnedOn), comp: compState(trip, setup, loaded.seats, loaded.turnedOn) };
}

/**
 * Has the organizer finished this round? Read from the saved settings alone (one query), for places that hold only a
 * trip id (a notification, a score edit). false when it can't be read: nothing is announced or locked on a guess.
 */
export async function loadRoundStamped(tripId: string, roundNumber: number): Promise<boolean> {
  const { data, error } = await createSupabaseServiceRoleClient().from("golf_trip_setup").select("settings, basis").eq("golf_trip_id", tripId).maybeSingle();
  const row = data as { settings: Record<string, unknown> | null; basis: TripSetupSnapshot["basis"] | null } | null;
  if (error || !row?.settings || !row.basis) return false;
  try { return roundStamped(row.settings, row.basis, roundNumber); } catch { return false; }
}
