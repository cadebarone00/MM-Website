import { predictSettingsFrom } from "./tripHome.ts";

/**
 * Trip Settings → Competition On / Off + Restore to default (project_specs.md "Competition On / Off slider + Restore to
 * default", owner 2026-12-01). Each function returns a settings patch for useTripSetup's writeMany. A value of
 * `undefined` in a patch removes that setting when it's saved (JSON leaves it out).
 */

/** The switches that make a competition part of the trip. Off parks them here; On puts them back. */
export const PARKED_FIELDS = ["localCompetitionType", "skinsOn", "gameRounds", "predictSettings"] as const;
export type Patch = Record<string, unknown>;

const types = (values: Patch) => (values.localCompetitionType ?? {}) as { individual?: string | null; team?: string | null };
const hasGames = (values: Patch) => Object.values((values.gameRounds ?? {}) as Record<string, unknown[]>).some((ids) => Array.isArray(ids) && ids.length > 0);

/** Off when the switches are parked; otherwise On when a competition, Skins or a Game is set. */
export function competitionIsOn(values: Patch): boolean {
  if (values.competitionParked) return false;
  const t = types(values);
  return !!(t.team || t.individual || values.skinsOn === true || hasGames(values));
}

/** Off: copy the switches into competitionParked, then switch them off. Round formats, teams etc. stay as they are. */
export function parkCompetition(values: Patch): Patch {
  const parked: Patch = {};
  for (const field of PARKED_FIELDS) if (values[field] !== undefined) parked[field] = values[field];
  return {
    competitionParked: parked,
    localCompetitionType: { individual: null, team: null },
    skinsOn: false,
    gameRounds: {},
    predictSettings: { ...predictSettingsFrom(values), on: false },
  };
}

/** On: put the parked switches back exactly as they were (a field that wasn't set before is removed again). */
export function unparkCompetition(values: Patch): Patch {
  const parked = (values.competitionParked ?? {}) as Patch;
  const patch: Patch = { competitionParked: undefined };
  for (const field of PARKED_FIELDS) patch[field] = parked[field];
  return patch;
}

/** The default competition settings (owner-approved 2026-12-01). Teams, captains, draft and match results aren't touched. */
export const DEFAULT_COMPETITION: Patch = {
  localCompetitionType: { team: "2 Teams", individual: null },
  compFormats: {}, // every round back to the standard Singles · Match Play · Gross · 1 pt · no Nassau
  compRounds: {}, // every round in the competition
  skinsOn: false,
  predictSettings: { on: false, off: [] },
  gameRounds: {},
};

/** Restore to default: the defaults above (copied, so nothing shares the constant). */
export function defaultCompetitionPatch(): Patch {
  return JSON.parse(JSON.stringify(DEFAULT_COMPETITION)) as Patch;
}
