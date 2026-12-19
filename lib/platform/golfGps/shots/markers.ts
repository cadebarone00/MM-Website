import type { CourseMapFeature, MapFeatureKind } from "../courseMap/features";
import type { GolfCoordinate } from "../domain";
import { distanceMeters } from "../distance";
import { outlineCenter, polygonsOf } from "./lie";

export type MarkerKind = "tee" | "pin";
export type MarkerScope = "trip" | "play";
export const MAX_MARKER_METERS_FROM_COURSE = 5000;

export interface HoleMarker {
  id: string;
  hole: number;
  kind: MarkerKind;
  point: GolfCoordinate;
  /** true = set for everyone in the round (pin setters mode); false = this player's own. */
  shared: boolean;
  setBy: { profileId: string; name: string };
  setAt: string;
  /** Starts at 1; each deliberate change adds 1. */
  revision: number;
}
export interface MarkerInput { hole: number; kind: MarkerKind; point: GolfCoordinate }

/** A marker from untrusted input. null = refuse it. */
export function parseMarkerInput(raw: unknown): MarkerInput | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { hole, kind, lat, lng } = raw as Record<string, unknown>;
  if (typeof hole !== "number" || !Number.isInteger(hole) || hole < 1 || hole > 18) return null;
  if (kind !== "tee" && kind !== "pin") return null;
  if (typeof lat !== "number" || !Number.isFinite(lat) || lat < -90 || lat > 90) return null;
  if (typeof lng !== "number" || !Number.isFinite(lng) || lng < -180 || lng > 180) return null;
  if (lat === 0 && lng === 0) return null;
  return { hole, kind, point: { lat, lng } };
}

/** Too far from the course to be real. `courseLocation` null = cannot tell, allow it. */
export function markerTooFar(point: GolfCoordinate, courseLocation: GolfCoordinate | null): boolean {
  return courseLocation !== null && distanceMeters(point, courseLocation) > MAX_MARKER_METERS_FROM_COURSE;
}

/** The markers a player scores hole `hole` against: their own when they have one, else the shared one. */
export function markersForHole(markers: HoleMarker[], hole: number): { tee: HoleMarker | null; pin: HoleMarker | null } {
  const pick = (kind: MarkerKind) => {
    const here = markers.filter((m) => m.hole === hole && m.kind === kind);
    return here.find((m) => !m.shared) ?? here.find((m) => m.shared) ?? null;
  };
  return { tee: pick("tee"), pin: pick("pin") };
}

/** Where the draggable markers start: the middle of the hole's tee box and of its green (null when the shape is missing). */
export function defaultMarkerSpots(features: CourseMapFeature[]): { tee: GolfCoordinate | null; pin: GolfCoordinate | null } {
  const middleOf = (kind: MapFeatureKind): GolfCoordinate | null => {
    for (const feature of features.filter((f) => f.kind === kind)) {
      const outline = polygonsOf(feature)[0]?.[0];
      if (outline && outline.length > 0) return outlineCenter(outline);
    }
    return null;
  };
  return { tee: middleOf("tee"), pin: middleOf("green") };
}
