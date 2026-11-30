import { test } from "node:test";
import assert from "node:assert/strict";
import { createVerify, generateKeyPairSync } from "node:crypto";
import { SAMPLE_LOCAL_NOW, SAMPLE_TEAM_STEPS } from "../dev/sampleNotifications.ts";
import { apnsHost, apnsJwt, apnsKeyPem, apnsOutcome, apnsTopic, isBundleId, isIslandToken, islandPayload, islandPriority } from "./apnsLiveActivity.ts";
import { liveActivityAttributes, liveActivityState } from "./liveActivityState.ts";

const state = liveActivityState(SAMPLE_TEAM_STEPS.live, SAMPLE_LOCAL_NOW);
const now = new Date("2027-04-23T15:00:00Z");

test("Apple's sign-in token: ES256, our key id and team, checks out with the public key", () => {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const jwt = apnsJwt("KEY123", "65KG99L3KN", apnsKeyPem(pem.replace(/\n/g, "\\n")), 1_800_000_000);
  const [head, body, sig] = jwt.split(".");
  assert.deepEqual(JSON.parse(Buffer.from(head, "base64url").toString()), { alg: "ES256", kid: "KEY123" });
  assert.deepEqual(JSON.parse(Buffer.from(body, "base64url").toString()), { iss: "65KG99L3KN", iat: 1_800_000_000 });
  assert.ok(createVerify("SHA256").update(`${head}.${body}`).verify({ key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(sig, "base64url")));
});

test("the dev app uses Apple's sandbox; TestFlight / App Store production; Live Activity topic", () => {
  assert.equal(apnsHost("site.themaroon.app.dev"), "https://api.sandbox.push.apple.com");
  assert.equal(apnsHost("site.themaroon.app"), "https://api.push.apple.com");
  assert.equal(apnsTopic("site.themaroon.app"), "site.themaroon.app.push-type.liveactivity");
  assert.ok(isBundleId("site.themaroon.app") && !isBundleId("com.other.app"));
  assert.ok(isIslandToken("a1b2c3d4e5f60718") && !isIslandToken("ExponentPushToken[x]") && !isIslandToken("A1B2C3D4E5F60718"));
});

test("update, start and end messages", () => {
  assert.deepEqual(islandPayload({ event: "update", state }, now), { aps: { timestamp: 1_808_492_400, event: "update", "content-state": state } });
  const start = islandPayload({ event: "start", state, attributes: liveActivityAttributes(SAMPLE_TEAM_STEPS.live), alert: { title: "Trip", body: "Round 2 has started" } }, now).aps;
  assert.equal(start["attributes-type"], "RoundActivityAttributes");
  assert.deepEqual(Object.keys(start.attributes as object).sort(), ["round", "tripId", "tripName"]);
  assert.deepEqual(start.alert, { title: "Trip", body: "Round 2 has started" });
  assert.equal(start["input-push-token"], 1, "the app is woken to send the new activity's update address");
  const later = islandPayload({ event: "end", state, dismissAt: new Date(now.getTime() + 3_600_000) }, now).aps;
  assert.equal(later["dismissal-date"], 1_808_492_400 + 3600);
  assert.equal(islandPayload({ event: "end", state, dismissAt: new Date(0) }, now).aps["dismissal-date"], 1_808_492_400, "never in the past");
});

test("priority: score updates normal, big moments high", () => {
  assert.equal(islandPriority({ event: "update", state }, false), 5);
  assert.equal(islandPriority({ event: "update", state }, true), 10);
  assert.equal(islandPriority({ event: "end", state, dismissAt: now }, false), 10);
});

test("Apple's answers", () => {
  assert.equal(apnsOutcome(200, null), "sent");
  assert.equal(apnsOutcome(410, "Unregistered"), "forget");
  assert.equal(apnsOutcome(400, "BadDeviceToken"), "forget");
  assert.equal(apnsOutcome(400, "DeviceTokenNotForTopic"), "forget");
  assert.equal(apnsOutcome(403, "InvalidProviderToken"), "failed");
  assert.equal(apnsOutcome(429, "TooManyRequests"), "failed");
  assert.equal(apnsOutcome(0, null), "failed");
});
