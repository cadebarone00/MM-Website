import { test } from "node:test";
import assert from "node:assert/strict";
import { liveThemeFor } from "./liveTheme.ts";

test("The Maroon's events keep the maroon look", () => {
  assert.equal(liveThemeFor("The Maroon Masters 2027"), "maroon");
  assert.equal(liveThemeFor("maroon masters"), "maroon");
});

test("every other event is Balata green", () => {
  assert.equal(liveThemeFor("Pinehurst Boys Trip"), "green");
  assert.equal(liveThemeFor("Maroonish Open"), "green");
  assert.equal(liveThemeFor(""), "green");
  assert.equal(liveThemeFor(null), "green");
});
