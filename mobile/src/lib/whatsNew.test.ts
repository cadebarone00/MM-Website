/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { whatsNewBody, whatsNewStep, whatsNewToShow } from "./whatsNew.ts";

test("a new install never sees What's new, it just remembers its build", () => {
  assert.deepEqual(whatsNewStep("42", null), { ask: false, remember: "42" });
});

test("a new build asks the server; the same build doesn't", () => {
  assert.deepEqual(whatsNewStep("43", "42"), { ask: true, remember: null });
  assert.deepEqual(whatsNewStep("43", "43"), { ask: false, remember: null });
  assert.deepEqual(whatsNewStep(null, "42"), { ask: false, remember: null }, "Expo Go: no build number");
});

test("only a title with lines is shown", () => {
  assert.equal(whatsNewToShow(null), null);
  assert.equal(whatsNewToShow({ id: "r", title: "", lines: ["x"] }), null);
  assert.equal(whatsNewToShow({ id: "r", title: "t", lines: [" ", ""] }), null);
  assert.deepEqual(whatsNewToShow({ id: "r", title: "Ready", lines: [" One. ", "", "Two."] }), { id: "r", title: "Ready", lines: ["One.", "Two."] });
});

test("one line per change", () => {
  assert.equal(whatsNewBody({ lines: ["One.", "Two."] }), "One.\nTwo.");
});
