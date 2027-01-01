import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { randomUUID } from "node:crypto";
import { timeZoneForPlace } from "./tripTimeZoneLookup.ts";
import { getPlace, searchPlaces } from "./location/locationService.ts";

/**
 * The trip's time zone follows its destination (owner 2026-12-31). The server reads where the destination is on the map
 * and saves that place's time zone on the trip, unless the organizer picked one by hand (then it is only recommended).
 * Before supabase/golf_trip_time_zone_source.sql is run there is no "picked by hand" mark: a trip that has a zone is
 * treated as picked by hand and nothing is ever set automatically, exactly as before.
 */
export type TripZone = {
  timeZone: string | null;
  /** The organizer chose it themselves: a new destination never overwrites it. */
  pickedByHand: boolean;
  /** The destination's own time zone; null = the destination has no spot on the map. */
  recommended: string | null;
  /** golf_trip_time_zone_source.sql is run (the zone can follow the destination). */
  follows: boolean;
  /** The trip's location as written, when it has no spot on the map (typed in, not picked): looked up by name instead. */
  typedDestination: string | null;
};

/**
 * A location that was typed in, not picked on the map ("Rancho Mirage, California"): the place search finds it and its
 * spot gives the time zone. Only asked when a trip has no time zone and no spot (once: the answer is then saved on the
 * trip). Null = no place search set up, nothing found, or it failed.
 */
async function timeZoneForName(destination: string): Promise<string | null> {
  try {
    const session = randomUUID();
    const found = await searchPlaces(destination.slice(0, 100), session);
    const first = found.ok ? found.data[0] : null;
    if (!first) return null;
    const place = await getPlace(first.placeId, session);
    return place.ok ? timeZoneForPlace(place.data.latitude, place.data.longitude) : null;
  } catch { return null; }
}

const MISSING = new Set(["42703", "PGRST204"]);

/** null = the trip (or the time zone column itself) can't be read. */
export async function loadTripZone(tripId: string): Promise<TripZone | null | "not_installed"> {
  const db = createSupabaseServiceRoleClient();
  const full = await db.from("golf_trips").select("time_zone, time_zone_by_hand, latitude, longitude, destination").eq("id", tripId).maybeSingle();
  type Row = { time_zone: string | null; time_zone_by_hand?: boolean | null; latitude: number | null; longitude: number | null; destination: string | null };
  let row = full.data as Row | null, follows = true;
  if (full.error) {
    if (!MISSING.has(full.error.code ?? "")) return null;
    // No "picked by hand" column yet: the old way.
    const old = await db.from("golf_trips").select("time_zone, latitude, longitude, destination").eq("id", tripId).maybeSingle();
    if (old.error) return MISSING.has(old.error.code ?? "") ? "not_installed" : null;
    row = old.data as Row | null; follows = false;
  }
  if (!row) return null;
  const timeZone = row.time_zone ?? null;
  const pickedByHand = follows ? row.time_zone_by_hand === true : timeZone !== null;
  const fromSpot = timeZoneForPlace(row.latitude === null ? null : Number(row.latitude), row.longitude === null ? null : Number(row.longitude));
  // A zone the app set itself came from the location (its spot, or its name looked up once), so it is still the recommended one.
  return { timeZone, pickedByHand, recommended: fromSpot ?? (pickedByHand ? null : timeZone), follows,
    typedDestination: fromSpot === null && row.destination?.trim() ? row.destination.trim() : null };
}

/**
 * Sets the trip's time zone from its destination, unless the organizer picked one by hand. A destination with no spot
 * on the map (typed in) is found by its name. Called after a trip is created, after its destination changes, and when its organizer opens the time
 * zone (so trips made before this existed are filled in). Never throws; answers the trip's zone as it now stands.
 */
export async function followDestination(tripId: string, opts: { /** The location was just changed: a typed one is looked up again even though the trip has a zone. */ changed?: boolean } = {}): Promise<TripZone | null | "not_installed"> {
  try {
    const loaded = await loadTripZone(tripId);
    if (!loaded || loaded === "not_installed" || !loaded.follows || loaded.pickedByHand) return loaded;
    // No spot on the map: find the typed location by name. Once (while the trip has no zone), and again when the
    // location has just been changed.
    const byName = loaded.typedDestination && (!loaded.timeZone || opts.changed) ? await timeZoneForName(loaded.typedDestination) : null;
    const zone = byName ? { ...loaded, recommended: byName } : loaded;
    if (!zone.recommended || zone.recommended === zone.timeZone) return zone;
    const { error } = await createSupabaseServiceRoleClient().from("golf_trips").update({ time_zone: zone.recommended }).eq("id", tripId).eq("time_zone_by_hand", false);
    return error ? zone : { ...zone, timeZone: zone.recommended };
  } catch (error) {
    console.error("Trip time zone could not follow its destination:", error instanceof Error ? error.message : error);
    return null;
  }
}

/** The organizer's own choice (`byHand`), or "use the recommended one" (`byHand` false). */
export async function saveTripZone(tripId: string, timeZone: string, byHand: boolean): Promise<"ok" | "not_installed" | "failed"> {
  const db = createSupabaseServiceRoleClient();
  const full = await db.from("golf_trips").update({ time_zone: timeZone, time_zone_by_hand: byHand }).eq("id", tripId);
  if (!full.error) return "ok";
  if (!MISSING.has(full.error.code ?? "")) return "failed";
  const old = await db.from("golf_trips").update({ time_zone: timeZone }).eq("id", tripId);
  return !old.error ? "ok" : MISSING.has(old.error.code ?? "") ? "not_installed" : "failed";
}
