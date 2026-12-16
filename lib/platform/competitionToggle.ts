import { predictSettingsFrom } from "./tripHome.ts";

/**
 * Trip Settings → Competition On / Off + Restore to default (project_specs.md "Competition On / Off slider + Restore to
 * default", owner 2026-12-01). Each function returns a settings patch for useTripSetup's writeMany. A value of
 * `undefined` in a patch removes that setting when it's saved (JSON leaves it out).
 */

/** The switches that make a competition part of the trip. Off parks them here; On puts them back. */
export const PARKED_FIELDS = ["localCompetitionType", "competitionTypeParked", "skinsOn", "gameRounds", "predictSettings"] as const;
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

/** Turn one competition type on/off while keeping its last selected format available for the next time it is enabled. */
export function setCompetitionTypeEnabled(values: Patch, kind: "team" | "individual", enabled: boolean): Patch {
  const current = types(values);
  const parked = (values.competitionTypeParked ?? {}) as { team?: string | null; individual?: string | null };
  const format = current[kind];
  if (enabled) return {
    localCompetitionType: { ...current, [kind]: format ?? parked[kind] ?? (kind === "team" ? "2 Teams" : "Stroke Play") },
    ...(parked[kind] ? { competitionTypeParked: { ...parked, [kind]: undefined } } : {}),
  };
  return {
    localCompetitionType: { ...current, [kind]: null },
    ...(format ? { competitionTypeParked: { ...parked, [kind]: format } } : {}),
  };
}

/** Enable just one type after the master switch was parked, keeping the other types and side games off. */
export function enableCompetitionType(values: Patch, kind: "team" | "individual"): Patch {
  const parkedMaster = (values.competitionParked ?? {}) as Patch;
  const parkedTypes = (parkedMaster.localCompetitionType ?? {}) as { team?: string | null; individual?: string | null };
  const cachedTypes = { ...((values.competitionTypeParked ?? {}) as { team?: string | null; individual?: string | null }), ...((parkedMaster.competitionTypeParked ?? {}) as { team?: string | null; individual?: string | null }) };
  const selected = parkedTypes[kind] ?? cachedTypes[kind] ?? (kind === "team" ? "2 Teams" : "Stroke Play");
  const other: "team" | "individual" = kind === "team" ? "individual" : "team";
  const otherFormat = parkedTypes[other] ?? cachedTypes[other];
  return {
    competitionParked: undefined,
    localCompetitionType: { ...types(values), [kind]: selected, [other]: null },
    competitionTypeParked: { ...cachedTypes, ...(otherFormat ? { [other]: otherFormat } : {}), [kind]: undefined },
    skinsOn: false,
    gameRounds: {},
    predictSettings: { ...predictSettingsFrom(values), on: false },
  };
}

/** The default competition settings (owner-approved 2026-12-01). Teams, captains, draft and match results aren't touched. */
export const DEFAULT_COMPETITION: Patch = {
  competitionParked: undefined,
  competitionTypeParked: {},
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
