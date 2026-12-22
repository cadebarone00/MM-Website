import assert from "node:assert/strict";
import test from "node:test";
import { generateKeyPairSync, verify } from "node:crypto";
import { appleClientIdFromToken, appleClientSecret, revokeAppleAuthorization } from "./appleRevoke";

const b64url = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
const token = (payload: object) => `${b64url({ alg: "RS256" })}.${b64url(payload)}.sig`;
const decode = (part: string) => JSON.parse(Buffer.from(part, "base64url").toString("utf8"));

test("appleClientIdFromToken: only our two bundle ids", () => {
  assert.equal(appleClientIdFromToken(token({ aud: "site.themaroon.app" })), "site.themaroon.app");
  assert.equal(appleClientIdFromToken(token({ aud: "site.themaroon.app.dev" })), "site.themaroon.app.dev");
  assert.equal(appleClientIdFromToken(token({ aud: "com.other" })), null);
  assert.equal(appleClientIdFromToken("garbage"), null);
});

test("appleClientSecret: an ES256 JWT Apple accepts (kid, iss, sub, aud, 5 minutes)", () => {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString().replace(/\n/g, "\\n"); // pasted on one line, with literal \n
  assert.ok(!pem.includes("\n") && pem.includes("\\n"));
  const jwt = appleClientSecret({ teamId: "TEAM123456", keyId: "KEY1234567", privateKey: pem }, "site.themaroon.app", 1000);
  const [header, payload, signature] = jwt.split(".");
  assert.deepEqual(decode(header), { alg: "ES256", kid: "KEY1234567" });
  assert.deepEqual(decode(payload), { iss: "TEAM123456", iat: 1000, exp: 1300, aud: "https://appleid.apple.com", sub: "site.themaroon.app" });
  assert.equal(verify("SHA256", Buffer.from(`${header}.${payload}`), { key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "base64url")), true);
});

const env = () => {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  return { teamId: "TEAM123456", keyId: "KEY1234567", privateKey: privateKey.export({ type: "pkcs8", format: "pem" }).toString() };
};

test("revokeAppleAuthorization: swaps the code for a refresh token, then revokes it", async () => {
  const calls: { url: string; body: URLSearchParams }[] = [];
  const fetchFn = (async (url: string, init: { body: URLSearchParams }) => {
    calls.push({ url, body: new URLSearchParams(init.body) });
    return url.endsWith("/auth/token") ? new Response(JSON.stringify({ refresh_token: "r1" })) : new Response("");
  }) as unknown as typeof fetch;
  assert.equal(await revokeAppleAuthorization("code1", "site.themaroon.app", fetchFn, env()), true);
  assert.deepEqual(calls.map((c) => c.url), ["https://appleid.apple.com/auth/token", "https://appleid.apple.com/auth/revoke"]);
  assert.equal(calls[0].body.get("code"), "code1");
  assert.equal(calls[0].body.get("grant_type"), "authorization_code");
  assert.equal(calls[0].body.get("client_id"), "site.themaroon.app");
  assert.equal(calls[1].body.get("token"), "r1");
  assert.equal(calls[1].body.get("token_type_hint"), "refresh_token");
});

test("revokeAppleAuthorization: a failed token swap stops there; missing keys = nothing sent", async () => {
  const calls: string[] = [];
  const failing = (async (url: string) => { calls.push(url); return new Response("no", { status: 400 }); }) as unknown as typeof fetch;
  assert.equal(await revokeAppleAuthorization("code1", "site.themaroon.app", failing, env()), false);
  assert.deepEqual(calls, ["https://appleid.apple.com/auth/token"]);
  calls.length = 0;
  assert.equal(await revokeAppleAuthorization("code1", "site.themaroon.app", failing, null), false);
  assert.deepEqual(calls, []);
});
