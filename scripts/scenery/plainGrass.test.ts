import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { plainGrass } from "./plainGrass";

const N = 2048;
const picture = (at: (x: number) => number[]) => {
  const b = Buffer.alloc(N * N * 3);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) b.set(at(x), (y * N + x) * 3);
  return sharp(b, { raw: { width: N, height: N, channels: 3 } }).png().toBuffer();
};

test("stripes on grass go, sand stays Gemini's", async () => {
  const sand = (x: number) => x > 1400;
  const original = await picture((x) => (sand(x) ? [200, 190, 170] : [50, 90, 55]));
  const striped = await picture((x) => (sand(x) ? [240, 230, 215] : x % 50 < 25 ? [60, 100, 50] : [48, 86, 40]));
  const out = await sharp(await plainGrass(original, striped)).raw().toBuffer();
  const green = Array.from({ length: 200 }, (_, i) => out[(1000 * N + 500 + i) * 3 + 1]);
  assert.ok(Math.max(...green) - Math.min(...green) <= 5, `stripes left: ${Math.min(...green)} to ${Math.max(...green)}`); // was 14
  assert.deepEqual([...out.subarray((1000 * N + 1800) * 3, (1000 * N + 1800) * 3 + 3)], [240, 230, 215]);
});
