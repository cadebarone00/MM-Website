import { distanceMeters } from "../distance";
import { shotStart, type HoleShots } from "./model";

/**
 * One ball flight, used twice (design .superpowers/sdd/gps-replay/design.md, "One flight shape, used twice"): the
 * phone's shot details preview draws it from behind the ball, and the website's replay lays the SAME path on the hole
 * between the shot's real start and end. Pure: no React, nothing node-only.
 */

/** Every club a shot can be hit with, longest to shortest (What's in the bag picks from these, owner 2026-12-31). */
export const CLUBS = [
  "Driver", "Mini Driver", "2 Wood", "3 Wood", "4 Wood", "1 Iron", "2 Hybrid", "5 Wood", "Driving Iron", "2 Iron", "3 Hybrid", "7 Wood", "Hybrid", "3 Iron",
  "4 Hybrid", "9 Wood", "4 Iron", "5 Hybrid", "11 Wood", "5 Iron", "6 Hybrid", "6 Iron", "7 Hybrid", "7 Iron", "8 Iron", "9 Iron",
  "PW", "46°", "48°", "50°", "GW", "52°", "54°", "56°", "SW", "58°", "60°", "LW", "62°", "64°",
] as const;
export type Club = (typeof CLUBS)[number];
/** What the shot details sheet offers a player with no bag, in order. */
export const DEFAULT_CLUBS: readonly Club[] = ["Driver", "3 Wood", "5 Wood", "Hybrid", "3 Iron", "4 Iron", "5 Iron", "6 Iron", "7 Iron", "8 Iron", "9 Iron", "PW", "GW", "SW", "LW"];

/** The height slider: all the way down and all the way up, in feet of apex. */
export const APEX_MIN_FEET = 5;
export const APEX_MAX_FEET = 150;
/** At curve 1 (or -1) the ball leaves this many degrees off the straight line. */
export const CURVE_START_DEGREES = 8;

const FEET_TO_METERS = 0.3048;
const YARD_METERS = 0.9144;
/** Where along the flight the ball is highest (share of the way). */
const PEAK_AT = 0.55;
/** Height shape t^k (1 - t), with k chosen so it peaks at PEAK_AT: k / (k + 1) = PEAK_AT. */
const RISE = PEAK_AT / (1 - PEAK_AT);
const RISE_TOP = Math.pow(PEAK_AT, RISE) * (1 - PEAK_AT);

/** A good amateur's stock apex for each club, in feet. */
const STOCK_APEX: Record<Club, number> = {
  Driver: 95, "Mini Driver": 92, "2 Wood": 90, "3 Wood": 90, "4 Wood": 90, "5 Wood": 90, "7 Wood": 93, "9 Wood": 95, "11 Wood": 97,
  Hybrid: 90, "2 Hybrid": 88, "3 Hybrid": 90, "4 Hybrid": 91, "5 Hybrid": 92, "6 Hybrid": 93, "7 Hybrid": 95,
  "Driving Iron": 78, "1 Iron": 78, "2 Iron": 82, "3 Iron": 85, "4 Iron": 87, "5 Iron": 89, "6 Iron": 92, "7 Iron": 94, "8 Iron": 97, "9 Iron": 100,
  PW: 90, GW: 87, SW: 84, LW: 80,
  "46°": 90, "48°": 89, "50°": 88, "52°": 87, "54°": 85, "56°": 84, "58°": 82, "60°": 80, "62°": 78, "64°": 76,
};

export function stockApexFeet(club: Club): number {
  return STOCK_APEX[club];
}

/** A height for a shot with none saved: about 1 foot per 2.2 yards of length, 5 to 110 feet. */
export function guessApexFeet(lengthMeters: number): number {
  const feet = lengthMeters / YARD_METERS / 2.2;
  return Math.min(110, Math.max(APEX_MIN_FEET, Number.isFinite(feet) ? feet : APEX_MIN_FEET));
}

export interface FlightInput {
  /** Straight-line distance from where the shot was played to where it finished. */
  lengthMeters: number;
  /** null = guessed from the length. */
  apexFeet: number | null;
  /** -1 to 1; null = straight. Negative starts left of the line (seen from behind the ball) and works back right. */
  curve: number | null;
  /** Rolls along the ground (a putt): no height, no bend. */
  roll: boolean;
}

/**
 * The ball's path, in METERS, from the start (0, 0, 0) to the end (lengthMeters, 0, 0): `along` = toward the target
 * on the straight line, `side` = off it (negative = left, seen from behind the ball), `up` = height. `steps` + 1
 * points (default 48 steps); the first is exactly the start and the last exactly the end.
 */
export function flightPath(input: FlightInput, steps = 48): { along: number; side: number; up: number }[] {
  const n = Math.max(1, Math.floor(steps));
  const length = Number.isFinite(input.lengthMeters) && input.lengthMeters > 0 ? input.lengthMeters : 0;
  const apexMeters = input.roll ? 0 : (input.apexFeet ?? guessApexFeet(length)) * FEET_TO_METERS;
  const curve = input.roll ? 0 : Math.min(1, Math.max(-1, input.curve ?? 0));
  const slope = Math.tan((curve * CURVE_START_DEGREES * Math.PI) / 180);
  const points: { along: number; side: number; up: number }[] = [];
  for (let i = 0; i <= n; i++) {
    if (i === 0) { points.push({ along: 0, side: 0, up: 0 }); continue; }
    if (i === n) { points.push({ along: length, side: 0, up: 0 }); continue; }
    const t = i / n;
    // Sideways: t - t^3 leaves the line at exactly `slope`, holds its start line, then bends back late onto the end.
    const side = slope === 0 ? 0 : slope * length * (t - t * t * t);
    const up = apexMeters === 0 ? 0 : (apexMeters * Math.pow(t, RISE) * (1 - t)) / RISE_TOP;
    points.push({ along: length * t, side, up });
  }
  return points;
}

/** The flight of shot `index` (0-based) from its real start to its end. null = no flight (no such shot, or a lost ball). */
export function shotFlightInput(hole: HoleShots, index: number): FlightInput | null {
  const shot = hole.shots[index];
  if (!shot || !shot.end) return null;
  const start = shotStart(hole, index);
  return {
    lengthMeters: distanceMeters(start.point, shot.end),
    apexFeet: shot.apexFeet ?? null,
    curve: shot.curve ?? null,
    roll: start.lie === "green",
  };
}

/** The shape's name for a person to read. */
export function curveLabel(curve: number | null): "Straight" | "Starts left" | "Starts right" {
  if (curve === null || !Number.isFinite(curve) || Math.abs(curve) < 0.05) return "Straight";
  return curve < 0 ? "Starts left" : "Starts right";
}
