/**
 * The glue between middleware.ts and the mode engine (siteMode.ts), kept free of Next.js so it can be tested with fake visitors.
 *
 * SITE_ACCESS_ENGINE   off (default, unset)  the legacy lock in publicSite.ts remains active.
 *                      shadow                the engine runs and only LOGS what it would have done; nobody is blocked.
 *                      on                    the engine decides. Production defaults to on when the flag is unset.
 * SITE_MODE            private | prelaunch | launch (see resolveSiteMode: unset = prelaunch, a typo = private, launch is held back).
 * SPECTATORS_PUBLIC    "on" explicitly opens approved spectator pages; otherwise they require an approved login.
 * WAITLIST_OPEN        "on" opens the email waitlist (publicSite.ts waitlistOpen).
 *
 * Who gets in initially: ADMINS ONLY (profiles.platform_role = 'admin': Cade and Cam). Testers can be added later
 * once there is an approved, revocable source of truth. Anything that can't be checked fails closed.
 */
import { decideAccess, resolveSiteMode, STRANGER, type AccessConfig, type Decision, type ResolvedSiteMode, type Visitor } from "./siteMode";
import { waitlistOpen } from "./publicSite";

export type EngineSetting = "off" | "shadow" | "on";
export function engineSetting(env: Record<string, string | undefined> = process.env): EngineSetting {
  const v = env.SITE_ACCESS_ENGINE?.trim().toLowerCase();
  if (v === "on" || v === "shadow") return v;
  if (v === "off") return "off";
  return env.VERCEL_ENV === "production" ? "on" : "off";
}

export function accessConfig(env: Record<string, string | undefined> = process.env): AccessConfig & { mode: ResolvedSiteMode } {
  return {
    mode: resolveSiteMode(env.SITE_MODE),
    spectatorPublic: env.SPECTATORS_PUBLIC?.trim().toLowerCase() === "on",
    waitlistOpen: waitlistOpen(env),
  };
}

/** Kinds of path where a signed-in person is never treated differently from a stranger: no look-up is needed. */
const NO_LOOKUP_NEEDED = new Set<Decision["kind"]>(["signup", "waitlist"]);
/** Plain public files: middleware can return at once, before any session work. */
export const QUICK_PASS_KINDS = new Set<Decision["kind"]>(["technical", "asset", "seo_file"]);

export type SiteAccessDeps = {
  /** The signed-in account from the website's cookie, or null. */
  cookieUserId(): Promise<string | null>;
  /** The account behind an app "Authorization: Bearer" token, or null when the token is dead. */
  bearerUserId(token: string): Promise<string | null>;
  isAdmin(userId: string): Promise<boolean>;
};

export type SiteAccessResult = { decision: Decision; visitor: { signedIn: boolean; admin: boolean }; lookedUp: boolean };

/**
 * The phone app calling the API: its sign-in rides as an "Authorization: Bearer" token (the website uses cookies).
 * The site gate is for the website only (owner Cam 2026-12-16), so these pass; each API route still checks the token.
 */
export function isAppApiRequest(request: { path: string; authorization: string | null }): boolean {
  return request.path.startsWith("/api/") && /^Bearer\s+\S+$/i.test(request.authorization ?? "");
}

export async function evaluateSiteAccess(
  request: { path: string; method: string; authorization: string | null },
  deps: SiteAccessDeps,
  config: AccessConfig,
): Promise<SiteAccessResult> {
  const first = decideAccess(request, STRANGER, config);
  if (isAppApiRequest(request)) {
    return { decision: { action: "allow", kind: first.kind, reason: "phone app API request: the site gate is website-only" }, visitor: { signedIn: false, admin: false }, lookedUp: false };
  }
  if (first.action === "allow" || NO_LOOKUP_NEEDED.has(first.kind) || (first.action === "deny" && first.code === "bad_path")) {
    return { decision: first, visitor: { signedIn: false, admin: false }, lookedUp: false };
  }
  try {
    // An app request carrying a token answers for that token only (a dead token is a stranger, never the cookie's account).
    const token = /^Bearer\s+(\S+)$/i.exec(request.authorization ?? "")?.[1];
    const userId = token ? await deps.bearerUserId(token) : await deps.cookieUserId();
    if (!userId) return { decision: first, visitor: { signedIn: false, admin: false }, lookedUp: true };
    const admin = await deps.isAdmin(userId);
    const visitor: Visitor = { signedIn: true, admin, tester: "none" }; // testers are not let in yet
    return { decision: decideAccess(request, visitor, config), visitor: { signedIn: true, admin }, lookedUp: true };
  } catch {
    // Could not check who this is: refuse (never guess).
    return {
      decision: { action: "deny", status: 503, code: "access_check_unavailable", kind: first.kind, reason: "visitor lookup failed; failing closed" },
      visitor: { signedIn: false, admin: false }, lookedUp: true,
    };
  }
}

/** What the visitor is told when refused (JSON for the app and API; plain text for the rare page refusal). */
export const REFUSAL_MESSAGES: Record<string, string> = {
  sign_in_required: "Sign in to continue.",
  not_a_tester: "This account doesn't have access yet.",
  admin_only: "Administrators only.",
  signups_closed: "Registration isn't open yet.",
  waitlist_closed: "The waiting list isn't open yet.",
  access_check_unavailable: "Couldn't check access. Try again.",
  bad_path: "Bad request.",
};
export const refusalMessage = (code: string) => REFUSAL_MESSAGES[code] ?? "Not available.";

/** A safe description of a path for logs: the first segment (two for /api), never a watch code, token or id. */
export function loggablePath(path: string): string {
  const parts = path.split("?")[0].split("/").filter(Boolean);
  return "/" + parts.slice(0, parts[0] === "api" ? 2 : 1).join("/");
}
