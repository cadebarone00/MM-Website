import { test } from "node:test";
import assert from "node:assert/strict";
import type { VisibleSpot } from "@/lib/platform/matchSelection";
import { newSelectionReveals } from "./selectionReveals.ts";

const spot = (slot: number, submitted: boolean, hidden = false): VisibleSpot => ({ match: 0, team: 0, slot, submitted, hidden, profileId: hidden ? null : `p${slot}`, placedAt: "" });
test("new submissions animate once, paired top then bottom, without replaying on initial load", () => {
  const pair = [spot(0, true), spot(1, true)];
  assert.equal(newSelectionReveals(null, pair).size, 0);
  assert.deepEqual([...newSelectionReveals([spot(0, false), spot(1, false)], pair)], [["0:0:0", 0], ["0:0:1", 3000]]);
  assert.equal(newSelectionReveals(pair, pair).size, 0);
  assert.deepEqual([...newSelectionReveals([spot(0, false, true)], [spot(0, true)])], [["0:0:0", 0]]);
});
