import { test } from "node:test";
import assert from "node:assert/strict";
import { markerSetRecipients } from "./markerSetRecipients.ts";
import { catalogEntry, fillBlanks, pickWording } from "./catalog.ts";

test("the other setters get it, the one who set it does not", () => assert.deepEqual(markerSetRecipients(["a", "b", "c"], "a"), ["b", "c"]));
test("one setter means no push", () => assert.deepEqual(markerSetRecipients(["a"], "a"), []));
test("an organizer who is not a listed setter sets it: every listed setter gets it", () => assert.deepEqual(markerSetRecipients(["a", "b"], "o"), ["a", "b"]));
test("no setters, no push", () => assert.deepEqual(markerSetRecipients([], "o"), []));

test("the catalog words", () => {
  const entry = catalogEntry("markerSet");
  assert.equal(entry.approved, true);
  assert.equal(entry.link, "/golf-trips/{Trip ID}");
  const pin = pickWording("markerSet")!.wording;
  assert.equal(fillBlanks(pin.title, { Name: "Cam", Hole: 2, What: "pin" }), "Cam set Hole 2 pin");
  assert.equal(fillBlanks(pin.title, { Name: "Cam", Hole: 2, What: "tee box" }), "Cam set Hole 2 tee box");
  for (const { title, body } of entry.wording!) assert.ok(!(title + body).includes("·"));
});
