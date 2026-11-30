import { createSign } from "node:crypto";
import type { LiveActivityAttributes, LiveActivityState } from "./liveActivityState.ts";

/**
 * Live Activity S4 (project_specs.md "Live Activity S4"): the messages our server sends straight to Apple (APNs) to
 * update, pop up or end a round's Live Activity with the app closed. Expo's push service can't do Live Activities.
 * Pure and tested; the sending is lib/notifications/apnsServer.ts.
 * Apple's docs: "Starting and updating Live Activities with ActivityKit push notifications" (push type `liveactivity`,
 * topic `<bundle id>.push-type.liveactivity`, a signed token from the APNs key, `/3/device/<token>`).
 */
export const BUNDLE_IDS = ["site.themaroon.app", "site.themaroon.app.dev"] as const;
export type BundleId = (typeof BUNDLE_IDS)[number];
export const isBundleId = (value: unknown): value is BundleId => (BUNDLE_IDS as readonly unknown[]).includes(value);
export const isIslandToken = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{16,400}$/.test(value);

/** The dev app (Mac / development builds) talks to Apple's sandbox; TestFlight and the App Store to production. */
export const apnsHost = (bundleId: BundleId) => bundleId.endsWith(".dev") ? "https://api.sandbox.push.apple.com" : "https://api.push.apple.com";
export const apnsTopic = (bundleId: BundleId) => `${bundleId}.push-type.liveactivity`;

/** Apple's sign-in for our server: a short token signed with the APNs key (ES256), good for up to an hour. */
export function apnsJwt(keyId: string, teamId: string, keyPem: string, nowSeconds: number): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${part({ alg: "ES256", kid: keyId })}.${part({ iss: teamId, iat: nowSeconds })}`;
  const signature = createSign("SHA256").update(unsigned).sign({ key: keyPem, dsaEncoding: "ieee-p1363" }).toString("base64url");
  return `${unsigned}.${signature}`;
}

/** A `.p8` pasted into an env var: real line breaks, or `\n` written out. */
export const apnsKeyPem = (raw: string) => raw.replace(/\\n/g, "\n").trim();

export type IslandEvent =
  | { event: "update"; state: LiveActivityState }
  /** Pops it up with the app closed (iOS 17.2+). Apple asks for an alert; it shows as the island lighting up. */
  | { event: "start"; state: LiveActivityState; attributes: LiveActivityAttributes; alert: { title: string; body: string } }
  /** Ends it; it stays on the lock screen until `dismissAt` (now = gone right away). */
  | { event: "end"; state: LiveActivityState; dismissAt: Date };

export type IslandPayload = { aps: Record<string, unknown> };

export function islandPayload(message: IslandEvent, now: Date): IslandPayload {
  const timestamp = Math.floor(now.getTime() / 1000);
  const aps: Record<string, unknown> = { timestamp, event: message.event, "content-state": message.state };
  if (message.event === "start") {
    aps["attributes-type"] = "RoundActivityAttributes";
    aps.attributes = message.attributes;
    aps.alert = message.alert;
    // iOS 18+: also wake the app to hand it this new activity's update address, so the server can keep it current
    // while the app stays closed (without it the address only arrives the next time the app is opened).
    aps["input-push-token"] = 1;
  }
  if (message.event === "end") aps["dismissal-date"] = Math.max(timestamp, Math.floor(message.dismissAt.getTime() / 1000));
  return { aps };
}

/** Big moments (popping up, going live, ending) go at high priority; score updates at normal, inside Apple's limit. */
export const islandPriority = (message: IslandEvent, bigMoment: boolean) => message.event === "update" && !bigMoment ? 5 : 10;

/** Apple's answer → sent, forget the token (the activity or the phone is gone), or failed (try again next time). */
export function apnsOutcome(status: number, reason: string | null): "sent" | "forget" | "failed" {
  if (status === 200) return "sent";
  if (status === 410) return "forget";
  if (status === 400 && (reason === "BadDeviceToken" || reason === "DeviceTokenNotForTopic")) return "forget";
  return "failed";
}
