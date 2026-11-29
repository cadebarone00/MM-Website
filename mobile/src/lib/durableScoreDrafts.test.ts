import { test } from "node:test";
import assert from "node:assert/strict";
import { durableScoreDrafts, type ScoreDraft } from "./durableScoreDrafts.ts";
const scope = { accountId: "a", mode: "league" as const, eventId: "e", roundId: "1" };
const draft: ScoreDraft<number> = { id: "op1", key: "hole1", baseVersion: 0, value: 4, status: "pending" };
test("offline draft survives reload and only the correct account can send", async () => {
  let saved: ScoreDraft<number>[] = [], actor: string | null = "a", calls = 0;
  const store = { read: async () => structuredClone(saved), write: async (_scope: typeof scope, next: ScoreDraft<number>[]) => { saved = structuredClone(next); } };
  const options = { scope, store, actor: async () => actor, send: async () => { calls++; return null; } };
  const first = durableScoreDrafts(options); await first.load(); await first.edit(draft); await first.sync();
  const reopened = durableScoreDrafts(options); await reopened.load(); assert.equal(reopened.list()[0].value, 4);
  actor = "b"; await assert.rejects(reopened.sync(), /Wrong account/); assert.equal(calls, 1); assert.equal(reopened.blocked(), true);
});
test("storage failure blocks network and conflicts survive restart", async () => {
  let saved: ScoreDraft<number>[] = [], fail = true, calls = 0;
  const store = { read: async () => structuredClone(saved), write: async (_scope: typeof scope, next: ScoreDraft<number>[]) => { if (fail) throw Error("disk full"); saved = structuredClone(next); } };
  const options = { scope, store, actor: async () => "a", send: async () => { calls++; return { id: "op1", status: "conflict" as const, serverVersion: 2, serverValue: 5 }; } };
  const first = durableScoreDrafts(options); await first.load(); await assert.rejects(first.edit(draft), /disk full/); await assert.rejects(first.sync()); assert.equal(calls, 0);
  fail = false; const retry = durableScoreDrafts(options); await retry.load(); await retry.edit(draft); await retry.sync();
  const reopened = durableScoreDrafts(options); await reopened.load(); assert.equal(reopened.list()[0].status, "conflict"); assert.equal(reopened.list()[0].serverValue, 5); assert.equal(reopened.blocked(), true);
  await assert.rejects(reopened.edit({ ...draft, id: "op2" }), /unresolved/);
  await reopened.resolve("hole1", "mine", "op2");
  assert.equal(reopened.list()[0].baseVersion, 2); assert.equal(reopened.list()[0].status, "pending");
});
