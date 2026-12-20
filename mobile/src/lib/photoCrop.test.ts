import assert from "node:assert/strict";
import test from "node:test";
import { cropRect, fingerGap, fitPhoto, keepOnPhoto, maxRadius, MIN_CIRCLE_SHARE, startCircle } from "./photoCrop.ts";

const box = { width: 360, height: 480 };
const tall = { width: 3024, height: 4032 }; // an iPhone portrait photo
const wide = { width: 4032, height: 3024 };

test("the whole photo fits the box, centred", () => {
  const fit = fitPhoto(wide, box);
  assert.equal(fit.width, 360);
  assert.equal(fit.height, 270);
  assert.equal(fit.left, 0);
  assert.equal(fit.top, 105);
});

test("the starting circle is in the middle and on the photo", () => {
  const fit = fitPhoto(tall, box);
  const circle = startCircle(fit);
  assert.deepEqual({ x: circle.x, y: circle.y }, { x: 180, y: 240 });
  assert.ok(circle.r <= maxRadius(fit));
});

test("the circle can't hang off any edge", () => {
  const fit = fitPhoto(wide, box);
  assert.deepEqual(keepOnPhoto({ x: -50, y: -50, r: 60 }, fit), { x: 60, y: 165, r: 60 });
  assert.deepEqual(keepOnPhoto({ x: 999, y: 999, r: 60 }, fit), { x: 300, y: 315, r: 60 });
});

test("pinching stops at the biggest and smallest circle", () => {
  const fit = fitPhoto(wide, box);
  assert.equal(keepOnPhoto({ x: 180, y: 240, r: 9999 }, fit).r, 135);
  assert.equal(keepOnPhoto({ x: 180, y: 240, r: 1 }, fit).r, 135 * MIN_CIRCLE_SHARE);
});

test("the cut is the square under the circle, in photo pixels", () => {
  const fit = fitPhoto(wide, box); // 4032 px shown as 360 pt → 11.2 px per pt
  assert.deepEqual(cropRect({ x: 180, y: 240, r: 135 }, fit, wide), { originX: 504, originY: 0, width: 3024, height: 3024 });
  assert.deepEqual(cropRect({ x: 60, y: 165, r: 60 }, fit, wide), { originX: 0, originY: 0, width: 1344, height: 1344 });
});

test("the cut never leaves the photo, even with rounding", () => {
  const photo = { width: 1001, height: 777 };
  const fit = fitPhoto(photo, box);
  const circle = keepOnPhoto({ x: 9999, y: 9999, r: 9999 }, fit);
  const rect = cropRect(circle, fit, photo);
  assert.ok(rect.originX >= 0 && rect.originY >= 0);
  assert.ok(rect.originX + rect.width <= photo.width && rect.originY + rect.height <= photo.height);
});

test("finger gap is the straight-line distance", () => {
  assert.equal(fingerGap({ pageX: 0, pageY: 0 }, { pageX: 3, pageY: 4 }), 5);
});
