import { test } from "node:test";
import assert from "node:assert/strict";
import { releaseLinesFrom } from "./releaseLines.ts";

// QC's "release notes accurate" group counts the latest build's player-facing lines and how many an owner confirmed.

test("only player lines count, and confirmations for other lines are ignored", () => {
  const changes = [{ sha: "a", player: true }, { sha: "b", player: true }, { sha: "c", player: false }];
  assert.deepEqual(releaseLinesFrom(changes, ["a", "c", "zzz"]), { total: 2, confirmed: 1 });
});

test("no player lines = nothing to confirm", () => {
  assert.deepEqual(releaseLinesFrom([{ sha: "c", player: false }], []), { total: 0, confirmed: 0 });
});
