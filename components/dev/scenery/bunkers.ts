/**
 * Real 3D bunkers (owner 2026-12-19): our traced bunkers dug into the ground with a raised grass lip, a steep face,
 * a sunken sand floor and shadow from the sun. The wide ground mesh (4 m squares) is too coarse for that, so it is
 * cut open inside each bunker and a fine bowl mesh fills the hole.
 * Coordinates: rings are x east / y north in meters; the mesh is three.js x east, y up, z = -north.
 */
import * as T from "three";

const CELL = 0.6;    // bowl mesh detail, meters
const COLLAR = 3;    // how far the raised lip spreads into the grass
const LIP = 0.45;    // lip height
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Meters from a point to the ring's edge: positive inside, negative outside. */
export function insideDistance(ring: number[][], x: number, y: number): number {
  let best = Infinity, inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[j], [bx, by] = ring[i], dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
    const t = len ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / len)) : 0;
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside ? best : -best;
}

/** Height change at a distance inside (+) or outside (-) the edge, for a bunker whose middle is `reach` m from its edge. */
export function bunkerProfile(d: number, reach: number): number {
  if (d <= -COLLAR) return 0;
  if (d <= 0) return LIP * (1 + d / COLLAR) ** 2;
  const depth = Math.min(1.7, Math.max(0.7, reach * 0.35)), face = Math.min(2.2, reach * 0.8);
  return LIP - (LIP + depth) * smooth(0, face, d);
}

/** One mesh with every bunker's bowl. `sun` points from the ground toward the sun (three.js axes). */
export function bunkerBowls(rings: number[][][], groundAt: (x: number, y: number) => number, sun: T.Vector3): T.BufferGeometry {
  const position: number[] = [], color: number[] = [], index: number[] = [];
  const flat = Math.hypot(sun.x, sun.z), sx = sun.x / flat, sy = -sun.z / flat, rise = sun.y / flat;
  for (const ring of rings) {
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
    const x0 = Math.min(...xs) - COLLAR - CELL, y0 = Math.min(...ys) - COLLAR - CELL;
    const W = Math.ceil((Math.max(...xs) + COLLAR - x0) / CELL) + 2, H = Math.ceil((Math.max(...ys) + COLLAR - y0) / CELL) + 2;
    const dist = new Float32Array(W * H), height = new Float32Array(W * H);
    let reach = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const d = insideDistance(ring, x0 + i * CELL, y0 + j * CELL);
      dist[j * W + i] = d; reach = Math.max(reach, d);
    }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) height[j * W + i] = groundAt(x0 + i * CELL, y0 + j * CELL) + bunkerProfile(dist[j * W + i], reach) + 0.28;
    const at = (i: number, j: number) => height[Math.min(H - 1, Math.max(0, Math.round(j))) * W + Math.min(W - 1, Math.max(0, Math.round(i)))];
    const ids = new Int32Array(W * H).fill(-1);
    const vertex = (i: number, j: number) => {
      const k = j * W + i;
      if (ids[k] >= 0) return ids[k];
      ids[k] = position.length / 3;
      position.push(x0 + i * CELL, height[k], -(y0 + j * CELL));
      // Shadow: is the lip between this spot and the sun? (soft edge)
      let over = 0;
      if (dist[k] > 0) for (let s = CELL; s < 4; s += CELL) over = Math.max(over, at(i + (sx * s) / CELL, j + (sy * s) / CELL) - height[k] - rise * s);
      const light = 1 - 0.5 * smooth(0, 0.35, over);
      // The face just under the lip is turf and dirt, not sand.
      const turf = dist[k] > 0 ? 1 - smooth(0.2, 1.1, dist[k]) : 0;
      color.push(light * (1 - 0.48 * turf), light * (1 - 0.42 * turf), light * (1 - 0.58 * turf));
      return ids[k];
    };
    for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
      const k = j * W + i;
      if (Math.max(dist[k], dist[k + 1], dist[k + W], dist[k + W + 1]) < -COLLAR) continue;
      const a = vertex(i, j), b = vertex(i + 1, j), c = vertex(i + 1, j + 1), d = vertex(i, j + 1);
      index.push(a, b, c, a, c, d);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

/** Part of a mesh (bunkers or roofs) textured by a straight-down picture centered at cx, cy: only what's under the picture. */
export function partUnder(source: T.BufferGeometry, cx: number, cy: number, w: number, h: number): T.BufferGeometry {
  const p = source.getAttribute("position"), uv = new Float32Array(p.count * 2), index: number[] = [], all = source.getIndex();
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - cx) / w + 0.5; uv[i * 2 + 1] = (-p.getZ(i) - cy) / h + 0.5; }
  const under = (i: number) => uv[i * 2] >= 0 && uv[i * 2] <= 1 && uv[i * 2 + 1] >= 0 && uv[i * 2 + 1] <= 1;
  const total = all ? all.count : p.count, at = (i: number) => (all ? all.getX(i) : i);
  for (let i = 0; i < total; i += 3) { const t = [at(i), at(i + 1), at(i + 2)]; if (t.every(under)) index.push(...t); }
  const geo = new T.BufferGeometry();
  for (const name of ["position", "color", "normal"]) { const a = source.getAttribute(name); if (a) geo.setAttribute(name, a); }
  geo.setAttribute("uv", new T.BufferAttribute(uv, 2));
  geo.setIndex(index);
  return geo;
}

/** Makes a ground material see-through inside the bunkers, so the bowls show. The mesh must sit at the origin. */
export function bunkerCutter(rings: number[][][], width: number, depth: number, detail = 4096) {
  const c = document.createElement("canvas"); c.width = detail; c.height = Math.round((detail * depth) / width);
  const x = c.getContext("2d")!, scale = c.width / width;
  x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#fff"; x.strokeStyle = "#000"; x.lineWidth = 0.8 * scale; // leaves a thin overlap under the lip
  for (const ring of rings) {
    x.beginPath(); ring.forEach(([px, py], i) => { const u = (px + width / 2) * scale, v = (depth / 2 - py) * scale; if (i) x.lineTo(u, v); else x.moveTo(u, v); });
    x.closePath(); x.fill(); x.stroke();
  }
  const mask = new T.CanvasTexture(c);
  return (material: T.Material) => {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.cutMask = { value: mask };
      shader.uniforms.cutSize = { value: new T.Vector2(width, depth) };
      shader.vertexShader = `varying vec2 vCut;\n${shader.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvCut = position.xz;");
      shader.fragmentShader = `uniform sampler2D cutMask;\nuniform vec2 cutSize;\nvarying vec2 vCut;\n${shader.fragmentShader}`
        .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (texture2D(cutMask, vec2(vCut.x / cutSize.x + 0.5, 0.5 - vCut.y / cutSize.y)).r > 0.5) discard;");
    };
    material.needsUpdate = true;
  };
}
