import { test } from "node:test";
import assert from "node:assert/strict";
import { deviceScoreDraftStore } from "./deviceScoreDraftStore.ts";
const scope = { accountId: "a", mode: "play" as const, eventId: "e", roundId: "1" };
test("device drafts remain separate by account and event and refuse malformed data", async () => {
  const values = new Map<string, string>();
  const device = { async getItem(key: string) { return values.get(key) ?? null; }, async setItem(key: string, value: string) { values.set(key, value); } };
  const store = deviceScoreDraftStore(device, (v): v is number => typeof v === "number");
  await store.write(scope, [{ id: "1", key: "hole", baseVersion: 0, value: 4, status: "pending" }]);
  assert.equal((await store.read(scope)).length, 1);
  assert.deepEqual(await store.read({ ...scope, accountId: "b" }), []);
  assert.deepEqual(await store.read({ ...scope, eventId: "other" }), []);
  const key = [...values.keys()][0]; values.set(key, JSON.stringify({ scope, drafts: [{ id: "1", key: "hole", baseVersion: 0, value: "bad", status: "pending" }] }));
  await assert.rejects(store.read(scope), /Invalid saved score draft/);
});
