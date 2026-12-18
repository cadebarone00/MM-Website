import assert from "node:assert/strict";
import test from "node:test";
import { chaikin, simplify, traceRegion, type Pixels, type PixelPoint } from "./autoTrace";

/** A made-up photo: `paint(x, y)` gives each pixel's color. */
function photo(width: number, height: number, paint: (x: number, y: number) => [number, number, number]): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const [r, g, b] = paint(x, y), i = (y * width + x) * 4;
    data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
  }
  return { width, height, data };
}
const GRASS: [number, number, number] = [62, 128, 58];
const SAND: [number, number, number] = [228, 214, 182];
const shoelace = (ring: PixelPoint[]) => Math.abs(ring.reduce((sum, p, i) => { const q = ring[(i + 1) % ring.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const span = (ring: PixelPoint[], k: 0 | 1) => Math.max(...ring.map((p) => p[k])) - Math.min(...ring.map((p) => p[k]));

test("traceRegion outlines a sand bunker on grass, ignoring a rake and a shadow speck", () => {
  const img = photo(200, 160, (x, y) => {
    const inBunker = ((x - 100) / 50) ** 2 + ((y - 80) / 30) ** 2 <= 1;
    if (!inBunker) return GRASS;
    if (x >= 98 && x <= 99 && y >= 70 && y <= 90) return [90, 80, 70]; // rake handle (2 px wide)
    if (x === 120 && y === 85) return [20, 20, 20]; // shadow speck
    return [SAND[0] + ((x * 7 + y * 3) % 9) - 4, SAND[1] + ((x * 5) % 7) - 3, SAND[2]]; // a little texture
  });
  const result = traceRegion(img, [80, 80]);
  assert.ok(result);
  assert.equal(result.touchesEdge, false);
  assert.deepEqual(result.ring[0], result.ring[result.ring.length - 1]);
  const ellipse = Math.PI * 50 * 30;
  assert.ok(Math.abs(shoelace(result.ring.slice(0, -1)) - ellipse) / ellipse < 0.06, `area ${shoelace(result.ring)} vs ${ellipse}`);
  assert.ok(Math.abs(span(result.ring, 0) - 100) <= 3 && Math.abs(span(result.ring, 1) - 60) <= 3);
  assert.ok(result.ring.length < 80, `trimmed to ${result.ring.length} dots`);
});

test("traceRegion: tighter keeps a green off its fringe, looser takes both; leaking to the edge is flagged", () => {
  const FRINGE: [number, number, number] = [70, 140, 64], GREEN: [number, number, number] = [96, 170, 84];
  const img = photo(160, 160, (x, y) => {
    const d = Math.hypot(x - 80, y - 80);
    return d <= 30 ? GREEN : d <= 40 ? FRINGE : [50, 115, 48];
  });
  const tight = traceRegion(img, [80, 80], { tolerance: 8 })!;
  assert.ok(Math.abs(span(tight.ring, 0) - 60) <= 3, `tight width ${span(tight.ring, 0)}`);
  const loose = traceRegion(img, [80, 80], { tolerance: 20 })!;
  assert.ok(span(loose.ring, 0) > 70, `loose width ${span(loose.ring, 0)}`);
  const leak = traceRegion(img, [80, 80], { tolerance: 40 })!;
  assert.equal(leak.touchesEdge, true);
  assert.equal(traceRegion(img, [500, 5]), null);
});

test("simplify drops in-line points; chaikin rounds corners", () => {
  const line: PixelPoint[] = [[0, 0], [1, 0.01], [2, 0], [3, 0.02], [4, 0]];
  assert.deepEqual(simplify(line, 0.5), [[0, 0], [4, 0]]);
  const square: PixelPoint[] = [[0, 0], [10, 0], [10, 10], [0, 10]];
  const round = chaikin(square, true);
  assert.equal(round.length, 8);
  assert.ok(!round.some((p) => (p[0] === 0 || p[0] === 10) && (p[1] === 0 || p[1] === 10)), "corners are cut");
});

test("fairway settings fill tree-shadow bites along the edge and give a smooth, light outline", () => {
  // A 120 px wide fairway band down the picture, with dark shadow bites (6 px deep, 10 px wide) along both edges.
  const FAIRWAY: [number, number, number] = [120, 175, 100], ROUGH: [number, number, number] = [60, 105, 55];
  const img = photo(300, 400, (x, y) => {
    const inBand = x >= 90 && x <= 210 && y >= 20 && y <= 380;
    const bite = [60, 140, 220, 300].some((by) => Math.hypot(x - 90, y - by) < 6 || Math.hypot(x - 210, y - by - 30) < 6);
    return inBand && !bite ? FAIRWAY : bite ? [25, 40, 25] : ROUGH;
  });
  const plain = traceRegion(img, [150, 200])!;
  const fairway = traceRegion(img, [150, 200], { gap: 8, smoothing: 4, detail: 2.5 })!;
  // Every point of the fairway outline sits on the band's edge (no dents toward the middle where the bites were).
  const dents = (ring: PixelPoint[]) => ring.filter(([x, y]) => y > 40 && y < 360 && x > 93 && x < 207).length;
  assert.ok(dents(plain.ring) > 0, "without the fairway settings the bites show");
  assert.equal(dents(fairway.ring), 0);
  assert.ok(fairway.ring.length < plain.ring.length, `${fairway.ring.length} dots vs ${plain.ring.length}`);
});
