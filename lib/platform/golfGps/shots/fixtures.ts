import { offsetByYards } from "../distance";
import { toPosition, type CourseMapFeature, type MapFeatureKind, type Position } from "../courseMap/features";
import type { HoleShots, Shot } from "./model";

/** A made-up hole shared by the shot-engine tests: tee at the origin, green 340 to 360 yards due north. */
export const TEE = { lat: 33.8, lng: -116.4 };
/** The point `north` yards north and `east` yards east of the tee. */
export const at = (north: number, east: number) => offsetByYards(TEE, north, east);
export const PIN = at(350, 0);

export const ring = (north0: number, north1: number, east0: number, east1: number): Position[] =>
  [at(north0, east0), at(north0, east1), at(north1, east1), at(north1, east0), at(north0, east0)].map(toPosition);
/** A rectangle shape, `north0..north1` yards north of the tee and `east0..east1` yards east. */
export const rect = (kind: MapFeatureKind, north0: number, north1: number, east0: number, east1: number, id: string = kind): CourseMapFeature =>
  ({ id, kind, source: "balata", geometry: { type: "Polygon", coordinates: [ring(north0, north1, east0, east1)] }, holes: [1] });

export const GREEN = rect("green", 340, 360, -10, 10);
export const HOLE: CourseMapFeature[] = [
  rect("tee", -10, 10, -10, 10),
  rect("fairway", 150, 300, -20, 20),
  GREEN,
  rect("bunker", 345, 350, 10, 16),
  rect("water", 200, 220, 15, 35),
  rect("trees", 150, 300, -60, -25),
];

/** Hole 1 of the fixture with these shots dropped and no ending yet. */
export const holeOf = (shots: Shot[]): HoleShots => ({ hole: 1, tee: TEE, pin: PIN, shots, ending: null });
