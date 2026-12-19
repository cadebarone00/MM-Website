import type { HolePenalties, ShotResult } from "@/lib/platform/playerRounds";
import type { CourseMapFeature } from "../courseMap/features";
import { featureCenter } from "../courseMap/measurements";
import type { GolfCoordinate } from "../domain";
import { bearingDegrees, distanceMeters } from "../distance";
import { shotStart, strokesFromShots, type HoleShots } from "./model";

export interface HoleCard {
  strokes: number;
  putts: number | null;
  fairway: ShotResult | null;
  green: ShotResult | null;
  penalties: HolePenalties;
}

/** Meters east and north of `from` (flat map; accurate over one golf hole). */
function localMeters(from: GolfCoordinate, to: GolfCoordinate): { x: number; y: number } {
  const meters = distanceMeters(from, to);
  const radians = (bearingDegrees(from, to) * Math.PI) / 180;
  return { x: meters * Math.sin(radians), y: meters * Math.cos(radians) };
}

/** Positive when `ball` is left of the line `start` to `aim`, negative when right. */
function sideOfLine(start: GolfCoordinate, aim: GolfCoordinate, ball: GolfCoordinate): number {
  const line = localMeters(start, aim);
  const toBall = localMeters(start, ball);
  return line.x * toBall.y - line.y * toBall.x;
}

/** `features` = the hole's shapes. Fills exactly the fields the card already has. */
export function holeCardFromShots(hole: HoleShots, par: number, features: CourseMapFeature[]): HoleCard {
  const { shots } = hole;
  const pickedUp = hole.ending === "picked_up";
  const strokes = pickedUp && hole.typedStrokes !== undefined ? hole.typedStrokes : strokesFromShots(shots);

  // A putt is a shot that starts on the green. A fringe shot is not one.
  const puttCount = shots.filter((_, i) => shotStart(hole, i).lie === "green").length;
  const putts = pickedUp && puttCount === 0 ? null : puttCount;

  return { strokes, putts, fairway: fairwayResult(hole, par), green: greenResult(hole, par, features), penalties: penaltyFlags(hole) };
}

function fairwayResult(hole: HoleShots, par: number): ShotResult | null {
  const first = hole.shots[0];
  if (par <= 3 || !first || !first.end || !first.lie) return null;
  if (first.lie === "fairway") return "center";
  return sideOfLine(hole.tee, hole.pin, first.end) > 0 ? "left" : "right";
}

function greenResult(hole: HoleShots, par: number, features: CourseMapFeature[]): ShotResult | null {
  const regulation = par - 2;
  if (regulation < 1) return null;
  const inRegulation = hole.shots.slice(0, regulation);
  if (inRegulation.some((s) => s.holed || s.lie === "green")) return "center";

  const shot = hole.shots[regulation - 1];
  const greenShape = features.find((f) => f.kind === "green");
  if (!shot || !shot.end || !greenShape) return null;

  const center = featureCenter(greenShape);
  const start = shotStart(hole, regulation - 1).point;
  const line = localMeters(start, center);
  const lineLength = Math.hypot(line.x, line.y);
  if (lineLength === 0) return null;
  const miss = localMeters(center, shot.end);
  // Along the line of play: past the center is long, before it is short. Across: left of the line is left.
  const along = (miss.x * line.x + miss.y * line.y) / lineLength;
  const across = (line.x * miss.y - line.y * miss.x) / lineLength;
  if (Math.abs(across) > Math.abs(along)) return across > 0 ? "left" : "right";
  return along > 0 ? "up" : "down";
}

function penaltyFlags(hole: HoleShots): HolePenalties {
  return { fairway: !!hole.shots[0]?.penalty, green: hole.shots.slice(1).some((s) => !!s.penalty) };
}
