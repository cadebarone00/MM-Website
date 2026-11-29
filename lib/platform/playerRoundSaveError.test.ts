import { test } from "node:test";
import assert from "node:assert/strict";
import { playerRoundSaveCode } from "./playerRoundSaveError.ts";
test("only missing database functions are described as not installed", () => {
  assert.equal(playerRoundSaveCode("PGRST202"), "not_installed");
  assert.equal(playerRoundSaveCode("42883"), "not_installed");
  assert.equal(playerRoundSaveCode("23514"), "failed");
  assert.equal(playerRoundSaveCode("57014"), "failed");
  assert.equal(playerRoundSaveCode(undefined), "failed");
});
