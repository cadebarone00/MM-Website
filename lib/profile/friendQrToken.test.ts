import { test } from "node:test";
import assert from "node:assert/strict";
import { FRIEND_QR_TTL_MS, signFriendToken, verifyFriendToken } from "./friendQrToken.ts";

const ID = "6f1c2a3b-1234-4abc-9def-0123456789ab";
const SECRET = "test-secret";
const T = 1_800_000_000_000;

test("a friend code works for 5 minutes, then expires", () => {
  assert.equal(FRIEND_QR_TTL_MS, 300_000);
  const token = signFriendToken(ID, T, SECRET);
  assert.deepEqual(verifyFriendToken(token, T + 299_999, SECRET), { ok: true, profileId: ID });
  assert.deepEqual(verifyFriendToken(token, T + 300_001, SECRET), { ok: false, reason: "expired" });
});

test("a changed, mis-signed or junk code is refused", () => {
  const token = signFriendToken(ID, T, SECRET);
  const last = token.at(-1) === "A" ? "B" : "A";
  assert.deepEqual(verifyFriendToken(token.slice(0, -1) + last, T, SECRET), { ok: false, reason: "invalid" });
  assert.deepEqual(verifyFriendToken(token, T, "other-secret"), { ok: false, reason: "invalid" });
  const [, exp, sig] = token.split(".");
  assert.deepEqual(verifyFriendToken(["7f1c2a3b-1234-4abc-9def-0123456789ab", exp, sig].join("."), T, SECRET), { ok: false, reason: "invalid" });
  assert.deepEqual(verifyFriendToken("a.b", T, SECRET), { ok: false, reason: "invalid" });
  assert.deepEqual(verifyFriendToken("", T, SECRET), { ok: false, reason: "invalid" });
});
