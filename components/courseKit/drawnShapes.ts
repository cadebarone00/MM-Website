import * as T from "three";
import type { CourseView } from "../../lib/platform/golfGps/courseMap/courseView";
import { resample, SHAPE_COLORS, SHAPE_LEGEND, shapeLines, type ShapeKind } from "../../lib/courseKit/drawnShapes";
import type { StageTools } from "../dev/scenery/scene";

export { resample, SHAPE_COLORS, SHAPE_LEGEND, shapeLines, type ShapeKind };

// Pictures lie 0.2 m above the ground; the outlines float another 0.5 m above that so they are never buried.
const ABOVE_GROUND = 0.7;
const MAX_STEP_M = 4;

/**
 * The HQ-drawn shapes as colored outlines on the 3D ground, so the owner can see they line up.
 * The caller adds `group` to the scene (and removes it), and asks for a redraw; `dispose` only frees memory.
 */
export function createDrawnShapes(view: CourseView, tools: StageTools): { group: T.Group; dispose(): void } {
  const group = new T.Group();
  group.name = "drawnShapes";
  const materials = new Map<ShapeKind, T.LineBasicMaterial>();
  const geometries: T.BufferGeometry[] = [];
  const materialFor = (kind: ShapeKind) => {
    let m = materials.get(kind);
    if (!m) { m = new T.LineBasicMaterial({ color: SHAPE_COLORS[kind], depthTest: false, transparent: true }); materials.set(kind, m); }
    return m;
  };
  for (const line of shapeLines(view)) {
    const meters = line.path.map((p) => tools.local(p));
    const dense = resample(meters, MAX_STEP_M, line.closed);
    if (dense.length < 2) continue;
    const points = dense.map(([x, north]) => new T.Vector3(x, tools.groundAt(x, north) + ABOVE_GROUND, -north));
    const geometry = new T.BufferGeometry().setFromPoints(points);
    geometries.push(geometry);
    const object = line.closed ? new T.LineLoop(geometry, materialFor(line.kind)) : new T.Line(geometry, materialFor(line.kind));
    object.renderOrder = 15;
    object.name = `drawn:${line.kind}:${line.id}`;
    group.add(object);
  }
  return {
    group,
    dispose() {
      group.clear();
      for (const g of geometries) g.dispose();
      for (const m of materials.values()) m.dispose();
      geometries.length = 0; materials.clear();
    },
  };
}
