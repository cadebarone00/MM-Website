import assert from "node:assert/strict";
import test from "node:test";
import { PHOTO_SIM_MESSAGES, PHOTO_SIM_PROBLEMS, photoSize, simUpload } from "./photoSim.ts";

test("no problem = the upload works", () => {
  assert.deepEqual(simUpload("none"), { ok: true });
});

test("every problem shows its own message", () => {
  for (const [problem] of PHOTO_SIM_PROBLEMS) {
    if (problem === "none") continue;
    assert.deepEqual(simUpload(problem), { ok: false, error: PHOTO_SIM_MESSAGES[problem] });
  }
  assert.equal((simUpload("signed_out") as { error: string }).error, "Log in to change your photo.");
});

test("sizes read the way people say them", () => {
  assert.equal(photoSize(49_000), "48 KB");
  assert.equal(photoSize(2_516_582), "2.4 MB");
  assert.equal(photoSize(300), "1 KB");
  assert.equal(photoSize(null), "?");
});
