import { createHash } from "node:crypto";
import { gpsScoringReadiness, type CourseView } from "./courseView";
import type { CourseMapFeature, MapFeatureKind, MapGeometry } from "./features";

/**
 * What the phone downloads once per course to draw a hole map and read lies: only the shapes GPS scoring uses, with
 * coordinates trimmed to 6 decimals (about 10 cm). The phone imports only the types from here (no server-only code).
 */

export interface GpsScoringHole { number: number; par: number; features: CourseMapFeature[] }
export interface GpsScoringCourse { ref: string; name: string; version: string; holes: GpsScoringHole[] }

const KEPT_KINDS: readonly MapFeatureKind[] = [
  "tee", "green", "hole_line", "fairway", "bunker", "water", "penalty_area", "trees", "bushes", "course_boundary", "out_of_bounds",
];

const round = (n: number) => Math.round(n * 1e6) / 1e6;
const roundDeep = <T>(value: T): T => (Array.isArray(value) ? value.map(roundDeep) : typeof value === "number" ? round(value) : value) as T;

function keptFeature(feature: CourseMapFeature): CourseMapFeature {
  return { id: feature.id, kind: feature.kind, source: feature.source, holes: feature.holes, geometry: { type: feature.geometry.type, coordinates: roundDeep(feature.geometry.coordinates) } as MapGeometry,
    ...(feature.teeSetKeys && { teeSetKeys: feature.teeSetKeys }), ...(feature.penaltyColor && { penaltyColor: feature.penaltyColor }) };
}

/** null = GPS scoring is not ready on this course (switch off, or no longer fully drawn). */
export function gpsScoringCourse(ref: string, view: CourseView): GpsScoringCourse | null {
  if (!view.gpsScoringReady || !gpsScoringReadiness(view).canTurnOn) return null;
  const holes = view.holes.map((hole): GpsScoringHole => ({
    number: hole.number, par: hole.par,
    features: hole.features.filter((f) => KEPT_KINDS.includes(f.kind)).map(keptFeature),
  }));
  const version = createHash("sha1").update(JSON.stringify(holes)).digest("hex").slice(0, 12);
  return { ref, name: view.name, version, holes };
}
