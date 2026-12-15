import { test } from "node:test";
import assert from "node:assert/strict";
import { shownUsername } from "./playerUsername";

test("shown username: only a real one; no account = no username (never made up)", () => {
  assert.equal(shownUsername("Cade Barone", "cade"), "@cade");
  assert.equal(shownUsername("Cade Barone", null), "");
  assert.equal(shownUsername("Cade Barone", ""), "");
});
