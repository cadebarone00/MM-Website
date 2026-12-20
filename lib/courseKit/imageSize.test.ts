import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { readImageSize } from "./imageSize";

// Real pictures made on the spot by sharp, so the reader is checked against what image tools actually write.
const picture = (width: number, height: number, alpha = false) =>
  sharp({ create: { width, height, channels: alpha ? 4 : 3, background: alpha ? { r: 80, g: 0, b: 1, alpha: .5 } : { r: 80, g: 0, b: 1 } } });

test("reads a PNG's size from its header", async () => {
  const bytes = await picture(1200, 300, true).png().toBuffer();
  assert.deepEqual(readImageSize(bytes), { kind: "png", width: 1200, height: 300, contentType: "image/png" });
});

test("reads a JPEG's size, plain and progressive", async () => {
  assert.deepEqual(readImageSize(await picture(640, 480).jpeg().toBuffer()), { kind: "jpeg", width: 640, height: 480, contentType: "image/jpeg" });
  assert.deepEqual(readImageSize(await picture(333, 1001).jpeg({ progressive: true }).toBuffer()), { kind: "jpeg", width: 333, height: 1001, contentType: "image/jpeg" });
});

test("reads a WebP's size: lossy, lossless and with see-through parts", async () => {
  assert.deepEqual(readImageSize(await picture(500, 500).webp({ quality: 80 }).toBuffer()), { kind: "webp", width: 500, height: 500, contentType: "image/webp" });
  assert.deepEqual(readImageSize(await picture(1023, 77).webp({ lossless: true }).toBuffer()), { kind: "webp", width: 1023, height: 77, contentType: "image/webp" });
  assert.deepEqual(readImageSize(await picture(901, 2047, true).webp({ quality: 80 }).toBuffer()), { kind: "webp", width: 901, height: 2047, contentType: "image/webp" });
});

test("anything else, or a picture cut short, is not a picture", async () => {
  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>');
  const gif = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 10, 0, 10, 0, 0, 0, 0]);
  const png = await picture(20, 20).png().toBuffer();
  for (const bytes of [svg, gif, new Uint8Array(), new Uint8Array([0xff, 0xd8, 0xff]), png.subarray(0, 20), new TextEncoder().encode("RIFF0000WEBPVP8 nothing here at all")]) {
    assert.equal(readImageSize(bytes), null);
  }
});
