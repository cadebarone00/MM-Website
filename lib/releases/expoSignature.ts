import { createHmac, timingSafeEqual } from "node:crypto";

/** Expo signs each webhook (docs.expo.dev/eas/webhooks): header `expo-signature` = "sha1=" + HMAC-SHA1 (hex) of the raw body with our secret. */
export function expoSignatureOk(rawBody: string, header: string | null, secret: string | undefined): boolean {
  if (!secret || !header) return false;
  const wanted = Buffer.from(`sha1=${createHmac("sha1", secret).update(rawBody).digest("hex")}`);
  const got = Buffer.from(header);
  return got.length === wanted.length && timingSafeEqual(got, wanted);
}
