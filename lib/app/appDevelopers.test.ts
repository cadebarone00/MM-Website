import { test } from "node:test";
import assert from "node:assert/strict";
import { isAppDeveloper } from "./appDevelopers";

test("developer list: case and spaces ignored", () => {
  const list = " Owner@Example.com , cam@example.com ";
  assert.equal(isAppDeveloper("owner@example.com", list), true);
  assert.equal(isAppDeveloper("CAM@example.com ", list), true);
  assert.equal(isAppDeveloper("someone@example.com", list), false);
});

test("developer list: empty list, missing email or partial match means no", () => {
  assert.equal(isAppDeveloper("cam@example.com", ""), false);
  assert.equal(isAppDeveloper("cam@example.com", undefined), false);
  assert.equal(isAppDeveloper(null, "cam@example.com"), false);
  assert.equal(isAppDeveloper("", ","), false);
  assert.equal(isAppDeveloper("am@example.com", "cam@example.com"), false);
});
