import type { SetupValues } from "./savedTripSetup";

/** "setters": chosen pin setters (and organizers) save the shared tee and pin markers. "own": every player marks their own. */
export type TeesAndPinsMode = "setters" | "own";
export const MAX_PIN_SETTERS = 8;
export interface TripGpsSettings { teesAndPins: TeesAndPinsMode; pinSetters: string[]; requireGpsScoring: boolean }

export const PROFILE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reads the three settings out of a trip's saved setup. Missing or bad values fall back to { teesAndPins: "own", pinSetters: [], requireGpsScoring: false }. */
export function tripGpsSettings(values: SetupValues | null | undefined): TripGpsSettings {
  const saved = values ?? {};
  const ids = Array.isArray(saved.pinSetters) ? saved.pinSetters.filter((id): id is string => typeof id === "string" && PROFILE_ID.test(id)) : [];
  return {
    teesAndPins: saved.teesAndPins === "setters" ? "setters" : "own",
    pinSetters: [...new Set(ids)].slice(0, MAX_PIN_SETTERS),
    requireGpsScoring: saved.requireGpsScoring === true,
  };
}

/** May this profile save a shared marker? Pin setters mode only: a listed setter, or the organizer / co-organizer. */
export function maySetSharedMarkers(settings: TripGpsSettings, profileId: string, isOrganizer: boolean): boolean {
  return settings.teesAndPins === "setters" && (isOrganizer || settings.pinSetters.includes(profileId));
}
