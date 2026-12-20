/**
 * 3D scenery demo (owner 2026-12-18), step 2: turn the laser points into a small scenery file.
 *   - Ground height everywhere (from the points labeled ground), sampled every few meters.
 *   - Height above ground = the top of the laser returns minus the ground under them.
 *   - The scan has no building / tree labels, so each 1 m cell above 2.5 m is judged:
 *       roof = solid (almost every return is the only one) and flat-ish next to its neighbors, with no ground hits
 *       under it; tree = everything else that stands up (the laser partly passes through leaves).
 *   - Buildings: joined roof cells (25 m² or more), outline traced, height = typical roof height, pitched when the roof
 *     varies by more than about a meter.
 *   - Trees: the highest point in each crown, crown width from how far out it stays above half the height;
 *     palm when the crown is narrow for its height.
 * Traced shapes (optional GeoJSON of our fairways / greens / bunkers / water / tees, lng-lat): nothing from the scan is
 * kept inside them, so no tree stands in a fairway. Tree share (optional, 1-100): keep only that % of trees, biggest first.
 * Run: npx tsx scripts/scenery/buildScenery.ts <grid.bin> <out.json> [shapes.geojson] [tree %]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { traceRegion } from "../../lib/platform/golfGps/courseMap/autoTrace";

const [input, output, shapesFile, treePercentText] = process.argv.slice(2);
// Grid from fetchLidar.ts (see its layout note).
const buf = readFileSync(input);
const minX = buf.readDoubleLE(0), minY = buf.readDoubleLE(8), CELL = buf.readDoubleLE(16), k = buf.readDoubleLE(24);
const W = buf.readUInt32LE(32), H = buf.readUInt32LE(36), N = W * H;
const take = <A>(make: new (b: ArrayBuffer) => A, offset: number, bytes: number) => new make(buf.buffer.slice(buf.byteOffset + offset, buf.byteOffset + offset + bytes));
const ground = take(Float32Array, 40, N * 4), top = take(Float32Array, 40 + N * 4, N * 4);
const hits = take(Uint16Array, 40 + N * 8, N * 2), single = take(Uint16Array, 40 + N * 10, N * 2), groundHits = take(Uint16Array, 40 + N * 12, N * 2);
const maxX = minX + W * CELL, maxY = minY + H * CELL, cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;

// Fill ground under roofs and trees: repeat averaging known neighbors until every cell has a value.
for (let pass = 0, missing = 1; missing && pass < 400; pass++) {
  missing = 0;
  const next = ground.slice();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x;
    if (!Number.isNaN(ground[p])) continue;
    let s = 0, m = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const qx = x + dx, qy = y + dy;
      if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue;
      const v = ground[qy * W + qx];
      if (!Number.isNaN(v)) { s += v; m++; }
    }
    if (m) next[p] = s / m; else missing++;
  }
  ground.set(next);
}
const above = new Float32Array(W * H);
for (let p = 0; p < W * H; p++) above[p] = Number.isNaN(top[p]) ? 0 : Math.max(0, top[p] - ground[p]);

// Judge each standing cell: roof or tree.
const ROOF = 1, TREE = 2, kind = new Uint8Array(W * H);
for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
  const p = y * W + x;
  if (above[p] < 2.5) continue;
  let rough = 0;
  for (const q of [p - 1, p + 1, p - W, p + W]) rough += Math.abs(above[q] - above[p]);
  const solid = hits[p] > 0 && single[p] / hits[p] > 0.85;
  kind[p] = solid && rough / 4 < 0.6 && groundHits[p] === 0 ? ROOF : TREE;
}
// Tidy roofs: a roof cell needs most of its 3x3 neighbors to be roof (drops stray cells in tree crowns).
const roof = new Uint8Array(W * H);
for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
  const p = y * W + x;
  let m = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (kind[p + dy * W + dx] === ROOF) m++;
  roof[p] = (kind[p] === ROOF && m >= 5) || (kind[p] !== 0 && m >= 7) ? 1 : 0;
}

// Near roofs (within 2 m): walls and roof edges look rough, and air-conditioning units stick up. Those aren't trees.
const nearRoof = new Uint8Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (!roof[y * W + x]) continue;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const qx = x + dx, qy = y + dy; if (qx >= 0 && qy >= 0 && qx < W && qy < H) nearRoof[qy * W + qx] = 1; }
}

// Our traced playing areas, filled into the grid.
const played = new Uint8Array(W * H);
if (shapesFile) {
  const shapes = JSON.parse(readFileSync(shapesFile, "utf8")) as { features: { geometry: { type: string; coordinates: number[][][] } }[] };
  const toGrid = ([lng, lat]: number[]): [number, number] => {
    const mx = (lng * Math.PI / 180) * 6378137, my = Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI / 180) / 2)) * 6378137;
    return [(mx - minX) / CELL, (my - minY) / CELL];
  };
  for (const f of shapes.features) {
    if (f.geometry.type !== "Polygon") continue;
    const ring = f.geometry.coordinates[0].map(toGrid);
    const ys = ring.map((p) => p[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(H - 1, Math.ceil(Math.max(...ys))); y++) {
      const at = y + 0.5, xs: number[] = [];
      for (let i = 0; i < ring.length - 1; i++) {
        const [ax, ay] = ring[i], [bx, by] = ring[i + 1];
        if ((ay > at) !== (by > at)) xs.push(ax + ((at - ay) * (bx - ax)) / (by - ay));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.round(xs[i])); x < Math.min(W, Math.round(xs[i + 1])); x++) played[y * W + x] = 1;
    }
  }
}

// Local meters from the middle: x east, y north.
const local = (gx: number, gy: number): [number, number] => [Number((((gx + 0.5) * CELL + minX - cx) * k).toFixed(2)), Number((((gy + 0.5) * CELL + minY - cy) * k).toFixed(2))];

// Buildings.
const seen = new Uint8Array(W * H), buildings: { outline: [number, number][]; height: number; base: number; pitched: boolean }[] = [];
const img = { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) };
for (let p = 0; p < W * H; p++) { const v = roof[p] ? 255 : 0; img.data[p * 4] = img.data[p * 4 + 1] = img.data[p * 4 + 2] = v; img.data[p * 4 + 3] = 255; }
for (let start = 0; start < W * H; start++) {
  if (!roof[start] || seen[start]) continue;
  const cells: number[] = [], stack = [start];
  seen[start] = 1;
  while (stack.length) {
    const p = stack.pop()!; cells.push(p);
    const x = p % W;
    for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) if (q >= 0 && q < W * H && roof[q] && !seen[q]) { seen[q] = 1; stack.push(q); }
  }
  if (cells.length < 25 || cells.filter((p) => played[p]).length > cells.length / 2) continue;
  const heights = cells.map((p) => above[p]).sort((a, b) => a - b), base = cells.map((p) => ground[p]).sort((a, b) => a - b);
  const seed = cells[cells.length >> 1];
  const found = traceRegion(img, [seed % W, Math.floor(seed / W)], { tolerance: 10, gap: 1, smoothing: 0, detail: 0.7 });
  if (!found || found.ring.length < 4 || found.touchesEdge || found.area > cells.length * 1.6 + 40) continue; // leaked: skip
  const q = (f: number) => heights[Math.floor((heights.length - 1) * f)];
  buildings.push({
    // Ring points are pixel corners in grid space (y down = south here since the grid's row 0 is the south edge).
    outline: found.ring.map(([gx, gy]) => local(gx - 0.5, gy - 0.5)),
    height: Number(q(0.6).toFixed(1)), base: Number(base[base.length >> 1].toFixed(2)), pitched: q(0.9) - q(0.15) > 1.2,
  });
}

// Trees: smooth the height a little, find crown tops, keep the tallest within each crown.
const tree = new Float32Array(W * H);
for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
  const p = y * W + x;
  if (kind[p] !== TREE || roof[p] || nearRoof[p] || played[p]) continue;
  let s = 0, m = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = p + dy * W + dx; if (kind[q] === TREE && !roof[q] && !nearRoof[q]) { s += above[q]; m++; } }
  tree[p] = s / m;
}
const peaks: { x: number; y: number; h: number }[] = [];
for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
  const h = tree[y * W + x];
  if (h < 3) continue;
  let best = true;
  for (let dy = -2; dy <= 2 && best; dy++) for (let dx = -2; dx <= 2; dx++) if ((dx || dy) && tree[(y + dy) * W + x + dx] > h) { best = false; break; }
  if (best) peaks.push({ x, y, h });
}
peaks.sort((a, b) => b.h - a.h);
const trees: { x: number; y: number; base: number; height: number; crown: number; palm: boolean }[] = [];
const taken = new Uint8Array(W * H);
for (const pk of peaks) {
  if (taken[pk.y * W + pk.x]) continue;
  // Crown: how far out (8 directions) the height stays above half the top.
  let sum = 0;
  for (let a = 0; a < 8; a++) {
    const dx = Math.cos((a * Math.PI) / 4), dy = Math.sin((a * Math.PI) / 4);
    let r = 0;
    while (r < 14) { const x = Math.round(pk.x + dx * (r + 1)), y = Math.round(pk.y + dy * (r + 1)); if (x < 0 || y < 0 || x >= W || y >= H || tree[y * W + x] < pk.h * 0.5) break; r++; }
    sum += r;
  }
  const crown = Math.max(1.2, sum / 8 + 0.5);
  const block = Math.max(1, Math.round(crown * 0.8));
  for (let dy = -block; dy <= block; dy++) for (let dx = -block; dx <= block; dx++) {
    const x = pk.x + dx, y = pk.y + dy;
    if (x >= 0 && y >= 0 && x < W && y < H) taken[y * W + x] = 1;
  }
  const [lx, ly] = local(pk.x, pk.y);
  trees.push({ x: lx, y: ly, base: Number(ground[pk.y * W + pk.x].toFixed(2)), height: Number(pk.h.toFixed(1)), crown: Number(crown.toFixed(1)), palm: pk.h > 6 && crown / pk.h < 0.2 });
}

// Tree share: keep the biggest (height x crown) first.
const share = Math.min(100, Math.max(1, Number(treePercentText ?? 100)));
if (share < 100) {
  trees.sort((a, b) => b.height * b.crown - a.height * a.crown);
  trees.length = Math.ceil((trees.length * share) / 100);
}

// Ground every 4 m for the terrain.
const STEP = 4, gw = Math.floor(W / STEP), gh = Math.floor(H / STEP), terrain: number[] = [];
let lowest = Infinity;
for (const v of ground) if (v < lowest) lowest = v;
for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) terrain.push(Number((ground[y * STEP * W + x * STEP] - lowest).toFixed(1)));

const sw = [minX, minY], ne = [minX + W * CELL, minY + H * CELL];
const toLngLat = ([mx, my]: number[]) => [Number(((mx / 6378137) * 180 / Math.PI).toFixed(7)), Number(((2 * Math.atan(Math.exp(my / 6378137)) - Math.PI / 2) * 180 / Math.PI).toFixed(7))];
const out = {
  source: "USGS 3DEP lidar CA_SaltonSea_EarthMRI_3_D21 (public domain)",
  mercatorBox: [sw[0], sw[1], ne[0], ne[1]], southWest: toLngLat(sw), northEast: toLngLat(ne),
  widthMeters: Number((W * CELL * k).toFixed(1)), depthMeters: Number((H * CELL * k).toFixed(1)), lowest: Number(lowest.toFixed(2)),
  terrain: { columns: gw, rows: gh, stepMeters: STEP, heights: terrain },
  buildings: buildings.map((b) => ({ ...b, base: Number((b.base - lowest).toFixed(2)) })),
  trees: trees.map((t) => ({ ...t, base: Number((t.base - lowest).toFixed(2)) })),
};
writeFileSync(output, JSON.stringify(out));
console.log(`${W} x ${H} m, ${buildings.length} buildings, ${trees.length} trees (${trees.filter((t) => t.palm).length} palms), file ${Math.round(JSON.stringify(out).length / 1024)} KB`);
