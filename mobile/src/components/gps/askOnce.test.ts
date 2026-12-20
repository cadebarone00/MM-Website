import assert from "node:assert/strict";
import test from "node:test";
import { askOnce } from "./askOnce.ts";

test("two callers during one pending request share the answer; the request runs once", async () => {
  let calls = 0;
  let answer: (granted: boolean) => void = () => {};
  const ask = askOnce(() => { calls++; return new Promise<boolean>((resolve) => { answer = resolve; }); });
  const first = ask(), second = ask();
  answer(true);
  assert.deepEqual(await Promise.all([first, second]), [true, true]);
  assert.equal(calls, 1);
});

test("a rejected request answers false", async () => {
  const ask = askOnce(() => Promise.reject(new Error("no location services")));
  assert.equal(await ask(), false);
});

test("a later caller after the answer does not ask again", async () => {
  let calls = 0;
  const ask = askOnce(async () => { calls++; return false; });
  assert.equal(await ask(), false);
  assert.equal(await ask(), false);
  assert.equal(calls, 1);
});
