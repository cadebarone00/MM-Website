/**
 * Public "coming soon" website (project_specs.md, owner 2026-12-12). Until the app is out, strangers may only see the
 * marketing site and the sign-in pages; every other page sends a signed-out or non-admin visitor to the front page.
 * Admins (profiles.platform_role = 'admin') still open everything. Nothing here is deleted, only hidden.
 */

/** Pages strangers may open (exact path or anything under it). */
const PUBLIC_PREFIXES = [
  "/website",
  "/login",
  "/auth",
  "/forgot-password",
  "/reset-password",
  "/api", // the app and the email box need the server; each route keeps its own sign-in checks
  "/.well-known", // iPhone / Android links that open the app
  "/_next",
];

/** True when anyone may open this path. Files (anything ending in .ext, e.g. /manifest.webmanifest, /fonts/x.woff2) are public. */
export function isPublicSitePath(pathname: string): boolean {
  if (pathname === "/" || pathname === "") return true;
  // Legacy sign-in and recovery pages redirect here when V2 onboarding is enabled.
  if (["/start/log-in", "/start/forgot", "/start/reset-code", "/start/reset-password"].includes(pathname)) return true;
  if (/\/[^/]*\.[a-z0-9]+$/i.test(pathname)) return true;
  return PUBLIC_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/**
 * Whether the lock is on. PUBLIC_SITE_LOCK=on / off decides; when unset it is on only in Vercel Production, so local
 * dev (localhost /dev simulator) and preview deployments work as before.
 */
export function publicSiteLockEnabled(env: Record<string, string | undefined> = process.env): boolean {
  const flag = env.PUBLIC_SITE_LOCK?.trim().toLowerCase();
  if (flag === "on") return true;
  if (flag === "off") return false;
  return env.VERCEL_ENV === "production";
}

/**
 * The email waitlist ("Notify me") switch (owner E3, 2026-12-15): OFF until the privacy text, consent wording and
 * subscription management are approved. Only the exact text "on" opens it. The saved emails are never touched by this.
 * Server: WAITLIST_OPEN. The page code reads NEXT_PUBLIC_WAITLIST_OPEN (set at build time) to show or hide the box.
 */
export function waitlistOpen(env: Record<string, string | undefined> = process.env): boolean {
  return env.WAITLIST_OPEN?.trim().toLowerCase() === "on";
}

/** The email box: trims + lowercases a typed email, or null when it doesn't look like a real email. */
export function normalizeLaunchEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length < 6 || email.length > 320) return null;
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) return null;
  return email;
}
