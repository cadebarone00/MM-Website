import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { SavedGolfTrip } from "../golfTripCreate.ts";
import type { TripSetupSnapshot } from "../savedTripSetup.ts";
import { roundsFinished, type SeatLoad } from "./finished.ts";

/**
 * Which of the trip's scheduled rounds are finished (index 0 = the first round), read in three small queries whatever
 * the number of rounds. null = it couldn't be read: the caller keeps its own fallback and never guesses "finished".
 * The rule is lib/platform/roundState/state.ts; this only fetches the seats.
 */
export async function loadRoundsFinished(trip: SavedGolfTrip, setup: TripSetupSnapshot): Promise<boolean[] | null> {
  const db = createSupabaseServiceRoleClient(), tripId = trip.trip.id;
  const [rounds, groups] = await Promise.all([
    db.from("golf_trip_rounds").select("id, round_number").eq("golf_trip_id", tripId),
    db.from("scoring_groups").select("id, golf_trip_round_id").eq("golf_trip_id", tripId),
  ]);
  if (rounds.error || groups.error) return null;
  const numberOf = new Map((rounds.data as { id: string; round_number: number }[]).map((r) => [r.id, r.round_number]));
  const roundOfGroup = new Map((groups.data as { id: string; golf_trip_round_id: string | null }[]).flatMap((g) => {
    const n = g.golf_trip_round_id ? numberOf.get(g.golf_trip_round_id) : undefined;
    return n === undefined ? [] : [[g.id, n] as const];
  }));
  if (!roundOfGroup.size) return roundsFinished(trip, setup, []);
  const players = await db.from("scoring_group_players").select("group_id, profile_id, submitted_at").in("group_id", [...roundOfGroup.keys()]);
  if (players.error) return null;
  const seats: SeatLoad[] = (players.data as { group_id: string; profile_id: string; submitted_at: string | null }[])
    .map((p) => ({ round: roundOfGroup.get(p.group_id)!, id: p.profile_id, submittedAt: p.submitted_at }));
  return roundsFinished(trip, setup, seats);
}
