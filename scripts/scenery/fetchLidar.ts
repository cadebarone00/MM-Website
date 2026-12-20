/**
 * 3D scenery demo (owner 2026-12-18), step 1: download the USGS 3DEP laser scan points for one small area.
 * Public domain data from the USGS lidar bucket (Entwine format, Web Mercator meters). The points are summed into
 * 1 m ground squares as they're read (a whole course is ~50 million points): per square the lowest ground hit, the
 * highest hit, and how many hits / only-returns / ground hits. Saves that grid; the raw scan is not kept.
 * Run: npx tsx scripts/scenery/fetchLidar.ts <minX> <minY> <maxX> <maxY> <out.bin> [tile.laz,tile.laz utmZone]
 * With tile files (USGS LAZ downloads, UTM meters, northern hemisphere) it reads those instead of the online index.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createLazPerf } from "laz-perf";

const EPT = "https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CA_SaltonSea_EarthMRI_3_D21/";
type Box = [number, number, number, number];

async function json<T>(url: string): Promise<T> {
  for (let tries = 0; ; tries++) {
    try { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return (await r.json()) as T; }
    catch (e) { if (tries >= 3) throw e; await new Promise((ok) => setTimeout(ok, 1500)); }
  }
}
async function bytes(url: string): Promise<Uint8Array> {
  for (let tries = 0; ; tries++) {
    try { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return new Uint8Array(await r.arrayBuffer()); }
    catch (e) { if (tries >= 3) throw e; await new Promise((ok) => setTimeout(ok, 1500)); }
  }
}

/** UTM (northern hemisphere) easting / northing to Web Mercator meters. */
function utmToMercator(e: number, n: number, zone: number): [number, number] {
  const a = 6378137, f = 1 / 298.257223563, k0 = 0.9996, e2 = f * (2 - f), ep2 = e2 / (1 - e2);
  const x = e - 500000, m = n / k0, mu = m / (a * (1 - e2 / 4 - (3 * e2 ** 2) / 64 - (5 * e2 ** 3) / 256));
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const p1 = mu + ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) + ((21 * e1 ** 2) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu)
    + ((151 * e1 ** 3) / 96) * Math.sin(6 * mu) + ((1097 * e1 ** 4) / 512) * Math.sin(8 * mu);
  const c1 = ep2 * Math.cos(p1) ** 2, t1 = Math.tan(p1) ** 2, n1 = a / Math.sqrt(1 - e2 * Math.sin(p1) ** 2);
  const r1 = (a * (1 - e2)) / (1 - e2 * Math.sin(p1) ** 2) ** 1.5, d = x / (n1 * k0);
  const lat = p1 - ((n1 * Math.tan(p1)) / r1) * (d ** 2 / 2 - ((5 + 3 * t1 + 10 * c1 - 4 * c1 ** 2 - 9 * ep2) * d ** 4) / 24
    + ((61 + 90 * t1 + 298 * c1 + 45 * t1 ** 2 - 252 * ep2 - 3 * c1 ** 2) * d ** 6) / 720);
  const lon = ((zone - 1) * 6 - 180 + 3) * (Math.PI / 180) + (d - ((1 + 2 * t1 + c1) * d ** 3) / 6
    + ((5 - 2 * c1 + 28 * t1 - 3 * c1 ** 2 + 8 * ep2 + 24 * t1 ** 2) * d ** 5) / 120) / Math.cos(p1);
  return [a * lon, a * Math.log(Math.tan(Math.PI / 4 + lat / 2))];
}

async function main() {
  const [a, b, c, d, out, tiles, zoneText] = process.argv.slice(2);
  const area: Box = [Number(a), Number(b), Number(c), Number(d)];
  const zone = Number(zoneText);
  const files: (() => Promise<Uint8Array>)[] = [];
  if (tiles) for (const path of tiles.split(",")) files.push(async () => new Uint8Array(readFileSync(path)));
  else {
  const info = await json<{ bounds: number[] }>(EPT + "ept.json");
  const [bx0, by0, , bx1] = info.bounds, size = bx1 - bx0;
  const overlaps = (depth: number, x: number, y: number) => {
    const s = size / 2 ** depth, x0 = bx0 + x * s, y0 = by0 + y * s;
    return x0 < area[2] && x0 + s > area[0] && y0 < area[3] && y0 + s > area[1];
  };
  // Walk the node tree, keeping nodes that overlap the area (any depth: Entwine spreads points over all depths).
  const nodes: string[] = [];
  const walk = async (page: string) => {
    const h = await json<Record<string, number>>(`${EPT}ept-hierarchy/${page}.json`);
    for (const [key, count] of Object.entries(h)) {
      const [D, X, Y] = key.split("-").map(Number);
      if (!overlaps(D, X, Y)) continue;
      if (count === -1) { if (key !== page) await walk(key); } else if (count > 0) nodes.push(key);
    }
  };
  await walk("0-0-0-0");
  console.log(`${nodes.length} pieces to download`);
  for (const key of nodes) files.push(() => bytes(`${EPT}ept-data/${key}.laz`));
  }

  const laz = await createLazPerf();
  // The grid: 1 ground meter squares, row 0 = south edge.
  const midY = (area[1] + area[3]) / 2, k = Math.cos(2 * Math.atan(Math.exp(midY / 6378137)) - Math.PI / 2), CELL = 1 / k;
  const W = Math.ceil((area[2] - area[0]) / CELL), H = Math.ceil((area[3] - area[1]) / CELL), N = W * H;
  const ground = new Float32Array(N).fill(NaN), top = new Float32Array(N).fill(NaN);
  const hits = new Uint16Array(N), single = new Uint16Array(N), groundHits = new Uint16Array(N);
  const classes: Record<number, number> = {};
  let kept = 0;
  let done = 0;
  for (const load of files) {
    const file = await load();
    const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
    const format = file[104] & 0x3f;
    const scale = [131, 139, 147].map((o) => view.getFloat64(o, true)), offset = [155, 163, 171].map((o) => view.getFloat64(o, true));
    const filePtr = laz._malloc(file.byteLength);
    laz.HEAPU8.set(file, filePtr);
    const reader = new laz.LASZip();
    reader.open(filePtr, file.byteLength);
    const length = reader.getPointLength(), count = reader.getCount(), pointPtr = laz._malloc(length);
    for (let i = 0; i < count; i++) {
      reader.getPoint(pointPtr);
      const p = new DataView(laz.HEAPU8.buffer, pointPtr, length);
      let x = p.getInt32(0, true) * scale[0] + offset[0], y = p.getInt32(4, true) * scale[1] + offset[1];
      if (tiles) [x, y] = utmToMercator(x, y, zone);
      if (x < area[0] || x > area[2] || y < area[1] || y > area[3]) continue;
      const z = p.getInt32(8, true) * scale[2] + offset[2];
      // Point formats 6+: byte 14 = return number (low 4 bits) / count (high 4), byte 16 = class. Older: byte 14 bits 0-2 / 3-5, byte 15 = class.
      let only: boolean, c: number;
      if (format >= 6) { const r = p.getUint8(14); only = (r & 15) === 1 && r >> 4 === 1; c = p.getUint8(16); }
      else { const r = p.getUint8(14); only = (r & 7) === 1 && ((r >> 3) & 7) === 1; c = p.getUint8(15) & 31; }
      classes[c] = (classes[c] ?? 0) + 1;
      if (c === 7 || c === 18) continue; // noise
      const gx = Math.floor((x - area[0]) / CELL), gy = Math.floor((y - area[1]) / CELL);
      if (gx < 0 || gy < 0 || gx >= W || gy >= H) continue;
      const cell = gy * W + gx;
      kept++;
      if (c === 2) { if (groundHits[cell] < 65535) groundHits[cell]++; if (!(ground[cell] <= z)) ground[cell] = z; }
      if (!(top[cell] >= z)) top[cell] = z;
      if (c !== 2) { if (hits[cell] < 65535) hits[cell]++; if (only && single[cell] < 65535) single[cell]++; }
    }
    reader.delete(); laz._free(pointPtr); laz._free(filePtr);
    if (++done % 20 === 0 || tiles) console.log(`${done}/${files.length}, ${kept} points`);
  }
  // Layout: header (float64 x4: minX, minY, cell size in mercator units, ground meters per unit; uint32 x2: W, H),
  // then ground, top (float32), hits, single, groundHits (uint16), each W * H.
  const head = Buffer.alloc(40);
  [area[0], area[1], CELL, k].forEach((v, i) => head.writeDoubleLE(v, i * 8));
  head.writeUInt32LE(W, 32); head.writeUInt32LE(H, 36);
  const part = (a: ArrayBufferView) => Buffer.from(a.buffer, a.byteOffset, a.byteLength);
  writeFileSync(out, Buffer.concat([head, part(ground), part(top), part(hits), part(single), part(groundHits)]));
  console.log(`${kept} points summed into ${W} x ${H} m. Classes:`, classes);
}
void main();
