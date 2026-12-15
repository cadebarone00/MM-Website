/**
 * Website availability modes (project_specs.md "Balata public website foundation", Phase 1, owner 2026-12-15).
 *
 * ONE pure function decides who may open a path in each mode: `decideAccess`. Plain data in, a decision out; no
 * network, no cookies, no Next.js. It is NOT connected to middleware.ts yet (Phase 2). Middleware will later look up
 * who the visitor is (signed in? admin? active tester?) and call this, so every rule lives, and is tested, in one place.
 *
 *   private    nothing is public except sign-in (and what sign-in pages need); only admins and active testers get in.
 *   prelaunch  the approved marketing pages are public; the rest is for admins and active testers (a login is NOT enough).
 *   launch     built, NOT activatable: LAUNCH_ACTIVATION_ENABLED is false, so "launch" behaves as prelaunch. A later,
 *              deliberate change to this file is the only way to turn it on.
 *
 * Default-deny: a path that no rule names is "protected". No whole-folder rule makes pages public: every public page is
 * an exact path (or one named pattern with a validated value, like a game slug or a watch code). A file extension never
 * makes anything public: public files are named folders with an approved extension list.
 */

import { GAME_RULES } from "./gameRules";

export type SiteMode = "private" | "prelaunch" | "launch";
export const SITE_MODES: readonly SiteMode[] = ["private", "prelaunch", "launch"];

/** The one switch that lets "launch" mean launch. Stays false until the owner approves going live. */
export const LAUNCH_ACTIVATION_ENABLED = false;

export type SiteModeStatus = "ok" | "unset_default" | "invalid_failsafe" | "launch_not_enabled";
export type ResolvedSiteMode = { mode: SiteMode; status: SiteModeStatus; requested: string | null };

/**
 * Turns a raw setting (env text, a database value) into the mode actually used.
 *  - unset / empty            -> the default (prelaunch), status "unset_default"
 *  - not exactly one of the three words (typo, "Pre-Launch", a number...) -> **private** (the strictest), "invalid_failsafe"
 *  - "launch" while activation is off -> prelaunch, "launch_not_enabled"
 * It never throws, and it never turns an unknown value into something more open than the default.
 */
export function resolveSiteMode(
  raw: unknown,
  options: { defaultMode?: SiteMode; launchEnabled?: boolean } = {},
): ResolvedSiteMode {
  const defaultMode = options.defaultMode ?? "prelaunch";
  const launchEnabled = options.launchEnabled ?? LAUNCH_ACTIVATION_ENABLED;
  if (raw === undefined || raw === null || (typeof raw === "string" && raw.trim() === "")) return { mode: defaultMode, status: "unset_default", requested: null };
  if (typeof raw !== "string") return { mode: "private", status: "invalid_failsafe", requested: null };
  const word = raw.trim().toLowerCase();
  if (!(SITE_MODES as readonly string[]).includes(word)) return { mode: "private", status: "invalid_failsafe", requested: raw.slice(0, 40) };
  if (word === "launch" && !launchEnabled) return { mode: "prelaunch", status: "launch_not_enabled", requested: word };
  return { mode: word as SiteMode, status: "ok", requested: word };
}

// ---------------------------------------------------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------------------------------------------------

export type NormalizedPath = { ok: true; path: string } | { ok: false; reason: string };

/**
 * One clean form of a request path, or a refusal. Matching is done on this form only, so odd spellings can't slip past a
 * rule: query/hash are dropped, one level of %-decoding, a single trailing slash removed. Refused outright: a path that
 * doesn't start with "/", backslashes, control characters, encoded slashes (%2f, %5c), "//", "." or ".." segments,
 * broken %-encoding, and anything over 2048 characters. Case is kept (rules are exact-case).
 */
export function normalizeRequestPath(raw: string): NormalizedPath {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 2048) return { ok: false, reason: "bad_length" };
  let p = raw.split(/[?#]/)[0];
  if (!p.startsWith("/")) return { ok: false, reason: "not_absolute" };
  if (/%2f|%5c|%00/i.test(p)) return { ok: false, reason: "encoded_separator" };
  if (p.includes("\\")) return { ok: false, reason: "backslash" };
  try { p = decodeURIComponent(p); } catch { return { ok: false, reason: "bad_encoding" }; }
  if (/[\u0000-\u001f\u007f\\]/.test(p)) return { ok: false, reason: "control_character" };
  if (p.includes("//")) return { ok: false, reason: "double_slash" };
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  if (p.split("/").some((segment) => segment === "." || segment === "..")) return { ok: false, reason: "dot_segment" };
  return { ok: true, path: p };
}

// ---------------------------------------------------------------------------------------------------------------------
// The route table: what is named, and why. Everything not named is "protected".
// ---------------------------------------------------------------------------------------------------------------------

export type RouteKind =
  | "marketing" | "seo_file" | "technical" | "asset" | "signin" | "signup" | "spectator" | "waitlist"
  | "cron" | "account_rights" | "admin" | "protected";
export type RouteClass = { kind: RouteKind; surface: "page" | "api" | "file"; why: string };

const GET_HEAD = ["GET", "HEAD"] as const;
type Rule = { exact?: readonly string[]; test?: RegExp; methods?: readonly string[]; kind: RouteKind; why: string; surface?: "page" | "api" | "file" };

/** Marketing pages, EXACT paths (owner E4, 2026-12-15). `/privacy`, `/about`, `/contact` and `/balata-press` are built in Phase 5; until a page exists the path simply 404s. */
const MARKETING_PAGES = ["/", "/balata-press", "/about", "/privacy", "/contact"] as const;
/** Pages that were already public before this project and keep their URLs (owner: preserve public URLs). Held to the owner's confirmation. */
const CARRYOVER_PAGES = ["/website", "/website/games", "/website/help", "/website/open"] as const;

/** Balata Live / watch codes: "W" + 5 letters or digits (the pages also accept dashes). The page and API validate the code itself. */
const WATCH_CODE = "[Ww][A-Za-z0-9-]{5,10}";

const RULES: readonly Rule[] = [
  // --- always available in every mode: what sign-in, app links and the browser need -------------------------------
  { exact: ["/.well-known/apple-app-site-association", "/.well-known/assetlinks.json"], methods: GET_HEAD, kind: "technical", surface: "file", why: "iPhone / Android app-link files: Apple and Google fetch them with no login and no redirect" },
  { exact: ["/manifest.webmanifest", "/favicon.ico", "/icon.png", "/apple-icon.png"], methods: GET_HEAD, kind: "technical", surface: "file", why: "browser tab icon and web-app manifest" },
  { test: /^\/_next\/(static|image)(\/.*)?$/, methods: GET_HEAD, kind: "technical", surface: "file", why: "the site's own compiled scripts, styles and optimized images (contain no data)" },
  // search-engine files: only when the public site is on
  { exact: ["/robots.txt", "/sitemap.xml"], methods: GET_HEAD, kind: "seo_file", surface: "file", why: "search-engine files" },
  // approved public asset folders (named folders, approved extensions only; see ASSET_FOLDERS)
  // sign-in plumbing
  { exact: ["/login", "/login/email", "/forgot-password", "/reset-password", "/auth/callback", "/auth/website-complete", "/start/log-in", "/start/forgot", "/start/reset-code", "/start/reset-password"], methods: GET_HEAD, kind: "signin", surface: "page", why: "sign-in, password reset and email-link return pages (testers must be able to sign in)" },
  { exact: ["/api/auth/login", "/api/auth/forgot-password", "/api/auth/verify-code", "/api/auth/resend-verification", "/api/auth/oauth", "/api/auth/password-session"], methods: ["POST"], kind: "signin", surface: "api", why: "pre-login steps: sign in, recover a password, confirm an emailed code (rate-limited by the route)" },
  // sign-up: closed until launch
  { exact: ["/signup", "/new-user", "/start"], methods: GET_HEAD, kind: "signup", surface: "page", why: "account sign-up screens (closed before launch)" },
  { test: /^\/start\/[^/]+$/, methods: GET_HEAD, kind: "signup", surface: "page", why: "sign-up steps (closed before launch)" },
  { exact: ["/api/auth/signup", "/api/auth/age-check"], methods: ["POST"], kind: "signup", surface: "api", why: "registration (closed before launch)" },
  // the waitlist: its own switch, off by default
  { exact: ["/api/launch-interest"], methods: ["POST"], kind: "waitlist", surface: "api", why: "email waitlist (off until the privacy text, consent and unsubscribe are approved)" },
  // the app's start-up check (before sign-in)
  { exact: ["/api/app/version"], methods: GET_HEAD, kind: "technical", surface: "api", why: "the app asks for the oldest supported build before it signs in" },
  // cron jobs: the route itself checks CRON_SECRET
  { test: /^\/api\/internal\/[^/]+(\/.*)?$/, methods: GET_HEAD, kind: "cron", surface: "api", why: "scheduled jobs; each route requires the cron secret and has no user" },
  // rights every signed-in account keeps, tester or not (deleting your account, privacy requests, signing out)
  { exact: ["/settings/delete-account"], methods: GET_HEAD, kind: "account_rights", surface: "page", why: "an account holder can always delete their account" },
  { exact: ["/api/account/delete", "/api/account/privacy", "/api/account/sessions", "/api/account/me", "/api/auth/signout"], kind: "account_rights", surface: "api", why: "deleting, privacy requests, session list and sign-out never depend on tester status" },
  // admin and development areas: administrators only (a tester is not an administrator)
  { test: /^\/(admin|dev|portal\/admin)(\/.*)?$/, kind: "admin", surface: "page", why: "admin dashboard, development simulators, legacy admin pages" },
  { test: /^\/api\/(admin|dev|portal\/admin)(\/.*)?$/, kind: "admin", surface: "api", why: "admin and development APIs" },
];

/** Public file folders: exact folder, approved extensions, and the reason. Anything not listed here is not a public file. */
const IMAGE_EXT = ["png", "jpg", "jpeg", "webp", "svg", "gif", "avif", "ico"] as const;
const FONT_EXT = ["woff", "woff2", "ttf", "otf"] as const;
export type AssetFolder = { prefix: string; extensions: readonly string[]; why: string };
export const ASSET_FOLDERS: readonly AssetFolder[] = [
  { prefix: "/marketing/", extensions: [...IMAGE_EXT, "mp4"], why: "marketing images and device frames; Balata Live pages also use them" },
  { prefix: "/brand/", extensions: IMAGE_EXT, why: "Balata logos and wordmark" },
  { prefix: "/fonts/", extensions: FONT_EXT, why: "site fonts" },
  { prefix: "/assets/", extensions: IMAGE_EXT, why: "shared interface images" },
  { prefix: "/icons/", extensions: IMAGE_EXT, why: "app and web icons (not the .txt image-prompt file)" },
  { prefix: "/email/", extensions: ["png", "jpg", "jpeg", "gif"], why: "pictures that emails link to (mail apps fetch them with no login)" },
  { prefix: "/images/", extensions: IMAGE_EXT, why: "homepage hero images (components/marketing/WebsiteHero.tsx)" },
];
export const ASSET_FILES: readonly string[] = ["/og-balata.png"];

/** Everything the owner has NOT approved as public stays out of ASSET_FOLDERS on purpose; see docs/architecture/public-assets-inventory.md. */
export type RouteClassifyConfig = { gameSlugs?: ReadonlySet<string> };

const DEFAULT_GAME_SLUGS: ReadonlySet<string> = new Set(GAME_RULES.map((g) => g.slug));

const METHOD_OK = (rule: { methods?: readonly string[] }, method: string) => !rule.methods || rule.methods.includes(method);

/** Names a path's class. A path nothing names is "protected". Takes an already-normalized path. */
export function classifyRoute(path: string, method: string, config: RouteClassifyConfig = {}): RouteClass {
  const m = method.toUpperCase();
  const isApi = path === "/api" || path.startsWith("/api/");

  // 1. exact marketing pages
  if (GET_HEAD.includes(m as "GET") && (MARKETING_PAGES as readonly string[]).includes(path)) return { kind: "marketing", surface: "page", why: "approved marketing page" };
  if (GET_HEAD.includes(m as "GET") && (CARRYOVER_PAGES as readonly string[]).includes(path)) return { kind: "marketing", surface: "page", why: "pre-existing public page; URL preserved" };
  const slug = /^\/website\/games\/([a-z0-9-]{1,80})$/.exec(path)?.[1];
  if (slug && GET_HEAD.includes(m as "GET") && (config.gameSlugs ?? DEFAULT_GAME_SLUGS).has(slug)) return { kind: "marketing", surface: "page", why: "a published golf game rules page (slug is one of the known games)" };

  // 2. Balata Live / watch spectator pages and the one read-only API they call (codes are validated here AND by the routes)
  if (GET_HEAD.includes(m as "GET")) {
    if (new RegExp(`^/(balata-live|tap-in)/${WATCH_CODE}(/tv)?$`).test(path)) return { kind: "spectator", surface: "page", why: "Balata Live spectator page for one watch code (read only)" };
    if (new RegExp(`^/watch/${WATCH_CODE}$`).test(path)) return { kind: "spectator", surface: "page", why: "watch page for one watch code (read only)" };
    if (new RegExp(`^/api/watch/${WATCH_CODE}$`).test(path)) return { kind: "spectator", surface: "api", why: "read-only data for one watch code; the database function hides Private events" };
  }

  // 3. public asset folders, approved extensions only
  if (GET_HEAD.includes(m as "GET")) {
    if (ASSET_FILES.includes(path)) return { kind: "asset", surface: "file", why: "approved site image" };
    const folder = ASSET_FOLDERS.find((f) => path.startsWith(f.prefix));
    if (folder) {
      const ext = /\.([a-z0-9]+)$/i.exec(path)?.[1]?.toLowerCase();
      if (ext && folder.extensions.includes(ext) && path.length > folder.prefix.length) return { kind: "asset", surface: "file", why: folder.why };
    }
  }

  // 4. the remaining named rules
  for (const rule of RULES) {
    const hit = (rule.exact && rule.exact.includes(path)) || (rule.test && rule.test.test(path));
    if (hit && METHOD_OK(rule, m)) return { kind: rule.kind, surface: rule.surface ?? (isApi ? "api" : "page"), why: rule.why };
  }

  // 5. default-deny
  return { kind: "protected", surface: isApi ? "api" : "page", why: "not named by any rule (default deny)" };
}

// ---------------------------------------------------------------------------------------------------------------------
// The decision
// ---------------------------------------------------------------------------------------------------------------------

/** Who is asking, already looked up by the caller. `tester: "unknown"` means the lookup failed (the gate then fails closed). */
export type Visitor = { signedIn: boolean; admin: boolean; tester: "active" | "none" | "unknown" };
export const STRANGER: Visitor = { signedIn: false, admin: false, tester: "none" };

export type AccessConfig = {
  mode: ResolvedSiteMode | string | null | undefined;
  /** Public Balata Live spectator access. Independent of the mode (owner E1); the event's own Public / Link / Private setting is enforced by the data. Default on. */
  spectatorPublic?: boolean;
  /** The email waitlist. Default OFF (owner E3). */
  waitlistOpen?: boolean;
  gameSlugs?: ReadonlySet<string>;
  /** TESTS ONLY: lets the unit tests exercise the (inactive) launch rules. The real middleware never passes this, so "launch" stays off. */
  launchEnabled?: boolean;
};

export type Decision =
  | { action: "allow"; kind: RouteKind; reason: string }
  | { action: "redirect"; to: string; kind: RouteKind; reason: string }
  | { action: "deny"; status: number; code: string; kind: RouteKind; reason: string };

const allow = (c: RouteClass, reason: string): Decision => ({ action: "allow", kind: c.kind, reason });
const redirect = (c: RouteClass, to: string, reason: string): Decision => ({ action: "redirect", to, kind: c.kind, reason });
const deny = (c: RouteClass, status: number, code: string, reason: string): Decision => ({ action: "deny", status, code, kind: c.kind, reason });

/** Where a refused page visitor is sent: the public front page, or (private mode, where there is none) the sign-in page. */
export const homeFor = (mode: SiteMode): string => (mode === "private" ? "/login" : "/");

function toResolved(value: AccessConfig["mode"], launchEnabled: boolean): ResolvedSiteMode {
  if (value && typeof value === "object") {
    const mode = (value as ResolvedSiteMode).mode;
    if (SITE_MODES.includes(mode)) return mode === "launch" && !launchEnabled ? { mode: "prelaunch", status: "launch_not_enabled", requested: "launch" } : (value as ResolvedSiteMode);
    return { mode: "private", status: "invalid_failsafe", requested: null };
  }
  return resolveSiteMode(value, { launchEnabled });
}

/** The decision for one request. Never throws. */
export function decideAccess(request: { path: string; method: string }, who: Visitor, config: AccessConfig): Decision {
  const normalized = normalizeRequestPath(request.path);
  const method = (request.method || "GET").toUpperCase();
  // Launch can never be reached unless activation is enabled (enforced for text settings and for hand-built values alike).
  const mode: SiteMode = toResolved(config.mode, config.launchEnabled ?? LAUNCH_ACTIVATION_ENABLED).mode;
  if (!normalized.ok) return deny({ kind: "protected", surface: "page", why: normalized.reason }, 400, "bad_path", `unsafe path: ${normalized.reason}`);
  const path = normalized.path;
  const isApi = path === "/api" || path.startsWith("/api/");

  // CORS preflight carries no login by design; the real request that follows is judged on its own (middleware answers it today).
  if (method === "OPTIONS" && isApi) return allow({ kind: "technical", surface: "api", why: "preflight" }, "CORS preflight has no credentials and no data");

  const cls = classifyRoute(path, method, { gameSlugs: config.gameSlugs });
  const home = homeFor(mode);
  const needSignIn = (c: RouteClass) => (c.surface === "api" ? deny(c, 401, "sign_in_required", "sign-in required") : redirect(c, home, "sign-in required"));

  switch (cls.kind) {
    case "technical":
    case "asset":
      return allow(cls, "needed by every mode");
    case "seo_file":
      if (mode !== "private") return allow(cls, "public search-engine file");
      break; // private mode: not public, so the normal admin / tester gate below decides
    case "marketing":
      if (mode !== "private") return allow(cls, "approved public page");
      break;
    case "signin":
      return allow(cls, "sign-in step");
    case "signup":
      if (mode === "launch") return allow(cls, "sign-up open at launch");
      return cls.surface === "api" ? deny(cls, 403, "signups_closed", "registration is closed") : redirect(cls, home, "registration is closed");
    case "spectator":
      if (config.spectatorPublic ?? true) return allow(cls, "public spectator access (independent of mode)");
      break; // switched off: the normal admin / tester gate below decides
    case "waitlist":
      return config.waitlistOpen === true && mode !== "private" ? allow(cls, "waitlist open") : deny(cls, 503, "waitlist_closed", "waitlist is closed");
    case "cron":
      return allow(cls, "the route requires the cron secret");
    case "account_rights":
      return who.signedIn ? allow(cls, "any signed-in account keeps this right") : needSignIn(cls);
    case "admin":
      if (!who.signedIn) return needSignIn(cls);
      return who.admin ? allow(cls, "administrator") : cls.surface === "api" ? deny(cls, 403, "admin_only", "administrators only") : redirect(cls, home, "administrators only");
    case "protected":
    default:
      break;
  }

  // Protected: needs a person who is allowed in.
  if (!who.signedIn) return mode === "launch" ? (cls.surface === "api" ? deny(cls, 401, "sign_in_required", "sign-in required") : redirect(cls, "/login", "sign-in required")) : needSignIn(cls);
  if (mode === "launch") return allow(cls, "signed in; the route's own permissions apply");
  if (who.admin) return allow(cls, "administrator");
  if (who.tester === "active") return allow(cls, "active tester");
  if (who.tester === "unknown") return deny(cls, 503, "access_check_unavailable", "could not check tester status; failing closed");
  return cls.surface === "api" ? deny(cls, 403, "not_a_tester", "signed in but not an approved tester") : redirect(cls, home, "signed in but not an approved tester");
}
