import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import courses3d from "@/public/course-3d/courses.json";
import type { SavedGolfTrip } from "./golfTripCreate";
import { holesNeedingShots } from "./golfGps/shots/complete";
import { loadSavedTripSetup } from "./savedTripSetupServer";
import { listRoundShots } from "./roundShotsServer";
import { gpsRound, pinSetterWarning } from "./tripGpsRounds";
import { DEFAULT_TRIP_TIME_ZONE, isTimeZone, localNow } from "@/lib/notifications/reminders";
import type { SetupBasis, SetupValues } from "./savedTripSetup";

/** The website's list of finished 3D courses, as the server sees it. */
export const COURSES_3D: unknown = courses3d;

/** Holes this golfer still has to plot before submitting: empty when the round doesn't require GPS (or shots can't be read). */
export async function requiredGpsHoles(trip: SavedGolfTrip, groupId: string, profileId: string): Promise<number[]> {
  const group = await createSupabaseServiceRoleClient().from("scoring_groups").select("golf_trip_round_id, golf_trip_rounds(round_number)").eq("id", groupId).maybeSingle();
  const row = group.data as { golf_trip_round_id: string | null; golf_trip_rounds: { round_number: number } | { round_number: number }[] | null } | null;
  const round = Array.isArray(row?.golf_trip_rounds) ? row?.golf_trip_rounds[0] : row?.golf_trip_rounds;
  if (group.error || !row?.golf_trip_round_id || !round) return [];
  const setup = await loadSavedTripSetup(trip);
  if (!gpsRound(setup.values, setup.basis, COURSES_3D, round.round_number)?.required) return [];
  const saved = await listRoundShots(profileId, "trip", row.golf_trip_round_id);
  if (saved === "not_set_up") return [];
  const holes = Array.from({ length: 18 }, (_, i) => i + 1);
  return holesNeedingShots(holes.map((n) => saved.find((s) => s.hole === n) ?? null), holes);
}

/** The pin setter warning on the trip's own clock, for the app's pop-up. */
export async function pinSetterWarningNow(tripId: string, values: SetupValues, basis: SetupBasis) {
  const { data } = await createSupabaseServiceRoleClient().from("golf_trips").select("time_zone").eq("id", tripId).maybeSingle();
  const zone = (data as { time_zone: string | null } | null)?.time_zone;
  return pinSetterWarning(tripId, values, basis, COURSES_3D, localNow(isTimeZone(zone) ? zone : DEFAULT_TRIP_TIME_ZONE, new Date()));
}
