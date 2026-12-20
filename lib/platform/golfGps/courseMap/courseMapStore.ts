import type { GolfCoordinate } from "../domain";
import type { DatabaseCall } from "../repository/courseStore";
import type { SetupInput, TournamentSetup } from "../../../courseKit/tournamentSetup";
import type { CourseMapFeature, FeatureInput, LayerChoices, LayerSource, MapFeatureKind } from "./features";

/**
 * Storage for the Course Library's own map data: shapes we drew, layer choices, scorecard fixes (see
 * supabase/course_map_features.sql). Database-independent: the real one is wired in courseMapServer.ts; tests run the
 * SQL file in an in-memory Postgres.
 */

/** Our fix to a hole (teeSetKey "": par / stroke index) or to one tee's yardage, kept beside the imported scorecard. */
export interface ScorecardOverride { holeNumber: number; teeSetKey: string; par?: number; strokeIndex?: number; yardage?: number }
export interface CourseMapState {
  features: CourseMapFeature[];
  layers: LayerChoices;
  version: number;
  scorecardOverrides: ScorecardOverride[];
  /** Where the course is, when we pinned it ourselves (library courses come without a location). */
  location?: GolfCoordinate;
  /** The saved "GPS scoring ready" switch (supabase/course_gps_scoring_ready.sql). Missing = off. */
  gpsScoringReady?: boolean;
}
export interface FeatureRevision { revision: number; savedAt: string; savedBy: string; deleted: boolean }
/**
 * One course on the coverage board, as the database hands it over in a single call: what each hole has from the
 * imported data, the layer choices, and which holes our own shapes cover. courseView.ts turns it into the marks.
 */
export interface CoverageSeed {
  id: string; name: string; city: string | null; state: string | null; holeCount: number; playerRounds: number;
  holes: { number: number; yards: boolean; tee: boolean; green: boolean }[];
  layers: LayerChoices;
  balata: { kind: MapFeatureKind; holes: number[] }[];
}

/** A sponsor as stored (supabase/course_sponsors.sql). `courses` = how many saved course layouts have a piece showing it. */
export interface StoredSponsor { id: string; name: string; artPath: string; artWidth: number; artHeight: number; panelColor: string; updatedAt: string; courses: number }
/** What the server saves for a sponsor, every field already checked. Artwork fields left out on a change keep the current artwork. */
export interface SponsorSave { id: string; name: string; panelColor: string; artPath?: string; artWidth?: number; artHeight?: number }

type StoreErrorCode = "not_set_up" | "layer_is_osm" | "stale_revision" | "stale_setup" | "not_found" | "sponsor_not_found" | "failed";
export const NOT_SET_UP_MESSAGE = "Run supabase/course_map_features.sql to save your own shapes.";
export const TOURNAMENT_NOT_SET_UP_MESSAGE = "Run supabase/course_tournament_setups.sql to save tournament layouts.";
export const SPONSORS_NOT_SET_UP_MESSAGE = "Run supabase/course_sponsors.sql in the Supabase SQL Editor to add sponsors.";
const MESSAGES: Record<Exclude<StoreErrorCode, "failed">, string> = {
  not_set_up: NOT_SET_UP_MESSAGE,
  layer_is_osm: "This kind of shape is still OpenStreetMap's on this course. Replace the layer first.",
  stale_revision: "This shape changed. Reload.",
  stale_setup: "This layout changed. Reload.",
  not_found: "That shape doesn't exist any more.",
  sponsor_not_found: "That sponsor doesn't exist any more. Reload.",
};

/** Why the store refused, with words a page can show. */
export class CourseMapStoreError extends Error {
  constructor(readonly code: StoreErrorCode, message?: string) {
    super(message ?? MESSAGES[code as Exclude<StoreErrorCode, "failed">]);
    this.name = "CourseMapStoreError";
  }
}

export interface CourseMapStore {
  load(courseId: string): Promise<CourseMapState>;
  /** Saves a new shape, or a new revision of one when `input.id` is set. */
  saveFeature(courseId: string, input: FeatureInput, userId: string): Promise<CourseMapFeature>;
  deleteFeature(featureId: string, userId: string): Promise<void>;
  revisions(featureId: string): Promise<FeatureRevision[]>;
  restoreFeature(featureId: string, revision: number, userId: string): Promise<CourseMapFeature>;
  setLayer(courseId: string, kind: MapFeatureKind, source: LayerSource, userId: string): Promise<void>;
  saveScorecardOverride(courseId: string, override: ScorecardOverride, userId: string): Promise<void>;
  setLocation(courseId: string, location: GolfCoordinate, userId: string): Promise<void>;
  /** Saves the "GPS scoring ready" switch. The caller checks the course is fully drawn before turning it on. */
  setGpsScoringReady(courseId: string, ready: boolean): Promise<void>;
  coverageSeeds(): Promise<CoverageSeed[]>;
  /** The course's saved tournament layout (supabase/course_tournament_setups.sql), or null when it has none. */
  loadTournament(courseId: string): Promise<TournamentSetup | null>;
  /** Saves the whole layout. Refused (stale_setup) when it changed since the page loaded it. */
  saveTournament(courseId: string, input: SetupInput, userId: string): Promise<TournamentSetup>;
  /** The sponsor list, A to Z (supabase/course_sponsors.sql). */
  listSponsors(): Promise<StoredSponsor[]>;
  /** Adds (create) or changes a sponsor. On a change with new artwork, `oldArtPath` is the replaced file, to delete. */
  saveSponsor(input: SponsorSave, userId: string, create: boolean): Promise<{ sponsor: StoredSponsor; oldArtPath: string | null }>;
  /** Removes a sponsor. Returns its artwork's path, or null when there was no such sponsor. */
  removeSponsor(id: string): Promise<string | null>;
}

export function createCourseMapStore(call: DatabaseCall): CourseMapStore {
  const run = async <T>(fn: string, args: Record<string, unknown>): Promise<T> => {
    try {
      return await call(fn, args) as T;
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      if (text.includes("course_map_layer_is_osm")) throw new CourseMapStoreError("layer_is_osm");
      if (text.includes("course_map_stale_revision")) throw new CourseMapStoreError("stale_revision");
      if (text.includes("course_map_not_found")) throw new CourseMapStoreError("not_found");
      if (text.includes("course_tournament_stale")) throw new CourseMapStoreError("stale_setup");
      if (text.includes("course_sponsor_not_found")) throw new CourseMapStoreError("sponsor_not_found");
      if (/function .* does not exist|Could not find the function|relation .* does not exist|Could not find the table/i.test(text)) throw new CourseMapStoreError("not_set_up");
      throw new CourseMapStoreError("failed", `Course map storage failed: ${text}`);
    }
  };
  /** The tournament layout lives in its own SQL file, so "not set up" names that file. */
  const runSetup = async <T>(fn: string, args: Record<string, unknown>, message = TOURNAMENT_NOT_SET_UP_MESSAGE): Promise<T> => {
    try { return await run<T>(fn, args); } catch (error) {
      if (error instanceof CourseMapStoreError && error.code === "not_set_up") throw new CourseMapStoreError("not_set_up", message);
      throw error;
    }
  };
  /** The sponsors live in their own SQL file too. */
  const runSponsors = <T>(fn: string, args: Record<string, unknown>) => runSetup<T>(fn, args, SPONSORS_NOT_SET_UP_MESSAGE);
  return {
    load: (courseId) => run<CourseMapState>("get_course_map", { p_course: courseId }),
    saveFeature: (courseId, input, userId) => run<CourseMapFeature>("save_course_map_feature", { p_course: courseId, p_feature: input, p_user: userId }),
    deleteFeature: async (featureId, userId) => { await run("delete_course_map_feature", { p_feature: featureId, p_user: userId }); },
    revisions: (featureId) => run<FeatureRevision[]>("get_course_map_feature_revisions", { p_feature: featureId }),
    restoreFeature: (featureId, revision, userId) => run<CourseMapFeature>("restore_course_map_feature", { p_feature: featureId, p_revision: revision, p_user: userId }),
    setLayer: async (courseId, kind, source, userId) => { await run("set_course_map_layer", { p_course: courseId, p_kind: kind, p_source: source, p_user: userId }); },
    saveScorecardOverride: async (courseId, override, userId) => { await run("save_course_scorecard_override", { p_course: courseId, p_override: override, p_user: userId }); },
    setLocation: async (courseId, location, userId) => { await run("set_course_map_location", { p_course: courseId, p_lat: location.lat, p_lng: location.lng, p_user: userId }); },
    setGpsScoringReady: async (courseId, ready) => { await run("set_course_gps_scoring_ready", { p_course_id: courseId, p_ready: ready }); },
    coverageSeeds: () => run<CoverageSeed[]>("list_course_library_coverage", {}),
    loadTournament: async (courseId) => (await runSetup<TournamentSetup | null>("get_course_tournament_setup", { p_course: courseId })) ?? null,
    saveTournament: (courseId, input, userId) => runSetup<TournamentSetup>("save_course_tournament_setup", { p_course: courseId, p_setup: input, p_user: userId }),
    listSponsors: async () => (await runSponsors<StoredSponsor[] | null>("list_course_sponsors", {})) ?? [],
    saveSponsor: async (input, userId, create) => {
      const saved = await runSponsors<{ sponsor: StoredSponsor; oldArtPath: string | null }>("save_course_sponsor", { p_sponsor: input, p_user: userId, p_create: create });
      return { sponsor: saved.sponsor, oldArtPath: saved.oldArtPath ?? null };
    },
    removeSponsor: async (id) => (await runSponsors<string | null>("remove_course_sponsor", { p_id: id })) ?? null,
  };
}
