import type { GolfCoordinate } from "../domain";
import { distanceMeters } from "../distance";

/** Within this many yards of a green's outline (and outside it) is the fringe. */
export const FRINGE_YARDS = 1.5;

export type Lie = "tee" | "fairway" | "rough" | "fringe" | "green" | "sand" | "water" | "penalty_area" | "out_of_bounds";
export type HoleEnding = "holed" | "picked_up";

export interface Shot {
  /** Where the ball stopped. null = lost ball (no spot). */
  end: GolfCoordinate | null;
  /**
   * What `end` is on. null with a lost ball. "green" only after the player answered "Putting? Yes".
   * After "Putting? No" on a dot that is physically on the green, the app stores "fringe": not a putt, not a green hit.
   */
  lie: Lie | null;
  /** The mapped kind under the dot when it adds detail to the lie (trees, bushes). */
  surface?: "trees" | "bushes";
  /** Penalty strokes added by this shot (water, penalty area, out of bounds, lost). */
  penalty?: 1 | 2;
  /** Lost / OB: the next shot is played again from where this one started. */
  replay?: boolean;
  /** After a water or penalty-area drop: where the NEXT shot is played from, when it is not `end`. */
  drop?: GolfCoordinate;
  /** What the drop spot is on, read by lieAt when the player places it. Missing = rough. */
  dropLie?: Lie;
  /** The ball went in (the player tapped the pin). `end` equals the pin. */
  holed?: boolean;
  /** The club hit (one of `CLUBS` in flight.ts when set from the shot details sheet). */
  club?: string;
  /** Shot details: the flight's highest point in feet, 5 to 150. Missing = guessed from the shot's length. */
  apexFeet?: number;
  /**
   * Shot details: the shape, -1 to 1. 0 = straight. Negative = starts LEFT of the straight line (seen from behind the
   * ball) and works back right; positive = starts RIGHT and works back left. Missing = straight.
   */
  curve?: number;
  // Reserved, unused (the shot details sheet stores `apexFeet` and `curve` instead).
  flight?: "low" | "stock" | "high";
  shape?: "straight" | "fade" | "draw";
  curveYards?: number;
  miss?: "low" | "high";
}

export interface HoleShots {
  hole: number;
  /** The marker spots these shots were placed against, copied in. */
  tee: GolfCoordinate;
  pin: GolfCoordinate;
  shots: Shot[];
  ending: HoleEnding | null;
  /** Picked up / Conceded only: the score the player typed in the rundown. */
  typedStrokes?: number;
  /** The score for this hole was typed on the card (never GPS scored, or changed on the card afterwards); the dots are kept. */
  manual?: boolean;
}

/** A score that can be trusted as a stroke count: a whole number, 1 or more. */
export function isWholeScore(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1;
}

/** Where shot `index` (0-based) was played from, and the lie there. */
export function shotStart(hole: HoleShots, index: number): { point: GolfCoordinate; lie: Lie } {
  // A lost / OB shot is replayed from where it started, so walk back past any in a row.
  let i = index;
  while (i > 0 && hole.shots[i - 1]?.replay) i--;
  if (i === 0) return { point: hole.tee, lie: "tee" };
  const prev = hole.shots[i - 1];
  if (prev.drop) return { point: prev.drop, lie: prev.dropLie ?? "rough" };
  if (prev.end && prev.lie) return { point: prev.end, lie: prev.lie };
  return { point: hole.tee, lie: "tee" };
}

/** Shots dropped plus every penalty stroke. */
export function strokesFromShots(shots: Shot[]): number {
  return shots.reduce((total, shot) => total + 1 + (shot.penalty ?? 0), 0);
}

/** The score a GPS hole's shots give: the typed one on a Picked up / Conceded hole that has one, else shots plus penalties. */
export function gpsStrokes(hole: HoleShots): number {
  return hole.ending === "picked_up" && isWholeScore(hole.typedStrokes) ? hole.typedStrokes : strokesFromShots(hole.shots);
}

/** Whole yards, or whole feet when `onGreen`. */
export function pinDistance(point: GolfCoordinate, pin: GolfCoordinate, onGreen: boolean): { value: number; unit: "yd" | "ft" } {
  const meters = distanceMeters(point, pin);
  return onGreen ? { value: Math.round(meters / 0.3048), unit: "ft" } : { value: Math.round(meters / 0.9144), unit: "yd" };
}
