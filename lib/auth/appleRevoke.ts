import { createSign } from "node:crypto";

/**
 * Sign in with Apple account deletion (App Store guideline 5.1.1(v); owner 2026-12-21,
 * docs/superpowers/specs/2026-12-21-app-apple-google-sign-in-design.md): when an Apple person deletes their account, the
 * app re-signs in with Apple for a fresh authorization code, and we swap it for a refresh token and revoke it, so the
 * Apple link is cancelled. Keys come only from Vercel (APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY).
 */
const APPLE_CLIENT_IDS = ["site.themaroon.app", "site.themaroon.app.dev"] as const;
export type AppleClientId = (typeof APPLE_CLIENT_IDS)[number];
type AppleKeys = { teamId: string; keyId: string; privateKey: string };

/** The bundle id an Apple ID token was made for (its `aud`), if it's one of ours. Read only, not verified: call it only
 *  for a token Supabase has already verified in the same request. */
export function appleClientIdFromToken(idToken: string): AppleClientId | null {
  try {
    const payload = JSON.parse(Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8")) as { aud?: unknown };
    return APPLE_CLIENT_IDS.find((id) => id === payload.aud) ?? null;
  } catch {
    return null;
  }
}

/** Apple's "client secret": a 5-minute ES256 JWT signed with our Sign in with Apple key. */
export function appleClientSecret(keys: AppleKeys, clientId: string, now: number): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${part({ alg: "ES256", kid: keys.keyId })}.${part({ iss: keys.teamId, iat: now, exp: now + 300, aud: "https://appleid.apple.com", sub: clientId })}`;
  const signer = createSign("SHA256");
  signer.update(unsigned);
  const signature = signer.sign({ key: keys.privateKey.replace(/\\n/g, "\n"), dsaEncoding: "ieee-p1363" }).toString("base64url");
  return `${unsigned}.${signature}`;
}

function appleKeysFromEnv(): AppleKeys | null {
  const { APPLE_TEAM_ID: teamId, APPLE_KEY_ID: keyId, APPLE_PRIVATE_KEY: privateKey } = process.env;
  return teamId && keyId && privateKey ? { teamId, keyId, privateKey } : null;
}

/** Cancel the Apple link: authorization code → refresh token → revoke. Never throws; false when anything fails. */
export async function revokeAppleAuthorization(code: string, clientId: string, fetchFn: typeof fetch = fetch, keys: AppleKeys | null = appleKeysFromEnv()): Promise<boolean> {
  if (!keys || !code || !clientId) return false;
  try {
    const secret = appleClientSecret(keys, clientId, Math.floor(Date.now() / 1000));
    const post = (path: string, form: Record<string, string>) => fetchFn(`https://appleid.apple.com/auth/${path}`, {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(form), signal: AbortSignal.timeout(8000),
    });
    const swapped = await post("token", { client_id: clientId, client_secret: secret, code, grant_type: "authorization_code" });
    if (!swapped.ok) return false;
    const refresh = ((await swapped.json()) as { refresh_token?: unknown }).refresh_token;
    if (typeof refresh !== "string" || !refresh) return false;
    const revoked = await post("revoke", { client_id: clientId, client_secret: secret, token: refresh, token_type_hint: "refresh_token" });
    return revoked.ok;
  } catch {
    return false;
  }
}
