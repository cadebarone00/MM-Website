import type { CourseView, HoleView } from "@/lib/platform/golfGps/courseMap/courseView";
import { coverageOf, MIN_WRAPPED_HOLES } from "@/lib/platform/golfGps/courseMap/courseView";
import { geometryPositions, toCoordinate, type CourseMapFeature, type MapFeatureKind, type Position } from "@/lib/platform/golfGps/courseMap/features";
import { OSM_ATTRIBUTION } from "@/lib/platform/golfGps/providers/openStreetMap/client";
import { projector } from "@/lib/platform/golfGps/providers/openStreetMap/geometry";
import c from "./coursePage.module.css";
import { featureColor, holeAxis } from "./HoleMap";

const WIDTH = 360, HEIGHT = 640, PADDING = 24;
const INK = "#5a1a24";
/** Back to front, so greens and bunkers sit on top of fairways and trees. */
const DRAW_ORDER: MapFeatureKind[] = ["course_boundary", "out_of_bounds", "trees", "bushes", "water", "penalty_area", "fairway", "cart_path", "bunker", "tee", "green", "hole_line", "tree"];

/**
 * The Wrapped tab: this hole drawn top-down from its shapes alone (no photo), tee at the bottom. A simple preview of
 * what Round Wrapped's course card will draw from the same shapes; the real card shows once 9 holes are mapped.
 */
export function HoleSketch({ view, hole }: { view: CourseView; hole: HoleView }) {
  const axis = holeAxis(hole);
  const own = hole.features.filter((f) => f.holes.includes(hole.number));
  if (!axis || !own.some((f) => f.kind === "tee") || !own.some((f) => f.kind === "green")) {
    return <div className={c.comingSoon}><strong>Map the tee and green first</strong><p>The Wrapped picture is drawn from the hole&apos;s shapes. Draw them on the Map tab.</p></div>;
  }

  // Flat meters around the tee, turned so the direction of play points up the page.
  const project = projector(axis.start);
  const turn = (axis.bearing * Math.PI) / 180, cos = Math.cos(turn), sin = Math.sin(turn);
  const flat = (p: Position) => { const { x, y } = project(toCoordinate(p)); return { x: x * cos - y * sin, y: x * sin + y * cos }; };
  const all = own.flatMap((f) => geometryPositions(f.geometry)).map(flat);
  const minX = Math.min(...all.map((p) => p.x)), maxX = Math.max(...all.map((p) => p.x)), minY = Math.min(...all.map((p) => p.y)), maxY = Math.max(...all.map((p) => p.y));
  const scale = Math.min((WIDTH - 2 * PADDING) / Math.max(maxX - minX, 1), (HEIGHT - 2 * PADDING) / Math.max(maxY - minY, 1));
  const offsetX = (WIDTH - (maxX - minX) * scale) / 2, offsetY = (HEIGHT - (maxY - minY) * scale) / 2;
  const point = (p: Position) => { const { x, y } = flat(p); return `${(offsetX + (x - minX) * scale).toFixed(1)},${(HEIGHT - offsetY - (y - minY) * scale).toFixed(1)}`; };
  const ringPath = (ring: Position[]) => `M${ring.map(point).join("L")}Z`;

  const draw = (f: CourseMapFeature) => {
    const g = f.geometry, color = featureColor(f);
    if (g.type === "Point") { const [x, y] = point(g.coordinates).split(","); return <circle key={f.id} cx={x} cy={y} r={5} fill={color} stroke={INK} strokeWidth={1.5} />; }
    if (g.type === "LineString") return <polyline key={f.id} points={g.coordinates.map(point).join(" ")} fill="none" stroke={f.kind === "hole_line" ? INK : color} strokeWidth={f.kind === "hole_line" ? 1.5 : 3} strokeDasharray={f.kind === "hole_line" ? "5 5" : undefined} strokeLinecap="round" />;
    const parts = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    const outlineOnly = f.kind === "course_boundary" || f.kind === "out_of_bounds";
    return <path key={f.id} d={parts.map((rings) => rings.map(ringPath).join("")).join("")} fillRule="evenodd" fill={outlineOnly ? "none" : color} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" strokeDasharray={outlineOnly ? "6 4" : undefined} />;
  };

  const { mappedHoles } = coverageOf(view);
  return <figure className={c.sketch}>
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={WIDTH} height={HEIGHT} role="img" aria-label={`Hole ${hole.number} drawn from its mapped shapes, tee at the bottom`}>
      <rect width={WIDTH} height={HEIGHT} rx={14} fill="#fbf8f1" />
      {DRAW_ORDER.flatMap((kind) => own.filter((f) => f.kind === kind)).map(draw)}
      <text x={PADDING} y={PADDING + 6} fill={INK} fontSize={15} fontWeight={600}>Hole {hole.number}</text>
      <text x={PADDING} y={PADDING + 24} fill={INK} fontSize={11} opacity={0.75}>Par {hole.par}</text>
    </svg>
    <figcaption>
      Preview only. The real Wrapped card shows once {MIN_WRAPPED_HOLES} holes are mapped (this course: {mappedHoles}/{view.holeCount}).
      {own.some((f) => f.source === "osm") && <> {OSM_ATTRIBUTION}.</>}
    </figcaption>
  </figure>;
}
