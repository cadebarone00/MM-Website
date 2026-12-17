import { test } from "node:test";
import assert from "node:assert/strict";
import { allowedLicense, creditLine } from "./photoLicense.mjs";

test("only licenses we may use with ads and cropping", () => {
  for (const ok of ["CC BY-SA 4.0", "CC BY 2.0", "CC0", "Public domain", "Unsplash License", "Permission from the course"]) assert.equal(allowedLicense(ok), true, ok);
  for (const no of ["CC BY-NC 2.0", "CC BY-ND 4.0", "CC BY-NC-SA 3.0", "", "GFDL", "All rights reserved"]) assert.equal(allowedLicense(no), false, no);
});

test("credit line strips the photo site's HTML", () => {
  assert.equal(creditLine({ artist: '<a href="x">Jane Doe</a>', license: "CC BY 4.0" }), "Photo: Jane Doe, CC BY 4.0");
  assert.equal(creditLine({ artist: "We-Ko-Pa Golf Club", license: "" }), "Photo: We-Ko-Pa Golf Club");
});
