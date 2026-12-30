import assert from "node:assert/strict";
import test from "node:test";
import { homeProfile, loadHomeProfile, waitAtMost } from "./homeProfile.ts";

const good = { ok: true, data: { page: { status: "ok", profile: { name: "me" } } } } as never;

test("the profile is kept for that account only", async () => {
  await loadHomeProfile("a", async () => good);
  assert.deepEqual(homeProfile("a"), { name: "me" });
  assert.equal(homeProfile("b"), null);
  assert.equal(homeProfile(undefined), null);
});

test("a failed or thrown load leaves nothing and doesn't throw", async () => {
  await loadHomeProfile("a", async () => ({ ok: false, error: "offline" }) as never);
  assert.equal(homeProfile("a"), null);
  await loadHomeProfile("a", async () => { throw new Error("x"); });
  assert.equal(homeProfile("a"), null);
});

test("waiting ends with the work, or at the limit when it is slow", async () => {
  let start = Date.now();
  await waitAtMost(Promise.resolve(), 1000);
  assert.ok(Date.now() - start < 500);
  start = Date.now();
  await waitAtMost(new Promise(() => {}), 40);
  assert.ok(Date.now() - start >= 35);
});
