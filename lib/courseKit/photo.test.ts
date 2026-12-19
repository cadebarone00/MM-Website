import { test } from "node:test";
import assert from "node:assert/strict";
import { photoRequest } from "./photo";

const METERS = Math.PI * 6371008.8 / 180, origin: [number, number] = [-116.43, 33.8], cos = Math.cos(33.8 * Math.PI / 180);
const bounds = { minX: -1000, maxX: 1400, minZ: -900, maxZ: 700 };

test("the picture asked for has exactly the shape of the area, in degrees, so the server cannot stretch it", () => {
  const r = photoRequest(bounds, origin, 2048, "wide")!;
  const perPixelX = (r.east - r.west) / r.width, perPixelY = (r.north - r.south) / r.height;
  assert.ok(Math.abs(perPixelX - perPixelY) < 1e-12);
  assert.ok(r.width <= 2048 && r.height <= 2048 && Math.max(r.width, r.height) === 2048);
});

test("the picture covers the whole area asked for, and its corners convert back to the right ground", () => {
  const r = photoRequest(bounds, origin, 2048, "wide")!;
  assert.ok(r.bounds.minX <= bounds.minX && r.bounds.maxX >= bounds.maxX && r.bounds.minZ <= bounds.minZ && r.bounds.maxZ >= bounds.maxZ);
  assert.ok(Math.abs((r.west - origin[0]) * METERS * cos - r.bounds.minX) < 1e-6);
  assert.ok(Math.abs(-(r.north - origin[1]) * METERS - r.bounds.minZ) < 1e-6);   // north is the small-z edge
  assert.ok(r.bounds.maxX - bounds.maxX < 3 && r.bounds.maxZ - bounds.maxZ < 3);  // no more than a pixel or two of extra
});

test("the address names the free US government photo service, the area, and the size", () => {
  const wide = photoRequest(bounds, origin, 1024, "wide")!, sharp = photoRequest(bounds, origin, 1024, "sharp")!;
  assert.match(wide.url, /^https:\/\/basemap\.nationalmap\.gov\/.*USGSImageryOnly.*f=image/);
  assert.match(sharp.url, /^https:\/\/imagery\.nationalmap\.gov\/.*USGSNAIPPlus.*f=image/);
  assert.ok(wide.url.includes(`size=${wide.width},${wide.height}`) && wide.url.includes("bboxSR=4326") && wide.url.includes("imageSR=4326"));
  assert.ok(wide.url.includes(`bbox=${wide.west},${wide.south},${wide.east},${wide.north}`));
});

test("an empty area asks for nothing", () => {
  assert.equal(photoRequest({ minX: 5, maxX: 5, minZ: 0, maxZ: 10 }, origin, 1024, "wide"), null);
});
