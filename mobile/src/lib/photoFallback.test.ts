import { strict as assert } from "node:assert";
import { test } from "node:test";
import { supportedPhotoType } from "./photoFallback.ts";

test("unconverted photos keep an allowed actual type; HEIC is never mislabeled JPEG", () => {
  assert.equal(supportedPhotoType("IMG_1.HEIC", "image/heic"), null);
  assert.equal(supportedPhotoType("photo.jpg", "image/heic"), null);
  assert.equal(supportedPhotoType("photo.PNG", null), "image/png");
  assert.equal(supportedPhotoType(null, "IMAGE/WEBP"), "image/webp");
  assert.equal(supportedPhotoType(null, null), null);
});
