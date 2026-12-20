import type { GolfCoordinate, GolfCourse } from "../domain";
import type { CourseMapState, CoverageSeed } from "./courseMapStore";
import {
  effectiveLayers, featuresForHole, MAP_FEATURE_KINDS, mergeCourseFeatures, osmFeaturesOf,
  type CourseMapFeature, type FeatureSource, type LayerSource, type MapFeatureKind,
} from "./features";
import { insideFeature, polygonsOf } from "../shots/lie";
import { autoHoleLine, featureCenter } from "./measurements";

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
  /** Our own pin when we set one, else the imported course's location, else null (the map can't open on it yet). */
  location: GolfCoordinate | null;
  /** Where the scorecard numbers came from: our own course files, GolfCourseAPI, or not recorded. */
  scorecardSource: "balata" | "golf_course_api" | "unknown";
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
  /** The saved "GPS scoring ready" switch. GPS scoring is really on only when this AND gpsScoring.canTurnOn are true. */
  gpsScoringReady: boolean;
  /** What the course still needs before the switch may be turned on. */
  gpsScoring: GpsScoringReadiness;
}
export interface GpsScoringProblem { hole: number; missing: ("tee" | "green" | "hole_line" | "fairway")[] }
export interface GpsScoringReadiness { canTurnOn: boolean; problems: GpsScoringProblem[]; boundaryProblem: string | null }
export interface CoverageMarks { scorecard: boolean; mappedHoles: number; wrapped: boolean }
export interface CoverageRow extends CoverageMarks { id: string; name: string; city: string | null; state: string | null; holeCount: number; playerRounds: number }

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

  const provided = (provider: string) => course.sources.some((source) => source.provider === provider);
  const gpsScoring = gpsScoringReadiness({ holes });
  return {
    id: course.id, name: course.name,
    ...(course.address.city && { city: course.address.city }), ...(course.address.state && { state: course.address.state }),
    location: state?.location ?? course.location ?? null,
    scorecardSource: provided("golf_course_api") ? "golf_course_api" : provided("maroon") ? "balata" : "unknown",
    holeCount: course.holeCount,
    teeSets: course.teeSets.map((set) => ({ key: set.id, name: set.name, ...(set.color !== undefined && { color: set.color }) })),
    holes, layers: effectiveLayers(state?.layers ?? {}), osmKinds: [...new Set(osm.map((f) => f.kind))],
    version: state?.version ?? 0, setUp: state !== null, showsOsm: merged.some((f) => f.source === "osm"),
    gpsScoringReady: state?.gpsScoringReady === true, gpsScoring,
  };
}

const BOUNDARY_PROBLEM = "The course boundary doesn't cover every hole. Finish it or remove it.";

/**
 * What a course needs before GPS scoring can be switched on. Every hole: a tee, a green and a hole line (the automatic
 * one counts); every par 4 and 5 also a fairway. A course boundary, if there is one, must hold every hole's tee and green
 * middles: a half-drawn boundary would read the rest of the course as out of bounds.
 */
export function gpsScoringReadiness(view: Pick<CourseView, "holes">): GpsScoringReadiness {
  const problems: GpsScoringProblem[] = [];
  for (const hole of view.holes) {
    const has = (kind: MapFeatureKind) => hole.features.some((f) => f.kind === kind);
    const missing = (["tee", "green", "hole_line", "fairway"] as const).filter((kind) => (kind !== "fairway" || hole.par >= 4) && !has(kind));
    if (missing.length > 0) problems.push({ hole: hole.number, missing });
  }

  const boundaries = new Map<string, CourseMapFeature>();
  for (const hole of view.holes) for (const f of hole.features) if (f.kind === "course_boundary" && polygonsOf(f).length > 0) boundaries.set(f.id, f);
  const covered = boundaries.size === 0 || view.holes.every((hole) => hole.features
    .filter((f) => f.kind === "tee" || f.kind === "green")
    .every((f) => { const middle = featureCenter(f); return [...boundaries.values()].some((b) => insideFeature(middle, b)); }));
  const boundaryProblem = covered ? null : BOUNDARY_PROBLEM;

  return { canTurnOn: view.holes.length > 0 && problems.length === 0 && boundaryProblem === null, problems, boundaryProblem };
}

/** The three marks on the coverage board. */
export function coverageOf(view: CourseView): CoverageMarks {
  const mappedHoles = view.holes.filter((h) => h.gpsReady).length;
  const scorecard = view.holeCount > 0 && view.holes.length >= view.holeCount
    && view.holes.every((h) => h.par > 0 && h.tees.some((t) => t.yardage !== undefined));
  return { scorecard, mappedHoles, wrapped: mappedHoles >= MIN_WRAPPED_HOLES };
}

/**
 * The same three marks, worked out from the board's one-call summary instead of the whole course (the board lists
 * every library course, so it can't load each one). Same layer rule: a kind switched to Balata counts only our shapes.
 */
export function coverageFromSeed(seed: CoverageSeed): CoverageMarks {
  const ours = (kind: MapFeatureKind, hole: number) => seed.balata.some((f) => f.kind === kind && (f.holes.length === 0 || f.holes.includes(hole)));
  const has = (kind: "tee" | "green", hole: CoverageSeed["holes"][number]) => (seed.layers[kind] === "balata" ? ours(kind, hole.number) : hole[kind]);
  const mappedHoles = seed.holes.filter((hole) => has("tee", hole) && has("green", hole)).length;
  const scorecard = seed.holeCount > 0 && seed.holes.length >= seed.holeCount && seed.holes.every((hole) => hole.yards);
  return { scorecard, mappedHoles, wrapped: mappedHoles >= MIN_WRAPPED_HOLES };
}
