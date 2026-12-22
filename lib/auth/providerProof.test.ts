import assert from "node:assert/strict";
import test from "node:test";
import { parseProviderProof, requestWithFreshProviderSignIn } from "./providerProof";

test("parseProviderProof: Apple / Google ID token, sensible sizes only", () => {
  assert.deepEqual(parseProviderProof({ provider: "apple", idToken: "t", nonce: "n", authorizationCode: "c" }), { provider: "apple", idToken: "t", nonce: "n", authorizationCode: "c" });
  assert.deepEqual(parseProviderProof({ provider: "google", idToken: "t" }), { provider: "google", idToken: "t" });
  assert.equal(parseProviderProof({ provider: "github", idToken: "t" }), null);
  assert.equal(parseProviderProof({ provider: "apple" }), null);
  assert.equal(parseProviderProof({ provider: "apple", idToken: "x".repeat(9000) }), null);
  assert.equal(parseProviderProof(null), null);
});

test("requestWithFreshProviderSignIn: only a sign-in as THIS account counts", async () => {
  const as = (id: string) => async () => ({ userId: id, accessToken: "at" });
  const b64url = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const proof = { provider: "apple" as const, idToken: `${b64url({ alg: "RS256" })}.${b64url({ sub: "apple-1" })}.sig` };
  const ok = await requestWithFreshProviderSignIn("me", proof, as("me"), ["apple-1"]);
  assert.equal(ok?.headers.get("authorization"), "Bearer at");
  assert.equal(await requestWithFreshProviderSignIn("me", proof, as("someone-else"), ["apple-1"]), null);
  assert.equal(await requestWithFreshProviderSignIn("me", proof, async () => null, ["apple-1"]), null);
  assert.equal(await requestWithFreshProviderSignIn("me", { provider: "apple", idToken: "garbage" }, as("me"), ["apple-1"]), null);
});

test("requestWithFreshProviderSignIn: a token for an Apple / Google account that isn't this account's is refused BEFORE any sign-in (no stray new account)", async () => {
  const b64url = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const idToken = `${b64url({ alg: "RS256" })}.${b64url({ sub: "google-other" })}.sig`;
  let called = false;
  const signIn = async () => { called = true; return { userId: "me", accessToken: "at" }; };
  assert.equal(await requestWithFreshProviderSignIn("me", { provider: "google", idToken }, signIn, ["google-mine"]), null);
  assert.equal(called, false);
  assert.ok(await requestWithFreshProviderSignIn("me", { provider: "google", idToken }, signIn, ["google-other"]));
});
