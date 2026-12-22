import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { expoSignatureOk } from "./expoSignature.ts";

test("only Expo's signed webhooks are accepted", () => {
  const body = '{"id":"b1","platform":"ios","status":"finished"}';
  const secret = "a-secret-at-least-16-chars";
  const good = `sha1=${createHmac("sha1", secret).update(body).digest("hex")}`;
  assert.equal(expoSignatureOk(body, good, secret), true);
  assert.equal(expoSignatureOk(`${body} `, good, secret), false, "body changed");
  assert.equal(expoSignatureOk(body, good, "another-secret-xxxxxxx"), false);
  assert.equal(expoSignatureOk(body, null, secret), false);
  assert.equal(expoSignatureOk(body, good, undefined), false, "no secret set = refuse everything");
});
