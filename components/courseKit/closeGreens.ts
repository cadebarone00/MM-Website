/**
 * Greens up close on the enhanced 3D (owner 2026-12-20; rules in project_specs.md, "Greens up close"). The whole-course
 * scene drapes one aerial photo over ground on a 4 m grid, which is a smear when the view is standing on a green. Here
 * every green gets its real shape back from the 1 m laser survey (public/course-terrain, the same file the course kit
 * and the putt test use), and the green of the hole being watched is drawn as its own fine, sharp surface: drawn grass
 * that never blurs, light and shadow from the real slopes, and a grid that bends with the ground when asked for.
 *
 * One rule keeps everything honest: `groundAt` here IS the ground on a green. The ball, the tracers, the cup and the
 * people all ask the same function, so nothing floats above the surface or sinks into it.
 */
import * as T from "three";
import type { CourseView } from "@/lib/platform/golfGps/courseMap/courseView";
import { createHeightAt, type TerrainTile } from "@/lib/courseKit/terrain";
import type { StageTools } from "@/components/dev/scenery/scene";
import { insideDistance } from "@/components/dev/scenery/bunkers";

/** How far past a green's edge its fine surface reaches (the collar and a little rough), fading out over the last part. */
const COLLAR_M = 3.6, FADE_M = 2.2, FRINGE_M = 1.2;
/** Meters between the fine surface's points, and between the lines of the slope grid. */
const STEP_M = 0.35, GRID_M = 1.5;
/** The fine surface sits this far above the survey (the scene's own ground pictures sit 0.2 m above its coarse ground). */
const LIFT_M = 0.3, CLEAR_M = 0.22;
const METERS = (Math.PI * 6371008.8) / 180;
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

type Green = { id: string; holes: number[]; ring: number[][]; minX: number; maxX: number; minN: number; maxN: number; offset: number };
export type CloseGreens = {
  /** The ground at (x, north) when the spot is on a green or its collar; null anywhere else. */
  groundAt(x: number, north: number): number | null;
  /** Draws the fine surface for this hole's green (and takes the last one away). Null = none. */
  show(hole: number | null): void;
  /** The slope grid on the green that is showing. */
  setSlopes(on: boolean): void;
  dispose(): void;
};

/** A small tiling picture of fine grass grain, so the surface is never one flat color however close the view is. */
function grainTexture(): T.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f1f1f1"; g.fillRect(0, 0, 256, 256);
  let seed = 11;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 5200; i++) {
    const shade = 205 + Math.floor(random() * 50);
    g.fillStyle = `rgb(${shade},${shade},${shade})`;
    g.fillRect(random() * 256, random() * 256, 1 + random() * 1.6, 1 + random() * 2.6);
  }
  const map = new T.CanvasTexture(c);
  map.wrapS = map.wrapT = T.RepeatWrapping; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  return map;
}

/**
 * `coarse` is the scene's own ground (x, north), before any green was given its real shape. `tools.groundAt` may
 * already point at this module's ground, so the scene's own function is handed in.
 */
export function createCloseGreens(tools: StageTools, view: CourseView, tile: TerrainTile, coarse: (x: number, north: number) => number): CloseGreens {
  // The survey, asked by scene position: scene (x, north) to [lng, lat] to the survey's own flat coordinates.
  const origin: [number, number] = [tile.west, tile.south], cos = Math.cos((origin[1] * Math.PI) / 180);
  const surveyAt = createHeightAt({ ...tile, fadeM: 0 }, origin);
  const survey = (x: number, north: number) => { const [lng, lat] = tools.lngLat([x, north]); return surveyAt((lng - origin[0]) * METERS * cos, -(lat - origin[1]) * METERS); };

  // Every green drawn in HQ, once (a shared green is listed under two holes).
  const greens = new Map<string, Green>();
  for (const hole of view.holes) for (const feature of hole.features) {
    if (feature.kind !== "green" || feature.geometry.type !== "Polygon") continue;
    const had = greens.get(feature.id);
    if (had) { if (!had.holes.includes(hole.number)) had.holes.push(hole.number); continue; }
    const ring = feature.geometry.coordinates[0].map((p) => tools.local(p) as number[]);
    if (ring.length < 4) continue;
    const xs = ring.map((p) => p[0]), ns = ring.map((p) => p[1]);
    // The survey and the scene measure height from different floors: the difference is found once per green, at its edge points and middle.
    const probes = [...ring, [xs.reduce((a, b) => a + b, 0) / xs.length, ns.reduce((a, b) => a + b, 0) / ns.length]];
    const offset = probes.reduce((sum, p) => sum + coarse(p[0], p[1]) - survey(p[0], p[1]), 0) / probes.length;
    greens.set(feature.id, { id: feature.id, holes: [hole.number], ring, minX: Math.min(...xs) - COLLAR_M, maxX: Math.max(...xs) + COLLAR_M, minN: Math.min(...ns) - COLLAR_M, maxN: Math.max(...ns) + COLLAR_M, offset });
  }
  const list = [...greens.values()];

  /** The real ground on one green: the survey's shape, kept clear of the scene's ground pictures, eased back onto the coarse ground across the collar. */
  const on = (green: Green, x: number, north: number, inside: number) => {
    const base = coarse(x, north), real = Math.max(base + CLEAR_M, survey(x, north) + green.offset + LIFT_M);
    return base + smooth(-COLLAR_M, -0.5, inside) * (real - base);
  };
  function groundAt(x: number, north: number): number | null {
    for (const green of list) {
      if (x < green.minX || x > green.maxX || north < green.minN || north > green.maxN) continue;
      const inside = insideDistance(green.ring, x, north);
      if (inside > -COLLAR_M) return on(green, x, north, inside);
    }
    return null;
  }

  // ---- The fine surface of the green being watched.
  const grain = grainTexture();
  const grass = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, map: grain, roughness: 0.95 });
  const gridLook = new T.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.34, depthTest: true });
  const group = new T.Group(); group.name = "close-greens";
  tools.scene.add(group);
  let shown: { hole: number; geometries: T.BufferGeometry[]; grid: T.LineSegments[] } | null = null, slopes = false;
  const putting = new T.Color("#86a857"), fringe = new T.Color("#6b9347"), rough = new T.Color("#5f8440"), tint = new T.Color();

  function build(green: Green) {
    const cols = Math.max(2, Math.ceil((green.maxX - green.minX) / STEP_M)), rows = Math.max(2, Math.ceil((green.maxN - green.minN) / STEP_M));
    const count = (cols + 1) * (rows + 1), position = new Float32Array(count * 3), color = new Float32Array(count * 4), uv = new Float32Array(count * 2), depth = new Float32Array(count);
    // Mowing lines: 2.4 m bands across the green, at an angle of its own.
    const turn = (green.minX * 0.37 + green.minN * 0.61) % Math.PI, ax = Math.cos(turn), an = Math.sin(turn);
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
      const i = r * (cols + 1) + c, x = green.minX + ((green.maxX - green.minX) * c) / cols, north = green.minN + ((green.maxN - green.minN) * r) / rows;
      const inside = insideDistance(green.ring, x, north);
      depth[i] = inside;
      position[i * 3] = x; position[i * 3 + 1] = on(green, x, north, inside) + 0.012; position[i * 3 + 2] = -north;
      const band = Math.floor((x * ax + north * an) / 2.4) % 2 === 0 ? 1.045 : 0.955;
      tint.copy(inside > 0 ? putting : inside > -FRINGE_M ? fringe : rough);
      if (inside > 0) tint.multiplyScalar(band);
      color[i * 4] = tint.r; color[i * 4 + 1] = tint.g; color[i * 4 + 2] = tint.b;
      color[i * 4 + 3] = smooth(-COLLAR_M, -COLLAR_M + FADE_M, inside);
      uv[i * 2] = x / 1.3; uv[i * 2 + 1] = north / 1.3;
    }
    // Only the squares that show at all are kept.
    const index: number[] = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c, b = a + 1, d = a + cols + 1, e = d + 1;
      if (Math.max(depth[a], depth[b], depth[d], depth[e]) <= -COLLAR_M) continue;
      index.push(a, b, d, b, e, d);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.BufferAttribute(position, 3));
    geometry.setAttribute("color", new T.BufferAttribute(color, 4));
    geometry.setAttribute("uv", new T.BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, grass);
    mesh.receiveShadow = true; mesh.renderOrder = 6; mesh.raycast = () => {};
    group.add(mesh);

    // The slope grid: lines every 1.5 m both ways, laid on the putting surface only, bending with it.
    const points: number[] = [], lift = 0.03;
    const line = (x0: number, n0: number, x1: number, n1: number) => {
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, n1 - n0) / 0.5));
      for (let k = 0; k < steps; k++) {
        const xa = x0 + ((x1 - x0) * k) / steps, na = n0 + ((n1 - n0) * k) / steps, xb = x0 + ((x1 - x0) * (k + 1)) / steps, nb = n0 + ((n1 - n0) * (k + 1)) / steps;
        const ia = insideDistance(green.ring, xa, na), ib = insideDistance(green.ring, xb, nb);
        if (ia <= 0 || ib <= 0) continue;
        points.push(xa, on(green, xa, na, ia) + lift, -na, xb, on(green, xb, nb, ib) + lift, -nb);
      }
    };
    for (let x = Math.ceil(green.minX / GRID_M) * GRID_M; x <= green.maxX; x += GRID_M) line(x, green.minN, x, green.maxN);
    for (let north = Math.ceil(green.minN / GRID_M) * GRID_M; north <= green.maxN; north += GRID_M) line(green.minX, north, green.maxX, north);
    const gridGeometry = new T.BufferGeometry();
    gridGeometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    const grid = new T.LineSegments(gridGeometry, gridLook);
    grid.renderOrder = 7; grid.visible = slopes; grid.raycast = () => {};
    group.add(grid);
    return { geometries: [geometry, gridGeometry], grid };
  }
  function clear() {
    if (!shown) return;
    group.clear(); shown.geometries.forEach((g) => g.dispose()); shown = null;
  }

  return {
    groundAt,
    show(hole) {
      if (shown?.hole === hole) return;
      clear();
      if (hole === null) { tools.redraw(); return; }
      const built = list.filter((green) => green.holes.includes(hole)).map(build);
      if (built.length) shown = { hole, geometries: built.flatMap((b) => b.geometries), grid: built.map((b) => b.grid) };
      tools.redraw();
    },
    setSlopes(next) { slopes = next; shown?.grid.forEach((grid) => { grid.visible = next; }); tools.redraw(); },
    dispose() { clear(); tools.scene.remove(group); grass.dispose(); gridLook.dispose(); grain.dispose(); },
  };
}
