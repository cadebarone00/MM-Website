import type { StageTools } from "@/components/dev/scenery/scene";
import { wholeCoursePath, type WholeCourseFile } from "@/components/dev/scenery/wholeCourse";
import { grandstandSpec, standDims, standRadius } from "@/lib/courseKit/grandstands";
import type { TournamentSetup } from "@/lib/courseKit/tournamentSetup";
import type { CourseObstacles } from "@/lib/courseKit/tvCameras";

/** What's in the way on this course (from the same file the 3D is built from), plus the layout's grandstands and tents. */
export async function loadObstacles(folder: string, tools: StageTools, layout: TournamentSetup | null): Promise<CourseObstacles> {
  const file = await fetch(wholeCoursePath(folder)).then((r) => r.json()) as WholeCourseFile;
  const flat = (p: number[]) => { const [x, north] = tools.local(p); return { x, z: -north }; };
  const rings = (kinds: string[]) => (file.shapes?.features ?? []).filter((f) => kinds.includes(f.properties.kind)).flatMap((f) =>
    f.geometry.type === "Polygon" ? [(f.geometry.coordinates as number[][][])[0].map(flat)] : f.geometry.type === "MultiPolygon" ? (f.geometry.coordinates as number[][][][]).map((p) => p[0].map(flat)) : []);
  const pieces = (layout?.pieces ?? []).filter((p) => p.kind !== "tee_spot" && p.kind !== "pin_spot" && !p.path).map((p) => {
    const { x, z } = flat(p.position), ground = tools.groundAt(x, -z), spec = p.stand ? grandstandSpec(p.stand) : null, dims = spec ? standDims(spec) : null;
    return { x, z, radius: spec ? standRadius(spec) : p.kind === "hospitality_tent" ? 8 : 3, from: ground, to: ground + (spec && dims ? (dims.wallH + spec.rows * 0.4 + 4) * spec.scale : 5) };
  });
  return {
    // A palm is a bare trunk with a small head; any other tree has leaves nearly to the ground.
    rounds: [...file.scenery.trees.map((t) => ({ x: t.x, z: -t.y, radius: Math.max(1, t.crown), from: t.base + t.height * (t.palm ? 0.75 : 0.12), to: t.base + t.height })), ...pieces],
    buildings: file.scenery.buildings.map((b) => { const outline = b.outline.map(([x, north]: number[]) => ({ x, z: -north })); return { outline, top: tools.groundAt(outline[0].x, -outline[0].z) + b.height + 1 }; }),
    wet: rings(["water", "bunker"]), water: rings(["water"]), greens: rings(["green"]),
  };
}
