import tzlookup from "tz-lookup";

/**
 * A trip's time zone from where it is (owner 2026-12-31): the organizer picks a destination and the trip's time zone
 * follows it, so nobody has to remember to set one. The server decides "today's round", tee time reminders, the Live
 * Activity countdown and Predict's day from this ONE zone for every player (a phone asleep in a pocket can't be asked).
 * Looked up offline from the place's spot on the map: no outside service, no key. Null = no spot, or it can't be read.
 */
export function timeZoneForPlace(latitude: number | null | undefined, longitude: number | null | undefined): string | null {
  if (typeof latitude !== "number" || typeof longitude !== "number" || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  try {
    const zone = tzlookup(latitude, longitude);
    // Only a zone this server can really tell the time in (the same check the reminders make).
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return /^[A-Za-z]+(\/[A-Za-z0-9_+-]+){1,2}$/.test(zone) ? zone : null;
  } catch { return null; }
}
