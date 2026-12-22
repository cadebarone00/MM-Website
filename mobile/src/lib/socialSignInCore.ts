/**
 * Sign in with Apple / Google, the parts that run anywhere (owner 2026-12-21,
 * docs/superpowers/specs/2026-12-21-app-apple-google-sign-in-design.md). The native calls are in socialSignIn.ts.
 */
export type SocialResult = "ok" | "cancelled" | { error: string };

/** Which providers Supabase has on (its public /auth/v1/settings). Anything unexpected = neither, so no broken pills. */
export function providersFromSettings(json: unknown): { apple: boolean; google: boolean } {
  const external = json && typeof json === "object" ? (json as { external?: unknown }).external : null;
  const on = external && typeof external === "object" ? (external as Record<string, unknown>) : {};
  return { apple: on.apple === true, google: on.google === true };
}

/** The raw nonce (hex). Apple gets its SHA-256; Supabase gets the raw one, and checks they match. */
export function randomNonce(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// Apple: ERR_REQUEST_CANCELED. Google: SIGN_IN_CANCELLED (iOS -5 / Android 12501 in older versions).
const CANCEL_CODES = new Set(["ERR_REQUEST_CANCELED", "ERR_CANCELED", "SIGN_IN_CANCELLED", "12501", "-5"]);

/** The person backed out of the Apple / Google sheet: say nothing. */
export function cancelledError(error: unknown): boolean {
  const code = error && typeof error === "object" ? (error as { code?: unknown }).code : undefined;
  return code !== undefined && CANCEL_CODES.has(String(code));
}
