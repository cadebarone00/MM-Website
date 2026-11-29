import { test } from "node:test";
import assert from "node:assert/strict";
import { isLeagueScoreValue, leagueOperationResult, leagueVersionsFrom } from "./leagueDraftTransport.ts";
const player = "00000000-0000-4000-8000-000000000001";
const draft = { id: "op", key: "key", baseVersion: 0, value: { player, hole: 1, strokes: 4 }, status: "pending" as const };
test("league score sync rejects malformed snapshots and acknowledgements", () => {
  assert.equal(isLeagueScoreValue(draft.value), true);
  assert.equal(leagueVersionsFrom([{ ...draft.value, version: 1 }])?.size, 1);
  assert.equal(leagueVersionsFrom([{ ...draft.value, version: 1 }, { ...draft.value, version: 2 }]), null);
  assert.equal(leagueVersionsFrom([{ ...draft.value, version: -1 }]), null);
  assert.equal(leagueOperationResult(draft, { ok: false }), null);
  assert.equal(leagueOperationResult(draft, { ok: true, body: { result: { status: "conflict", version: 2 } } }), null);
  assert.deepEqual(leagueOperationResult(draft, { ok: true, body: { result: { status: "conflict", version: 2, strokes: null } } }), { id: "op", status: "conflict", serverVersion: 2, serverValue: { player, hole: 1, strokes: null } });
});
