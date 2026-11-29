import "server-only";
import { connect, type ClientHttp2Session } from "node:http2";
import { apnsHost, apnsJwt, apnsKeyPem, apnsOutcome, apnsTopic, islandPayload, islandPriority, type BundleId, type IslandEvent } from "./apnsLiveActivity.ts";

/**
 * Live Activity S4: sends Live Activity messages straight to Apple (HTTP/2, the APNs key). Needs APNS_KEY_ID,
 * APNS_TEAM_ID and APNS_KEY (the .p8 text); without them `apnsReady()` is false and nothing is sent.
 */
export const apnsReady = () => !!(process.env.APNS_KEY_ID && process.env.APNS_TEAM_ID && process.env.APNS_KEY);

// Apple wants the same sign-in token reused (a new one at most every 20 min, each good for an hour): keep one 40 min.
let signed: { jwt: string; at: number } | null = null;
function jwt(now: Date): string {
  const seconds = Math.floor(now.getTime() / 1000);
  if (!signed || seconds - signed.at > 40 * 60) {
    signed = { jwt: apnsJwt(process.env.APNS_KEY_ID!, process.env.APNS_TEAM_ID!, apnsKeyPem(process.env.APNS_KEY!), seconds), at: seconds };
  }
  return signed.jwt;
}

export type IslandSend = { token: string; bundleId: BundleId; message: IslandEvent; bigMoment?: boolean };
export type IslandResult = { token: string; outcome: "sent" | "forget" | "failed" };

function post(session: ClientHttp2Session, send: IslandSend, now: Date): Promise<IslandResult> {
  return new Promise((resolve) => {
    const done = (outcome: IslandResult["outcome"]) => resolve({ token: send.token, outcome });
    const request = session.request({
      ":method": "POST", ":path": `/3/device/${send.token}`,
      authorization: `bearer ${jwt(now)}`, "apns-push-type": "liveactivity", "apns-topic": apnsTopic(send.bundleId),
      "apns-priority": String(islandPriority(send.message, send.bigMoment ?? false)), "content-type": "application/json",
    });
    let status = 0;
    let body = "";
    request.setTimeout(10_000, () => { request.close(); done("failed"); });
    request.on("response", (headers) => { status = Number(headers[":status"] ?? 0); });
    request.on("data", (chunk) => { body += chunk; });
    request.on("end", () => {
      let reason: string | null = null;
      try { reason = body ? (JSON.parse(body) as { reason?: string }).reason ?? null : null; } catch { /* not JSON */ }
      if (status !== 200) console.warn("Live Activity push:", status, reason);
      done(apnsOutcome(status, reason));
    });
    request.on("error", () => done("failed"));
    request.end(JSON.stringify(islandPayload(send.message, now)));
  });
}

/** Sends each message (one connection per Apple server); never throws. */
export async function sendIslandPushes(sends: IslandSend[], now = new Date()): Promise<IslandResult[]> {
  if (!apnsReady() || !sends.length) return [];
  const results: IslandResult[] = [];
  const hosts = [...new Set(sends.map((s) => apnsHost(s.bundleId)))];
  for (const host of hosts) {
    const mine = sends.filter((s) => apnsHost(s.bundleId) === host);
    let session: ClientHttp2Session | null = null;
    try {
      session = connect(host);
      session.on("error", () => undefined);
      results.push(...await Promise.all(mine.map((s) => post(session!, s, now))));
    } catch (error) {
      console.error("Live Activity push failed:", error instanceof Error ? error.message : error);
      results.push(...mine.map((s) => ({ token: s.token, outcome: "failed" as const })));
    } finally {
      session?.close();
    }
  }
  return results;
}
