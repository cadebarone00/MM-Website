import { initialSetup, validSetup } from "@/lib/platform/savedTripSetup";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";

/**
 * Trip onboarding (project_specs.md "Trip onboarding = the trip's own Settings, as questions", owner 2026-12-16): nothing
 * is saved until Create Trip, but the onboarding reuses the REAL Settings pages (Golf Schedule, Competition). Those pages
 * save through /api/golf-trips/<id>/setup, so while the onboarding is open this pretend server answers every call for
 * DRAFT_TRIP_ID from memory (lib/api.ts asks it first). Create Trip then sends the draft's settings to the new real trip.
 * Any other call for the draft trip answers "not until the trip is created", never the real server.
 */
export const DRAFT_TRIP_ID = "draft-new-trip";

type Reply = { status: number; text: string };
/** A round's pars the organizer confirmed in the round screen: replayed on the real trip after Create Trip. */
export type DraftParsConfirm = Record<string, unknown>;
type Draft = { trip: SavedGolfTrip; values: Record<string, unknown>; revision: number; pars: DraftParsConfirm[] };
let draft: Draft | null = null;

/** The draft trip the Settings pages see (just the organizer, no rounds saved yet). */
export function draftTripRecord(o: { name: string; destination: string; startDate: string; endDate: string; profileId: string; displayName: string }): SavedGolfTrip {
  return {
    trip: {
      id: DRAFT_TRIP_ID, name: o.name || "New trip", destination: o.destination, start_date: o.startDate, end_date: o.endDate,
      expected_traveler_count: 1, golf_days: 0, planned_rounds: 0, includes_tournament: "no", lodging_plan: "no", flight_plan: "no",
      transportation_plan: "no", tournament_id: null, status: "planning", created_by: o.profileId, latitude: null, longitude: null, watch_code: null, trip_code: null,
    },
    members: [{ id: "draft-member", profileId: o.profileId, displayName: o.displayName || "You", email: null, role: "organizer", invitationStatus: "accepted", username: null, avatarUrl: null }],
    rounds: [],
  };
}

/**
 * Open (or re-open) the draft. `saved` = settings already filled in (Back, or the app reopened): kept, with the trip's
 * day count following the dates if they changed.
 */
export function startDraftTrip(trip: SavedGolfTrip, saved?: { values?: Record<string, unknown> | null; pars?: DraftParsConfirm[] }): void {
  const base = initialSetup(trip).values;
  const values = saved?.values && validSetup(saved.values) ? { ...saved.values, dayCount: base.dayCount } : base;
  draft = { trip, values, revision: draft?.revision ?? 0, pars: saved?.pars ?? draft?.pars ?? [] };
}
export function stopDraftTrip(): void { draft = null; }
/** What Create Trip sends: the settings and any confirmed pars. */
export function draftTripState(): { values: Record<string, unknown>; pars: DraftParsConfirm[] } | null {
  return draft ? { values: draft.values, pars: draft.pars } : null;
}
export function draftTripBasis() {
  return draft ? { startDate: draft.trip.trip.start_date, endDate: draft.trip.trip.end_date, rounds: [] } : null;
}

const json = (status: number, body: unknown): Reply => ({ status, text: JSON.stringify(body) });

/** The draft server's answer, or null when the call isn't for the draft trip (someone else answers). */
export function draftReply(path: string, method: string, body: unknown): Reply | null {
  const route = path.split("?")[0];
  const site = `/api/golf-trips/${DRAFT_TRIP_ID}`, app = `/api/app/golf-trips/${DRAFT_TRIP_ID}`;
  if (route !== site && route !== app && !route.startsWith(`${site}/`) && !route.startsWith(`${app}/`)) return null;
  if (!draft) return json(404, { ok: false, error: "This trip isn't being set up anymore." });
  const d = draft;

  if (route === `${site}/setup`) {
    if (method === "GET") return json(200, { values: d.values, revision: d.revision, basis: draftTripBasis() });
    if (method === "PUT") {
      const input = (body ?? {}) as { values?: unknown; revision?: unknown };
      if (!validSetup(input.values)) return json(400, { error: "Invalid settings." });
      if (input.revision !== d.revision) return json(409, { error: "Settings changed. Try again." });
      d.values = input.values as Record<string, unknown>;
      d.revision += 1;
      return json(200, { ok: true, revision: d.revision });
    }
  }
  if (route === `${site}/round-pars`) {
    if (method === "GET") return json(200, { snapshot: null });
    if (method === "POST") {
      const input = (body ?? {}) as Record<string, unknown>;
      if (input.action !== "confirm" || !Number.isInteger(input.round)) return json(400, { error: "Bad request." });
      d.pars = [...d.pars.filter((p) => p.round !== input.round), input];
      return json(200, { ok: true });
    }
  }
  if (method === "GET" && route === `${app}/co-captains`) return json(200, { roles: [] });
  if (method === "GET" && route === `${app}/co-organizers`) return json(200, { memberIds: [] });
  return json(409, { ok: false, error: "You can do this once the trip is created." });
}
