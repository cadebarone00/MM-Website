import { geometryPositions, toCoordinate, type CourseMapFeature, type Position } from "../courseMap/features";
import type { GolfCoordinate } from "../domain";
import { offsetByYards } from "../distance";
import { insideFeature, metersToOutline, polygonsOf } from "./lie";

/** Fitting a golf hole onto a phone screen. Screen x grows right, y grows down. */
export interface MapFrame {
  width: number;
  height: number;
  toScreen(p: GolfCoordinate): { x: number; y: number };
  toPoint(x: number, y: number): GolfCoordinate;
}

/** Same round earth as distance.ts, so a yard on screen is a yard in the distance labels, both ways. */
const METERS_PER_DEGREE = (6_371_008.8 * Math.PI) / 180;
const GREEN_MARGIN_YARDS = 5;
/** With no green mapped, frame this far around the pin. */
const NO_GREEN_YARDS = 20;

/** Fits `points` into the box with `padding`, rotated so `from` is at the bottom and `to` straight above it. */
export function mapFrame(points: GolfCoordinate[], from: GolfCoordinate, to: GolfCoordinate, size: { width: number; height: number }, padding: number): MapFrame {
  // Flat meters east (x) and north (y) of the first point (equirectangular; accurate over one golf hole).
  const origin = points[0] ?? from;
  const metersPerLng = METERS_PER_DEGREE * Math.cos((origin.lat * Math.PI) / 180);
  const toLocal = (p: GolfCoordinate) => ({ x: (p.lng - origin.lng) * metersPerLng, y: (p.lat - origin.lat) * METERS_PER_DEGREE });

  // Turn the map so from -> to points up (north-up = +y). No line, no turn.
  const a = toLocal(from), b = toLocal(to);
  const dx = b.x - a.x, dy = b.y - a.y;
  const turn = dx === 0 && dy === 0 ? 0 : Math.PI / 2 - Math.atan2(dy, dx);
  const cos = Math.cos(turn), sin = Math.sin(turn);
  const rotate = ({ x, y }: { x: number; y: number }) => ({ x: x * cos - y * sin, y: x * sin + y * cos });
  const unrotate = ({ x, y }: { x: number; y: number }) => ({ x: x * cos + y * sin, y: -x * sin + y * cos });

  const turned = [...points, from, to].map((p) => rotate(toLocal(p)));
  const start = rotate(a);
  // `from` sits on the center line, so the width needed is twice the furthest point to either side of it.
  const halfWidth = Math.max(...turned.map((p) => Math.abs(p.x - start.x)));
  const minY = Math.min(...turned.map((p) => p.y));
  const maxY = Math.max(...turned.map((p) => p.y));

  // One scale both ways (keeps the shape), the largest that fits inside the padding.
  const roomX = Math.max(1, size.width - 2 * padding), roomY = Math.max(1, size.height - 2 * padding);
  const fits = [halfWidth > 0 ? roomX / (2 * halfWidth) : Infinity, maxY > minY ? roomY / (maxY - minY) : Infinity];
  const best = Math.min(...fits);
  const scale = Number.isFinite(best) ? best : 1;

  const centerX = size.width / 2, bottom = size.height - padding;
  return {
    width: size.width,
    height: size.height,
    toScreen(p) {
      const r = rotate(toLocal(p));
      return { x: centerX + (r.x - start.x) * scale, y: bottom - (r.y - minY) * scale };
    },
    toPoint(x, y) {
      const local = unrotate({ x: start.x + (x - centerX) / scale, y: minY + (bottom - y) / scale });
      return { lat: origin.lat + local.y / METERS_PER_DEGREE, lng: origin.lng + local.x / metersPerLng };
    },
  };
}

/** The outline of the green that holds the pin, else the one whose outline is nearest it. Each MultiPolygon part counts on its own. */
function pinGreenOutline(features: CourseMapFeature[], pin: GolfCoordinate): Position[] | null {
  const parts = features.filter((f) => f.kind === "green").flatMap((f) =>
    polygonsOf(f).filter((rings) => rings[0]?.length).map((rings) => ({ outline: rings[0], shape: { ...f, geometry: { type: "Polygon" as const, coordinates: rings } } })));
  const holder = parts.find((p) => insideFeature(pin, p.shape));
  if (holder) return holder.outline;
  let nearest: (typeof parts)[number] | null = null, nearestMeters = Infinity;
  for (const part of parts) {
    const meters = metersToOutline(pin, part.shape);
    if (meters < nearestMeters) { nearest = part; nearestMeters = meters; }
  }
  return nearest?.outline ?? null;
}

const positionsOfKind = (features: CourseMapFeature[], kind: CourseMapFeature["kind"]) =>
  features.filter((f) => f.kind === kind).flatMap((f) => geometryPositions(f.geometry));

/** Tee, pin, hole line, fairway and green outline points: what the whole-hole view must show. */
export function holeFramePoints(features: CourseMapFeature[], tee: GolfCoordinate, pin: GolfCoordinate): GolfCoordinate[] {
  const green = pinGreenOutline(features, pin) ?? [];
  return [tee, pin, ...[...positionsOfKind(features, "hole_line"), ...positionsOfKind(features, "fairway"), ...green].map(toCoordinate)];
}

/** The green holding the pin, plus 5 yards all round (every outline point pushed 5 yards in eight directions). */
export function greenFramePoints(features: CourseMapFeature[], pin: GolfCoordinate): GolfCoordinate[] {
  const outline = pinGreenOutline(features, pin);
  const around = (p: GolfCoordinate, yards: number) => {
    const diagonal = yards / Math.SQRT2;
    return [[yards, 0], [-yards, 0], [0, yards], [0, -yards], [diagonal, diagonal], [diagonal, -diagonal], [-diagonal, diagonal], [-diagonal, -diagonal]]
      .map(([north, east]) => offsetByYards(p, north, east));
  };
  if (!outline) return [pin, ...around(pin, NO_GREEN_YARDS)];
  return [pin, ...outline.map(toCoordinate).flatMap((p) => around(p, GREEN_MARGIN_YARDS))];
}
