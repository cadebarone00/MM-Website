import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreEditConfirmed } from "./scoreConfirmation.ts";
test("an old refresh cannot confirm a score change before the latest write is acknowledged", () => {
  assert.equal(scoreEditConfirmed(2, 1, 5, 5), false);
  assert.equal(scoreEditConfirmed(2, 2, 5, 4), false);
  assert.equal(scoreEditConfirmed(2, 2, 5, 5), true);
  assert.equal(scoreEditConfirmed(undefined, undefined, 5, 5), false);
  assert.equal(scoreEditConfirmed(3, 3, { partner: 2 }, { partner: 2 }), true);
});
