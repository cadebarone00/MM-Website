/**
 * Public "coming soon" website (project_specs.md, owner 2026-12-12). Until the app is out, strangers may only see the
 * home page, Balata Press guide and sign-in pages; every other page sends a visitor to sign-in or the front page.
 * Admins (profiles.platform_role = 'admin') still open everything. Nothing here is deleted, only hidden.
 */

/** Legacy compatibility paths; API requests are checked by each handler, never blanket-public here. */
const PUBLIC_PREFIXES = [
  "/login",
  "/auth",
  "/forgot-password",
  "/reset-password",
  "/.well-known", // iPhone / Android links that open the app
];

/**
 * Balata Live spectator pages for one watch code (read only; /api/watch is never locked here). Open to everyone only when
 * Vercel SPECTATORS_PUBLIC=on, the same switch the newer site engine uses (siteAccess.ts) — needed for the Maroon Masters,
 * Jan 5 2027 (owner 2026-12-21). The pages and the database still hide Private events.
 */
const SPECTATOR_PAGE = /^\/(?:(?:balata-live|tap-in)\/[Ww][A-Za-z0-9-]{5,10}(?:\/tv)?|watch\/[Ww][A-Za-z0-9-]{5,10})$/;
export const spectatorsPublic = (env: Record<string, string | undefined> = process.env) => env.SPECTATORS_PUBLIC?.trim().toLowerCase() === "on";

/** The legal pages (owner 2026-12-21, App Store blocker A1): Apple, strangers and the app's Settings links must open them. */
export const LEGAL_PAGES = ["/privacy", "/terms", "/guidelines"] as const;

/** True only for the public marketing pages (/, /balata-press, /about), the legal pages, search-engine files, authentication plumbing, and app-link files. */
export function isPublicSitePath(pathname: string, env: Record<string, string | undefined> = process.env): boolean {
  if (pathname === "/" || pathname === "" || pathname === "/balata-press" || pathname === "/about") return true;
  if ((LEGAL_PAGES as readonly string[]).includes(pathname)) return true;
  if (spectatorsPublic(env) && SPECTATOR_PAGE.test(pathname)) return true;
  // Search-engine files (owner 2026-12-16: SEO for Balata Press). Without these Google is bounced to the home page.
  if (pathname === "/robots.txt" || pathname === "/sitemap.xml") return true;
  // Legacy sign-in and recovery pages redirect here when V2 onboarding is enabled.
  if (["/start/log-in", "/start/forgot", "/start/reset-code", "/start/reset-password"].includes(pathname)) return true;
  if (["/manifest.webmanifest", "/favicon.ico", "/icon.png", "/apple-icon.png", "/og-balata.png"].includes(pathname)) return true;
  if (/^\/(brand|marketing|fonts|assets|icons|email)\/[^/]+\.(png|jpe?g|webp|svg|gif|avif|ico|woff2?|ttf|otf|mp4)$/i.test(pathname)) return true;
  // The app's 3D holes (Scout): pictures and shapes only, no player data; the app's web window has no website login.
  if (/^\/course-3d\/([a-z0-9-]+\/)?[a-z0-9-]+\.(html|js|json|jpg)$/.test(pathname)) return true;
  if (/^\/_next\/(static|image)\//.test(pathname)) return true;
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
  // Open by default (owner 2026-12-16: "make the waitlist available"). WAITLIST_OPEN=off closes it.
  return env.WAITLIST_OPEN?.trim().toLowerCase() !== "off";
}

/** The email box: trims + lowercases a typed email, or null when it doesn't look like a real email. */
export function normalizeLaunchEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length < 6 || email.length > 320) return null;
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) return null;
  return email;
}
