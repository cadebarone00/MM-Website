import type { GolfCoordinate, GolfCourse } from "../domain";
import type { CourseMapState, CoverageSeed } from "./courseMapStore";
import {
  effectiveLayers, featuresForHole, MAP_FEATURE_KINDS, mergeCourseFeatures, osmFeaturesOf,
  type CourseMapFeature, type FeatureSource, type LayerSource, type MapFeatureKind,
} from "./features";
import { autoHoleLine } from "./measurements";

/**
 * What the HQ Courses pages (and later the app's GPS route) show for one course: the imported course + our saved map
 * data, merged by the layer rule (features.ts), with our scorecard fixes laid over the imported numbers.
 */

/** Round Wrapped's course card needs this many drawn holes. */
export const MIN_WRAPPED_HOLES = 9;
/** What a hole needs before GPS works on it. The hole line is made automatically from the other two. */
export const REQUIRED_KINDS: MapFeatureKind[] = ["tee", "green", "hole_line"];

export interface ChecklistItem { kind: MapFeatureKind; count: number; source: FeatureSource | null; required: boolean }
export interface HoleTee { teeSetKey: string; name: string; color?: string; yardage?: number }
export interface HoleView {
  number: number;
  par: number;
  strokeIndex?: number;
  /** Scorecard tees (one per tee set), not the mapped tee boxes: those are in `features`. */
  tees: HoleTee[];
  /** The shapes to show on this hole, whole-course shapes included, plus an auto hole line when none is stored. */
  features: CourseMapFeature[];
  checklist: ChecklistItem[];
  /** Has at least one tee and one green. */
  gpsReady: boolean;
}
export interface CourseView {
  id: string;
  name: string;
  city?: string;
  state?: string;
  location: GolfCoordinate | null;
  holeCount: number;
  teeSets: { key: string; name: string; color?: string }[];
  holes: HoleView[];
  layers: Record<MapFeatureKind, LayerSource>;
  /** Kinds OpenStreetMap has any shape of on this course (shown or not): replacing one of these needs a yes first. */
  osmKinds: MapFeatureKind[];
  version: number;
  /** False until supabase/course_map_features.sql has been run: nothing of ours can be saved yet. */
  setUp: boolean;
  /** Any OpenStreetMap shape is being shown, so its credit must be too. */
  showsOsm: boolean;
}
export interface CoverageRow extends CoverageSeed { scorecard: boolean; mappedHoles: number; wrapped: boolean }

/** `state` null = our tables don't exist yet: OpenStreetMap's shapes only. */
export function buildCourseView(course: GolfCourse, state: CourseMapState | null): CourseView {
  const osm = osmFeaturesOf(course);
  const merged = mergeCourseFeatures(osm, state?.features ?? [], state?.layers ?? {});
  const fixes = state?.scorecardOverrides ?? [];
  const setColor = new Map(course.teeSets.map((set) => [set.id, set.color]));

  const holes = course.holes.map((hole): HoleView => {
    const fix = (teeSetKey: string) => fixes.find((o) => o.holeNumber === hole.number && o.teeSetKey === teeSetKey);
    const strokeIndex = fix("")?.strokeIndex ?? hole.strokeIndex;
    const tees = hole.tees.filter((tee) => tee.teeSetId).map((tee): HoleTee => {
      const color = tee.color ?? setColor.get(tee.teeSetId!);
      const yardage = fix(tee.teeSetId!)?.yardage ?? tee.yardage;
      return { teeSetKey: tee.teeSetId!, name: tee.name, ...(color !== undefined && { color }), ...(yardage !== undefined && { yardage }) };
    });
    const own = featuresForHole(merged, hole.number);
    const line = autoHoleLine(hole.number, own);
    const features = line ? [...own, line] : own;
    const checklist = MAP_FEATURE_KINDS.map((kind): ChecklistItem => {
      const of = features.filter((f) => f.kind === kind);
      return { kind, count: of.length, source: of[0]?.source ?? null, required: REQUIRED_KINDS.includes(kind) };
    });
    const has = (kind: MapFeatureKind) => features.some((f) => f.kind === kind);
    return { number: hole.number, par: fix("")?.par ?? hole.par, ...(strokeIndex !== undefined && { strokeIndex }), tees, features, checklist, gpsReady: has("tee") && has("green") };
  });

  return {
    id: course.id, name: course.name,
    ...(course.address.city && { city: course.address.city }), ...(course.address.state && { state: course.address.state }),
    location: course.location ?? null, holeCount: course.holeCount,
    teeSets: course.teeSets.map((set) => ({ key: set.id, name: set.name, ...(set.color !== undefined && { color: set.color }) })),
    holes, layers: effectiveLayers(state?.layers ?? {}), osmKinds: [...new Set(osm.map((f) => f.kind))],
    version: state?.version ?? 0, setUp: state !== null, showsOsm: merged.some((f) => f.source === "osm"),
  };
}

/** The three marks on the coverage board. */
export function coverageOf(view: CourseView): { scorecard: boolean; mappedHoles: number; wrapped: boolean } {
  const mappedHoles = view.holes.filter((h) => h.gpsReady).length;
  const scorecard = view.holeCount > 0 && view.holes.length >= view.holeCount
    && view.holes.every((h) => h.par > 0 && h.tees.some((t) => t.yardage !== undefined));
  return { scorecard, mappedHoles, wrapped: mappedHoles >= MIN_WRAPPED_HOLES };
}
