import "server-only";
import { randomUUID } from "node:crypto";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { SavedGolfTrip } from "./golfTripCreate";
import { setupPlan, validSetup, type TripSetupSnapshot } from "./savedTripSetup";
import { tripHasCompetition } from "./tripCompetition.ts";

/**
 * Start Trip Comp / End Trip Comp on the server (owner 2026-12-31, lib/platform/tripCompetition.ts).
 */

/**
 * Can a round be turned on or started yet? False only when the trip has a competition the organizer has not started
 * and no round is on yet (a trip already under way counts as started). Read with three small queries; if any of it
 * can't be read the answer is true, so a hiccup never stops golf.
 */
export async function competitionAllowsRounds(tripId: string): Promise<boolean> {
  try {
    const db = createSupabaseServiceRoleClient();
    const [trip, setup, on] = await Promise.all([
      db.from("golf_trips").select("includes_tournament").eq("id", tripId).maybeSingle(),
      db.from("golf_trip_setup").select("settings").eq("golf_trip_id", tripId).maybeSingle(),
      db.from("golf_trip_rounds").select("round_number").eq("golf_trip_id", tripId).not("turned_on_at", "is", null).limit(1),
    ]);
    if (trip.error || setup.error || on.error || !trip.data) return true;
    const values = (setup.data as { settings?: unknown } | null)?.settings;
    if (!validSetup(values)) return true;
    const settings = values as Record<string, unknown>;
    if (!tripHasCompetition((trip.data as { includes_tournament?: unknown }).includes_tournament, settings)) return true;
    return settings.compStarted === true || (on.data ?? []).length > 0;
  } catch { return true; }
}

/** Does "The trip is final" wait for End Trip Comp on this trip? (It has a competition.) False when it can't be read. */
export async function tripFinalWaitsForComp(tripId: string): Promise<boolean> {
  try {
    const db = createSupabaseServiceRoleClient();
    const [trip, setup] = await Promise.all([
      db.from("golf_trips").select("includes_tournament").eq("id", tripId).maybeSingle(),
      db.from("golf_trip_setup").select("settings").eq("golf_trip_id", tripId).maybeSingle(),
    ]);
    const values = (setup.data as { settings?: unknown } | null)?.settings;
    if (trip.error || setup.error || !trip.data || !validSetup(values)) return false;
    return tripHasCompetition((trip.data as { includes_tournament?: unknown }).includes_tournament, values as Record<string, unknown>);
  } catch { return false; }
}

/**
 * Saves the competition's marks on the trip's latest settings, the same way the app's own settings save does (one
 * all-or-nothing call, checked against the settings' revision). Null = saved; else what to tell the organizer.
 */
export async function saveCompMarks(trip: SavedGolfTrip, profileId: string, snapshot: TripSetupSnapshot, marks: { compStarted?: boolean; compEnded?: boolean }): Promise<string | null> {
  if (!snapshot.available) return "Trip setup storage is not installed yet.";
  const values = { ...(snapshot.values as Record<string, unknown>), ...marks };
  if (!validSetup(values)) return "Couldn't save that. Try again.";
  try {
    const plan = setupPlan(trip, snapshot.basis, values);
    const { error } = await createSupabaseServiceRoleClient().rpc("save_golf_trip_setup", {
      p_profile: profileId, p_trip: trip.trip.id, p_revision: snapshot.revision, p_write: randomUUID(), p_settings: values,
      p_basis: snapshot.basis, p_arrival: plan.arrival, p_departure: plan.departure, p_capacity: plan.capacity, p_rounds: plan.rounds,
    });
    if (error) { console.error("Saving the trip competition mark failed:", error.code, error.message); return "Couldn't save that. Someone may have just changed the trip's settings. Try again."; }
    return null;
  } catch (error) {
    console.error("Saving the trip competition mark failed:", error instanceof Error ? error.message : error);
    return "Couldn't save that. Try again.";
  }
}
