import { test } from "node:test";
import assert from "node:assert/strict";
import { durableScoreDrafts } from "./durableScoreDrafts.ts";
import { deviceScoreDraftStore } from "./deviceScoreDraftStore.ts";
import { isLeagueScoreValue, leagueOperationResult, leagueScoreKey, type LeagueScoreValue } from "./leagueDraftTransport.ts";

const account = "00000000-0000-4000-8000-000000000001", league = "00000000-0000-4000-8000-000000000002";
const value = { player: account, hole: 1, strokes: 4 };
const scope = { accountId: account, mode: "league" as const, eventId: league, roundId: "1" };

test("League draft survives offline restart, surfaces a conflict, and retries against the chosen version", async () => {
  const values = new Map<string, string>();
  const store = deviceScoreDraftStore({ getItem: async key => values.get(key) ?? null, setItem: async (key, value) => { values.set(key, value); } }, isLeagueScoreValue);
  let online = false, submitted = 0;
  const options = { scope, store, actor: async () => account, send: async (draft: Parameters<typeof leagueOperationResult>[0]) => {
    submitted++;
    if (!online) return null;
    return leagueOperationResult(draft, { ok: true, body: { result: draft.baseVersion === 0 ? { status: "conflict", version: 2, strokes: 5 } : { status: "applied", version: 3 } } });
  } };
  const first = durableScoreDrafts<LeagueScoreValue>(options); await first.load();
  await first.edit({ id: "one", key: leagueScoreKey(value), baseVersion: 0, value, status: "pending" }); await first.sync();
  assert.equal(first.blocked(), true);
  const reopened = durableScoreDrafts<LeagueScoreValue>(options); await reopened.load(); online = true; await reopened.sync();
  assert.equal(reopened.list()[0].status, "conflict"); assert.equal(reopened.list()[0].serverValue?.strokes, 5);
  await reopened.resolve(leagueScoreKey(value), "mine", "two"); await reopened.sync();
  assert.equal(reopened.blocked(), false); assert.equal(submitted, 3);
});
test("newer offline edits preserve the original version and do not erase a server conflict", async () => {
  const values = new Map<string, string>();
  const store = deviceScoreDraftStore({ getItem: async key => values.get(key) ?? null, setItem: async (key, data) => { values.set(key, data); } }, isLeagueScoreValue);
  const engine = durableScoreDrafts<LeagueScoreValue>({ scope, store, actor: async () => account, send: async draft => leagueOperationResult(draft, { ok: true, body: { result: { status: "conflict", version: 1, strokes: 4 } } }) });
  await engine.load();
  await engine.edit({ id: "one", key: leagueScoreKey(value), baseVersion: 0, value, status: "pending" });
  await engine.edit({ id: "two", key: leagueScoreKey(value), baseVersion: 5, value: { ...value, strokes: 6 }, status: "pending" });
  assert.equal(engine.list()[0].baseVersion, 0);
  await engine.sync();
  assert.equal(engine.list()[0].status, "conflict");
  assert.equal(engine.list()[0].value.strokes, 6);
  assert.equal(engine.list()[0].serverValue?.strokes, 4);
});
