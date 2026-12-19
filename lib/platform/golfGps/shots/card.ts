import type { HolePenalties, ShotResult } from "@/lib/platform/playerRounds";
import { toCoordinate, type CourseMapFeature, type Position } from "../courseMap/features";
import type { GolfCoordinate } from "../domain";
import { bearingDegrees, distanceMeters } from "../distance";
import { insideFeature, metersToOutline, polygonsOf } from "./lie";
import { isWholeScore, shotStart, strokesFromShots, type HoleShots } from "./model";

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
  const strokes = pickedUp && isWholeScore(hole.typedStrokes) ? hole.typedStrokes : strokesFromShots(shots);

  // A putt is a shot that starts on the green. A fringe shot is not one.
  const puttCount = shots.filter((_, i) => shotStart(hole, i).lie === "green").length;
  const putts = pickedUp && puttCount === 0 ? null : puttCount;

  return { strokes, putts, fairway: fairwayResult(hole, par, features), green: greenResult(hole, par, features), penalties: penaltyFlags(hole) };
}

/**
 * Which side of the hole the ball is on: positive = left, negative = right, 0 = on the line.
 * Uses the hole line (the segment nearest the ball) when the hole has one, else the straight tee-to-pin line.
 */
function fairwaySide(hole: HoleShots, features: CourseMapFeature[], ball: GolfCoordinate): number {
  const path = features.find((f) => f.kind === "hole_line" && f.geometry.type === "LineString" && f.geometry.coordinates.length >= 2);
  if (!path || path.geometry.type !== "LineString") return sideOfLine(hole.tee, hole.pin, ball);
  const points = path.geometry.coordinates.map(toCoordinate);
  let best = { distance: Infinity, side: 0 };
  for (let i = 0; i < points.length - 1; i++) {
    // Flat meters with the ball at the origin.
    const a = localMeters(ball, points[i]), b = localMeters(ball, points[i + 1]);
    const dx = b.x - a.x, dy = b.y - a.y;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / lengthSquared));
    const distance = Math.hypot(a.x + t * dx, a.y + t * dy);
    if (distance < best.distance) best = { distance, side: dy * a.x - dx * a.y };
  }
  return best.side;
}

function fairwayResult(hole: HoleShots, par: number, features: CourseMapFeature[]): ShotResult | null {
  const first = hole.shots[0];
  if (par <= 3 || !first) return null;
  if (first.holed || first.lie === "green") return "center";
  if (!first.end || !first.lie) return null;
  if (first.lie === "fairway") return "center";
  const side = fairwaySide(hole, features, first.end);
  return side > 0 ? "left" : side < 0 ? "right" : null;
}

/** The outline ring of the green shape that holds the pin, else the one whose outline is nearest it. A MultiPolygon is judged part by part. */
function greenOutline(features: CourseMapFeature[], pin: GolfCoordinate): Position[] | null {
  const parts = features.filter((f) => f.kind === "green").flatMap((f) =>
    polygonsOf(f).map((rings) => ({ outline: rings[0], shape: { ...f, geometry: { type: "Polygon" as const, coordinates: rings } } })));
  const holder = parts.find((p) => p.outline && insideFeature(pin, p.shape));
  const nearest = parts.reduce<(typeof parts)[number] | null>((best, p) => (best && metersToOutline(pin, best.shape) <= metersToOutline(pin, p.shape) ? best : p), null);
  return (holder ?? nearest)?.outline ?? null;
}

/** The middle of a green's outline: halfway across its bounding box (simple, and on the green for any normal shape). */
function outlineCenter(outline: Position[]): GolfCoordinate {
  const lngs = outline.map(([lng]) => lng), lats = outline.map(([, lat]) => lat);
  return { lat: (Math.min(...lats) + Math.max(...lats)) / 2, lng: (Math.min(...lngs) + Math.max(...lngs)) / 2 };
}

/**
 * Green in regulation counts strokes, not swings: regulation is par minus 2 strokes and a penalty uses one up.
 * Holed or on the green within regulation = "center"; otherwise the direction of the miss from the last shot within regulation.
 */
function greenResult(hole: HoleShots, par: number, features: CourseMapFeature[]): ShotResult | null {
  const regulation = par - 2;
  if (regulation < 1) return null;
  let strokes = 0, approach = -1;
  for (let i = 0; i < hole.shots.length; i++) {
    const shot = hole.shots[i];
    if (strokes + 1 > regulation) break;
    strokes += 1 + (shot.penalty ?? 0);
    if ((shot.holed || shot.lie === "green") && strokes <= regulation) return "center";
    approach = i;
  }
  if (approach < 0 || strokes < regulation) return null;

  const end = hole.shots[approach].end;
  const outline = greenOutline(features, hole.pin);
  if (!end || !outline) return null;

  const center = outlineCenter(outline);
  const start = shotStart(hole, approach).point;
  const line = localMeters(start, center);
  const lineLength = Math.hypot(line.x, line.y);
  if (lineLength === 0) return null;
  const miss = localMeters(center, end);
  // Along the line of play: past the center is long, before it is short. Across: left of the line is left.
  const along = (miss.x * line.x + miss.y * line.y) / lineLength;
  const across = (line.x * miss.y - line.y * miss.x) / lineLength;
  if (Math.abs(across) > Math.abs(along)) return across > 0 ? "left" : "right";
  return along > 0 ? "up" : "down";
}

function penaltyFlags(hole: HoleShots): HolePenalties {
  return { fairway: !!hole.shots[0]?.penalty, green: hole.shots.slice(1).some((s) => !!s.penalty) };
}
