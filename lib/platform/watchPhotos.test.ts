import assert from "node:assert/strict";
import test from "node:test";
import { isPhotoFile, photoFile, watchPhotoLinks } from "./watchPhotos";

test("a visitor's photo link never holds the account id", () => {
  const stored = "https://db.example/storage/v1/object/public/profile-photos/11111111-2222-3333-4444-555555555555/1766900000000.jpg";
  const [a, b, c] = watchPhotoLinks([{ avatarUrl: stored }, { avatarUrl: null }, { avatarUrl: "https://elsewhere.example/me.jpg" }], "WC4ZGX", "https://site.example");
  assert.equal(a.avatarUrl, "https://site.example/api/watch/WC4ZGX/photo/1766900000000.jpg");
  assert.equal(b.avatarUrl, null);
  assert.equal(c.avatarUrl, null);
});

test("only our own file names are accepted", () => {
  assert.equal(photoFile("id/1766900000000.webp"), "1766900000000.webp");
  for (const bad of ["../secret.jpg", "1766900000000.svg", "1766900000000.jpg?x", "", "a1766900000000.jpg"]) assert.equal(isPhotoFile(bad), false);
});
