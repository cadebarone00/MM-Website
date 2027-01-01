import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { lockedRefusal } from "./scoringRefusals.ts";

test("a submitted card is locked", () => {
  assert.equal(lockedRefusal({ code: "42501", message: "That card is already submitted." }), true);
});

test("a shared-ball score someone else now enters is locked, so the phone stops resending it", () => {
  assert.equal(lockedRefusal({ code: "42501", message: "Someone else is keeping your side's score now." }), true);
  assert.equal(lockedRefusal({ code: "42501", message: "Your side shares one score this round. Update the app to keep score." }), true);
});

test("any other refusal is not locked: it may work on a later try", () => {
  assert.equal(lockedRefusal({ code: "42501", message: "Start the round first." }), false);
  assert.equal(lockedRefusal({ code: "22023", message: "That card is already submitted." }), false);
  assert.equal(lockedRefusal({ code: "P0002", message: "Group not found." }), false);
  assert.equal(lockedRefusal({}), false);
});

test("the locked messages are still the database's own words", () => {
  const sql = readFileSync(new URL("../../supabase/golf_trip_shared_ball.sql", import.meta.url), "utf8");
  assert.ok(sql.includes("'Someone else is keeping your side''s score now.'"));
  assert.ok(sql.includes("'Your side shares one score this round. Update the app to keep score.'"));
  assert.ok(sql.includes("'That card is already submitted.'"));
});
