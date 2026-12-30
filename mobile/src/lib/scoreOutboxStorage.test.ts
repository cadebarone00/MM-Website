import { test } from "node:test";
import assert from "node:assert/strict";
import { outboxKey, scoreOutboxStorage } from "./scoreOutboxStorage.ts";

const memory = () => {
  const all = new Map<string, string>();
  return { all, getItem: async (k: string) => all.get(k) ?? null, setItem: async (k: string, v: string) => { all.set(k, v); }, removeItem: async (k: string) => { all.delete(k); } };
};
const entry = (key: string, value: unknown, seq: number) => ({ key, value, body: { action: "strokes", strokes: value }, seq });

test("scores saved on the phone come back in order, with fresh numbers", async () => {
  const store = memory(), box = scoreOutboxStorage(store);
  await box.save("me", "round-1", [entry("p:me:0", 4, 7), entry("a:cam:0", 5, 9)]);
  assert.deepEqual(await box.load("me", "round-1", 1), [entry("p:me:0", 4, 1), entry("a:cam:0", 5, 2)]);
});

test("another account, or another round, never loads them", async () => {
  const store = memory(), box = scoreOutboxStorage(store);
  await box.save("me", "round-1", [entry("p:me:0", 4, 1)]);
  assert.deepEqual(await box.load("someone-else", "round-1", 1), []);
  assert.deepEqual(await box.load("me", "round-2", 1), []);
});

test("an empty outbox removes the record; a broken record reads as empty", async () => {
  const store = memory(), box = scoreOutboxStorage(store);
  await box.save("me", "round-1", [entry("p:me:0", 4, 1)]);
  await box.save("me", "round-1", []);
  assert.equal(store.all.has(outboxKey("me", "round-1")), false);
  store.all.set(outboxKey("me", "round-1"), "{not json");
  assert.deepEqual(await box.load("me", "round-1", 1), []);
});
