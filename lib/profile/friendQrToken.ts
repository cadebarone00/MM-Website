import { createHmac, timingSafeEqual } from "node:crypto";

/** A friend QR code lasts 5 minutes, so a screenshot passed around later stops working (spec 2026-12-08 QR Invites). */
export const FRIEND_QR_TTL_MS = 300_000;

const sign = (body: string, secret: string) => createHmac("sha256", secret).update(body).digest("base64url");

/** `<profileId>.<expiresAt base36>.<signature>`, signed with FRIEND_QR_SECRET on the server. */
export function signFriendToken(profileId: string, nowMs: number, secret: string): string {
  const body = `${profileId}.${(nowMs + FRIEND_QR_TTL_MS).toString(36)}`;
  return `${body}.${sign(body, secret)}`;
}

export function verifyFriendToken(token: string, nowMs: number, secret: string): { ok: true; profileId: string } | { ok: false; reason: "expired" | "invalid" } {
  const parts = token.split(".");
  if (parts.length !== 3 || !/^[0-9a-f-]{36}$/i.test(parts[0]) || !/^[0-9a-z]+$/.test(parts[1])) return { ok: false, reason: "invalid" };
  const expected = Buffer.from(sign(`${parts[0]}.${parts[1]}`, secret));
  const given = Buffer.from(parts[2]);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return { ok: false, reason: "invalid" };
  if (nowMs > parseInt(parts[1], 36)) return { ok: false, reason: "expired" };
  return { ok: true, profileId: parts[0] };
}
