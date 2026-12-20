import test from "node:test";
import assert from "node:assert/strict";
import { tripGpsSettings, maySetSharedMarkers, MAX_PIN_SETTERS } from "./tripGpsScoring";
import { validSetup } from "./savedTripSetup";

const A = "11111111-1111-4111-8111-111111111111", B = "22222222-2222-4222-8222-222222222222";

test("defaults", () => assert.deepEqual(tripGpsSettings(null), { teesAndPins: "own", pinSetters: [], requireGpsScoring: false }));

test("reads saved values and drops junk", () => {
  assert.deepEqual(tripGpsSettings({ teesAndPins: "setters", pinSetters: [A, B, A, "not-an-id", 7], requireGpsScoring: true }), { teesAndPins: "setters", pinSetters: [A, B], requireGpsScoring: true });
  assert.equal(tripGpsSettings({ teesAndPins: "everyone" }).teesAndPins, "own");
});

test("who may set shared markers", () => {
  const setters = tripGpsSettings({ teesAndPins: "setters", pinSetters: [A] });
  assert.equal(maySetSharedMarkers(setters, A, false), true);
  assert.equal(maySetSharedMarkers(setters, B, false), false);
  assert.equal(maySetSharedMarkers(setters, B, true), true); // organizer or co-organizer
  assert.equal(maySetSharedMarkers(tripGpsSettings({ teesAndPins: "own", pinSetters: [A] }), A, true), false); // no shared markers in "own" mode
});

test("validSetup keeps the three keys and refuses bad ones", () => {
  // a good value round-trips
  const good = { teesAndPins: "setters", pinSetters: [A, B], requireGpsScoring: true };
  assert.equal(validSetup(good), true);
  assert.equal(validSetup({ teesAndPins: "own", pinSetters: [], requireGpsScoring: false }), true);
  // pinSetters with a non-UUID, a duplicate, or 9 ids is refused
  assert.equal(validSetup({ pinSetters: [A, "not-an-id"] }), false);
  assert.equal(validSetup({ pinSetters: [A, A] }), false);
  const nine = Array.from({ length: MAX_PIN_SETTERS + 1 }, (_, i) => `00000000-0000-4000-8000-00000000000${i}`);
  assert.equal(nine.length, 9);
  assert.equal(validSetup({ pinSetters: nine }), false);
  assert.equal(validSetup({ pinSetters: nine.slice(0, MAX_PIN_SETTERS) }), true); // exactly 8 is fine
  // teesAndPins "everyone" is refused
  assert.equal(validSetup({ teesAndPins: "everyone" }), false);
  // requireGpsScoring "yes" is refused
  assert.equal(validSetup({ requireGpsScoring: "yes" }), false);
});
