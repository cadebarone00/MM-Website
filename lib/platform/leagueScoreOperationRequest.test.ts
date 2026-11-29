import { test } from "node:test";
import assert from "node:assert/strict";
import { leagueScoreOperationFrom } from "./leagueScoreOperationRequest.ts";
const valid = { player: "00000000-0000-4000-8000-000000000001", operationId: "00000000-0000-4000-8000-000000000002", hole: 1, strokes: 4, baseVersion: 0 };
test("league score operations require bounded inputs and safe versions", () => {
  assert.deepEqual(leagueScoreOperationFrom(valid), valid);
  assert.equal(leagueScoreOperationFrom({ ...valid, strokes: null })?.strokes, null);
  for (const bad of [{ ...valid, player: "bad" }, { ...valid, hole: 19 }, { ...valid, strokes: 0 }, { ...valid, baseVersion: -1 }, { ...valid, baseVersion: Number.MAX_SAFE_INTEGER + 1 }, { ...valid, operationId: "bad" }]) assert.equal(leagueScoreOperationFrom(bad), null);
});
