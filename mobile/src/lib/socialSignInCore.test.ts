import { test } from "node:test";
import { strict as assert } from "node:assert";
import { cancelledError, providersFromSettings, randomNonce } from "./socialSignInCore.ts";

test("providersFromSettings: Apple / Google only when Supabase says true", () => {
  assert.deepEqual(providersFromSettings({ external: { apple: true, google: false } }), { apple: true, google: false });
  assert.deepEqual(providersFromSettings({ external: { apple: true, google: true } }), { apple: true, google: true });
  for (const bad of [null, "x", {}, { external: null }, { external: { apple: "true" } }]) assert.deepEqual(providersFromSettings(bad), { apple: false, google: false });
});

test("randomNonce: bytes as hex", () => {
  assert.equal(randomNonce(new Uint8Array([0, 255, 16])), "00ff10");
});

test("cancelledError: backing out of Apple or Google is not an error", () => {
  assert.equal(cancelledError({ code: "ERR_REQUEST_CANCELED" }), true);
  assert.equal(cancelledError({ code: "12501" }), true);
  assert.equal(cancelledError({ code: "SIGN_IN_CANCELLED" }), true);
  assert.equal(cancelledError(new Error("x")), false);
  assert.equal(cancelledError(null), false);
});
