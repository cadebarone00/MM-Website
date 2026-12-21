import { test } from "node:test";
import assert from "node:assert/strict";
import { validateWriteup } from "./writeup.ts";

// Claude's daily write-up is checked before anything is saved (design sections 4 and 2: caps, human writing rule).

const good = () => ({
  date: "2026-12-22",
  opening: "We're five days from the freeze and things are mostly on track.",
  topFive: [{ text: "Finish the mailing address so the legal pages are complete.", why: "launch", minutes: 30, owner: "cade" }],
  sections: [{ agent: "qc", bullets: ["The launch check is at 88 out of 100, mostly because sign-up isn't open yet."] }],
  drafts: [],
  writerMinutes: 4,
});

test("a good write-up passes", () => {
  const result = validateWriteup(good(), "2026-12-22");
  assert.equal(result.ok, true);
});

test("a write-up for the wrong day is refused", () => {
  const result = validateWriteup(good(), "2026-12-23");
  assert.equal(result.ok, false);
  assert.match(result.ok ? "" : result.reason, /date/);
});

test("more than 5 top items is refused", () => {
  const w = good();
  w.topFive = Array.from({ length: 6 }, () => w.topFive[0]);
  assert.equal(validateWriteup(w, "2026-12-22").ok, false);
});

test("a long dash in a bullet is refused", () => {
  const w = good();
  w.sections[0].bullets = ["Spending is up — mostly Predict."];
  assert.equal(validateWriteup(w, "2026-12-22").ok, false);
});

test("HTML in a draft is refused", () => {
  const w = { ...good(), drafts: [{ agent: "cfo", kind: "note", title: "Hi", body: "<b>bold</b>" }] };
  assert.equal(validateWriteup(w, "2026-12-22").ok, false);
});

test("QC may not add drafts (its cap is 0)", () => {
  const w = { ...good(), drafts: [{ agent: "qc", kind: "note", title: "Fix this", body: "Please fix the thing." }] };
  assert.equal(validateWriteup(w, "2026-12-22").ok, false);
});

test("something that isn't an object is refused", () => {
  assert.equal(validateWriteup("hello", "2026-12-22").ok, false);
  assert.equal(validateWriteup(null, "2026-12-22").ok, false);
});
