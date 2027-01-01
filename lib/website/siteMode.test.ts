import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  ASSET_FOLDERS, LAUNCH_ACTIVATION_ENABLED, STRANGER, classifyRoute, decideAccess, homeFor, normalizeRequestPath, resolveSiteMode,
  type AccessConfig, type Decision, type SiteMode, type Visitor,
} from "./siteMode";

const nobody: Visitor = STRANGER;
const stranger = nobody;
const nonTester: Visitor = { signedIn: true, admin: false, tester: "none" };
const tester: Visitor = { signedIn: true, admin: false, tester: "active" };
const unknownTester: Visitor = { signedIn: true, admin: false, tester: "unknown" };
const admin: Visitor = { signedIn: true, admin: true, tester: "none" };

const run = (mode: AccessConfig["mode"], who: Visitor, p: string, method = "GET", extra: Partial<AccessConfig> = {}): Decision =>
  decideAccess({ path: p, method }, who, { mode, ...extra });
const allowed = (d: Decision) => d.action === "allow";

// ------------------------------------------------------------------------------------------------ mode setting
test("launch can never be switched on while activation is off", () => {
  assert.equal(LAUNCH_ACTIVATION_ENABLED, false);
});

test("an unset mode uses the default; the default is Pre-Launch", () => {
  for (const raw of [undefined, null, "", "   "]) {
    assert.deepEqual(resolveSiteMode(raw), { mode: "prelaunch", status: "unset_default", requested: null });
  }
  assert.equal(resolveSiteMode(undefined, { defaultMode: "private" }).mode, "private");
});

test("the three modes are read case- and space-insensitively", () => {
  assert.equal(resolveSiteMode("private").mode, "private");
  assert.equal(resolveSiteMode(" Pre" + "launch ").mode, "prelaunch");
  assert.equal(resolveSiteMode("PRIVATE").status, "ok");
});

test("an unknown or malformed mode fails to the strictest mode, private", () => {
  for (const raw of ["pre-launch", "pre launch", "public", "open", "off", "0", "true", "prelaunch;launch", 7, true, {}, [], Symbol("x")]) {
    const r = resolveSiteMode(raw as unknown);
    assert.equal(r.mode, "private", String(typeof raw === "symbol" ? "symbol" : JSON.stringify(raw)));
    assert.equal(r.status, "invalid_failsafe");
  }
});

test("launch is treated as Pre-Launch unless activation is enabled", () => {
  assert.deepEqual(resolveSiteMode("launch"), { mode: "prelaunch", status: "launch_not_enabled", requested: "launch" });
  assert.equal(resolveSiteMode("launch", { launchEnabled: true }).mode, "launch");
});

test("an invalid setting makes decideAccess strict, and a hand-built launch value is still held back", () => {
  assert.equal(run("typo", stranger, "/").action, "redirect"); // private: no public front page
  assert.equal((run("typo", stranger, "/") as { to: string }).to, "/login");
  assert.equal(allowed(run({ mode: "launch", status: "ok", requested: "launch" }, stranger, "/signup")), false);
  assert.equal(allowed(run({ mode: "bogus" as unknown as SiteMode, status: "ok", requested: null }, stranger, "/")), false);
});

// ------------------------------------------------------------------------------------------------ path safety
test("paths are cleaned the same way every time, and unsafe spellings are refused", () => {
  assert.deepEqual(normalizeRequestPath("/balata-press?utm_source=x#top"), { ok: true, path: "/balata-press" });
  assert.deepEqual(normalizeRequestPath("/about/"), { ok: true, path: "/about" });
  assert.deepEqual(normalizeRequestPath("/"), { ok: true, path: "/" });
  assert.deepEqual(normalizeRequestPath("/website/games/best%2Dball"), { ok: true, path: "/website/games/best-ball" });
  for (const bad of ["", "balata-press", "//evil.test/x", "/a//b", "/a/../b", "/a/./b", "/%2e%2e/admin", "/a%2fb", "/a%5Cb", "/a\\b", "/a%00b", "/a\u0000b", "/%E0%A4%A", "/" + "a".repeat(2100)]) {
    assert.equal(normalizeRequestPath(bad).ok, false, JSON.stringify(bad).slice(0, 40));
  }
});

test("a refused spelling is never allowed, for anyone", () => {
  for (const who of [stranger, tester, admin]) {
    for (const bad of ["/marketing/../players/cade.png", "//balata-press", "/balata-press%2f..%2fadmin", "/%2e%2e/admin"]) {
      const d = run("prelaunch", who, bad);
      assert.equal(d.action, "deny", bad);
      assert.equal((d as { status: number }).status, 400);
    }
  }
});

// ------------------------------------------------------------------------------------------------ classification
test("classification names only exact, approved routes", () => {
  const k = (p: string, m = "GET") => classifyRoute(p, m).kind;
  // Public editorial pages are exact paths; /about and /privacy render approved frameworks/content only when provided.
  for (const p of ["/", "/balata-press", "/about", "/privacy", "/terms", "/guidelines"]) assert.equal(k(p), "marketing", p);
  for (const p of ["/contact", "/privacy/x", "/terms/x", "/guidelines/x", "/termsx", "/Privacy"]) assert.equal(k(p), "protected", p);
  // everything else is behind the wall, including the old marketing site, the games library and every look-alike
  for (const p of [
    "/website", "/website/features", "/website/games", "/website/games/best-ball", "/website/help", "/website/open", "/website/tutorials", "/websitex",
    "/Balata-Press", "/balata-press/extra", "/balata-press.json", "/about-us", "/privacy/draft", "/contactus", "/home", "/index", "/index.html",
  ]) assert.equal(k(p), "protected", p);
  assert.equal(k("/balata-press", "POST"), "protected");
});

test("a file extension never makes a page public", () => {
  for (const p of [
    "/golf-trips/invite/abc.png", "/golf-trips/join/ABC123.json", "/dashboard/trips/00000000-0000-0000-0000-000000000000.txt",
    "/profile/someone.svg", "/f/token.webp", "/tournaments/invite/x.jpg", "/portal/admin/scorecards/a/b.mp4", "/admin.png", "/api/account/search.json",
  ]) {
    assert.ok(["protected", "admin"].includes(classifyRoute(p, "GET").kind), p);
    for (const mode of ["private", "prelaunch"] as const) {
      assert.equal(allowed(run(mode, stranger, p)), false, `${mode} ${p}`);
      assert.equal(allowed(run(mode, nonTester, p)), false, `${mode} nonTester ${p}`);
    }
  }
});

test("public files are named folders with approved extensions only", () => {
  for (const p of ["/marketing/hero.webp", "/brand/balata-ivory.png", "/fonts/spectral/Spectral_Regular.ttf", "/og-balata.png", "/icons/icon-192.png", "/email/logo.png", "/course-3d/viewer.html", "/course-3d/pete-dye/18.json"]) {
    assert.equal(classifyRoute(p, "GET").kind, "asset", p);
    assert.ok(ASSET_FOLDERS.some((f) => p.startsWith(f.prefix)) || p === "/og-balata.png", `${p} is on the approved list, not the temporary one`);
  }
  for (const p of [
    "/icons/maroon-m.prompt.txt", "/fonts/barlow/OFL.txt", "/fonts/barlow/provenance.json", "/email/button.html", "/marketing/x.html", "/marketing/", "/marketing",
    "/templates/past-trip-team.xlsx", "/templates/course-library.csv", "/players/a.html", "/players/a.xlsx", "/schedule/a.json", "/videos/a.exe",
    "/portal/a.webp", "/vendor/a.mjs", "/trip-push-sw.js", "/file.svg", "/next.svg", "/marketing/a.png.exe", "/marketingx/a.png",
  ]) {
    assert.equal(classifyRoute(p, "GET").kind, "protected", p);
  }
  for (const p of ["/players/cade-barone.png", "/teams/team.jpg", "/champions/a.jpg", "/schedule/a.webp", "/videos/a.mp4", "/loading/a.png", "/broadcast/a.png", "/sponsors/a.png", "/images/hero.jpg"]) {
    assert.equal(classifyRoute(p, "GET").kind, "protected", p);
  }
  assert.equal(classifyRoute("/marketing/hero.webp", "POST").kind, "protected");
  assert.ok(ASSET_FOLDERS.every((f) => f.prefix.startsWith("/") && f.prefix.endsWith("/") && f.extensions.length > 0 && f.why.length > 8));
});

// ------------------------------------------------------------------------------------------------ the modes
test("PRIVATE: only sign-in plumbing is open; testers and admins get in; strangers go to sign-in", () => {
  for (const p of ["/website/games", "/robots.txt", "/sitemap.xml"]) {
    const d = run("private", stranger, p);
    assert.equal(d.action, "redirect", p);
    assert.equal((d as { to: string }).to, "/login");
  }
  for (const p of ["/login", "/forgot-password", "/auth/callback", "/_next/static/chunks/a.js", "/marketing/hero.webp", "/.well-known/apple-app-site-association", "/api/app/version"]) {
    assert.equal(allowed(run("private", stranger, p)), true, p);
  }
  assert.equal(allowed(run("private", tester, "/golf-trips")), true);
  assert.equal(allowed(run("private", admin, "/admin")), true);
  assert.equal(run("private", nonTester, "/golf-trips").action, "redirect");
});

test("PRE-LAUNCH: the approved marketing pages are public and nothing else is", () => {
  for (const p of ["/", "/balata-press", "/robots.txt", "/sitemap.xml", "/marketing/course-hero.jpg", "/brand/balata.png", "/og-balata.png"]) {
    assert.equal(allowed(run("prelaunch", stranger, p)), true, p);
  }
  for (const p of ["/website", "/website/games", "/website/games/best-ball", "/website/help", "/website/open"]) {
    assert.equal(allowed(run("prelaunch", stranger, p)), false, p);
    assert.equal(allowed(run("prelaunch", admin, p)), true, `an admin still opens ${p}`);
  }
  for (const p of ["/website/features", "/dashboard", "/golf-trips", "/profile", "/play/x/2026", "/admin", "/dev", "/api/account/search", "/api/golf-trips/abc/scoring", "/t/maroon/2027", "/balata-live", "/schedule"]) {
    assert.equal(allowed(run("prelaunch", stranger, p)), false, p);
  }
});

test("a pre-launch stranger is sent to the front page for pages and gets JSON 401 for the API, never HTML", () => {
  const page = run("prelaunch", stranger, "/golf-trips");
  assert.deepEqual([page.action, (page as { to: string }).to], ["redirect", "/"]);
  for (const p of ["/api/golf-trips/abc/scoring", "/api/app/play", "/api/account/search", "/api/live", "/api/players/names", "/api/season-catalog", "/api/wagers/team-winner", "/api/broadcast"]) {
    const d = run("prelaunch", stranger, p);
    assert.equal(d.action, "deny", p);
    assert.equal((d as { status: number }).status, 401);
    assert.equal((d as { code: string }).code, "sign_in_required");
  }
});

test("a valid login alone is not enough in Pre-Launch", () => {
  const page = run("prelaunch", nonTester, "/golf-trips");
  assert.deepEqual([page.action, (page as { to: string }).to], ["redirect", "/"]);
  const api = run("prelaunch", nonTester, "/api/app/play");
  assert.deepEqual([api.action, (api as { status: number }).status, (api as { code: string }).code], ["deny", 403, "not_a_tester"]);
  assert.equal(allowed(run("prelaunch", tester, "/golf-trips")), true);
  assert.equal(allowed(run("prelaunch", tester, "/api/app/play", "POST")), true);
});

test("a suspended or removed tester counts as a non-tester (the caller reports them as 'none')", () => {
  const removed: Visitor = { signedIn: true, admin: false, tester: "none" };
  assert.equal(run("prelaunch", removed, "/api/app/play").action, "deny");
  assert.equal((run("prelaunch", removed, "/api/app/play") as { status: number }).status, 403);
});

test("if the tester lookup fails, access fails closed (503) for non-admins", () => {
  for (const mode of ["private", "prelaunch"] as const) {
    const api = run(mode, unknownTester, "/api/app/play");
    assert.deepEqual([api.action, (api as { status: number }).status, (api as { code: string }).code], ["deny", 503, "access_check_unavailable"]);
    assert.equal(run(mode, unknownTester, "/golf-trips").action, "deny");
  }
  assert.equal(allowed(run("prelaunch", { signedIn: true, admin: true, tester: "unknown" }, "/golf-trips")), true);
});

test("a tester is not an administrator, and admin areas stay admin-only", () => {
  for (const p of ["/admin", "/admin/launch-interest", "/dev", "/dev/people/cam", "/portal/admin/scorecards/a/b", "/api/admin/feed", "/api/portal/admin/roster", "/api/dev/past-trip-import"]) {
    const d = run("prelaunch", tester, p);
    assert.equal(allowed(d), false, p);
    assert.equal(allowed(run("prelaunch", admin, p)), true, p);
    assert.equal(run("prelaunch", stranger, p).action === "allow", false, p);
  }
  assert.equal((run("prelaunch", tester, "/api/admin/feed") as { code: string }).code, "admin_only");
});

test("sign-up is closed in every mode that can run today; testers still sign in", () => {
  for (const mode of ["private", "prelaunch"] as const) {
    for (const p of ["/signup", "/new-user", "/start", "/start/email"]) {
      assert.equal(run(mode, stranger, p).action, "redirect", `${mode} ${p}`);
      assert.equal(run(mode, admin, p).action, "redirect", `${mode} admin ${p}`);
    }
    for (const p of ["/api/auth/signup", "/api/auth/age-check"]) {
      const d = run(mode, stranger, p, "POST");
      assert.deepEqual([d.action, (d as { status: number }).status, (d as { code: string }).code], ["deny", 403, "signups_closed"], `${mode} ${p}`);
      assert.equal(run(mode, admin, p, "POST").action, "deny");
    }
    for (const p of ["/api/auth/login", "/api/auth/forgot-password", "/api/auth/verify-code", "/api/auth/resend-verification", "/api/auth/oauth", "/api/auth/password-session"]) {
      assert.equal(allowed(run(mode, stranger, p, "POST")), true, `${mode} ${p}`);
    }
    for (const p of ["/start/log-in", "/start/forgot", "/start/reset-code", "/start/reset-password"]) assert.equal(allowed(run(mode, stranger, p)), true, p);
  }
});

test("deleting an account, privacy requests and sign-out never depend on tester status", () => {
  for (const p of ["/api/account/delete", "/api/account/privacy", "/api/account/sessions", "/api/account/me", "/api/auth/signout"]) {
    assert.equal(allowed(run("prelaunch", nonTester, p, "POST")), true, p);
    assert.equal(allowed(run("private", nonTester, p, "POST")), true, p);
    assert.equal(run("prelaunch", stranger, p, "POST").action, "deny", p);
  }
  assert.equal(allowed(run("prelaunch", nonTester, "/settings/delete-account")), true);
  // ...but the rest of /api/account is for testers
  assert.equal(run("prelaunch", nonTester, "/api/account/search").action, "deny");
  assert.equal(run("prelaunch", nonTester, "/api/account/finish", "POST").action, "deny");
});

test("scheduled jobs are reachable (their own secret check applies); app version check is public in every mode", () => {
  for (const mode of ["private", "prelaunch"] as const) {
    assert.equal(allowed(run(mode, stranger, "/api/internal/account-deletions")), true);
    assert.equal(allowed(run(mode, stranger, "/api/internal/csuite/writeup", "POST")), true); // Claude's morning write-up (route checks CSUITE_WRITER_TOKEN)
    assert.equal(allowed(run(mode, stranger, "/api/internal/account-deletions", "POST")), false); // other internal jobs stay GET-only
    assert.equal(allowed(run(mode, stranger, "/api/app/version")), true);
  }
});

test("CORS preflight to the API is answered without a login in any mode", () => {
  for (const mode of ["private", "prelaunch"] as const) assert.equal(allowed(run(mode, stranger, "/api/app/play", "OPTIONS")), true);
  assert.equal(allowed(run("prelaunch", stranger, "/golf-trips", "OPTIONS")), false);
});

// ------------------------------------------------------------------------------------------------ Balata Live (E1)
test("spectator routes require sign-in unless a release explicitly enables them", () => {
  for (const mode of ["private", "prelaunch"] as const) {
    for (const p of ["/balata-live/WC4ZGX", "/balata-live/wc4zgx", "/balata-live/WC4-ZGX", "/balata-live/WC4ZGX/tv", "/tap-in/WC4ZGX", "/tap-in/WC4ZGX/tv", "/watch/WC4ZGX", "/api/watch/WC4ZGX"]) {
      assert.equal(allowed(run(mode, stranger, p)), false, `${mode} ${p}`);
      assert.equal(classifyRoute(p, "GET").kind, "spectator", p);
    }
  }
});

test("spectators cannot reach the directory, other pages, writes, or admin/score entry", () => {
  for (const p of [
    "/balata-live", "/api/live", "/api/live/standings", "/api/app/live", "/api/app/live-events/trip/00000000-0000-0000-0000-000000000000", "/api/tap-in/display",
    "/balata-live/WC4ZGX/admin", "/balata-live/WC4ZGX/score", "/balata-live/WC4ZGX/x/tv", "/balata-live/ABCDEF", "/balata-live/W", "/balata-live/WC4ZGX.png", "/balata-live/WC4ZGX/tv.json",
    "/t/maroon/2027", "/broadcast", "/api/watch", "/api/watch/WC4ZGX/extra", "/api/watch/WC4ZGX/photo", "/api/watch/WC4ZGX/photo/me.jpg", "/api/watch/WC4ZGX/photo/1766900000000.svg", "/api/watch/x", "/api/golf-trips/00000000-0000-0000-0000-000000000000/scoring",
  ]) {
    assert.equal(allowed(run("prelaunch", stranger, p)), false, p);
  }
  assert.equal(classifyRoute("/api/watch/WC4ZGX/photo/1766900000000.jpg", "GET").kind, "spectator");
  for (const part of ["shots", "round-shots", "hole-shots", "course"]) {
    assert.equal(classifyRoute(`/api/watch/WC4ZGX/${part}`, "GET").kind, "spectator", part);
    assert.equal(classifyRoute(`/api/watch/WC4ZGX/${part}`, "POST").kind, "protected", `${part} is read only`);
  }
  for (const p of ["/api/watch/WC4ZGX", "/balata-live/WC4ZGX", "/watch/WC4ZGX"]) {
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) assert.equal(allowed(run("prelaunch", stranger, p, method)), false, `${method} ${p}`);
  }
});

test("spectator access is its own switch, independent of the mode", () => {
  assert.equal(allowed(run("prelaunch", stranger, "/watch/WC4ZGX", "GET", { spectatorPublic: false })), false);
  assert.equal(allowed(run("private", stranger, "/watch/WC4ZGX", "GET", { spectatorPublic: true })), true);
  assert.equal(allowed(run("prelaunch", tester, "/watch/WC4ZGX", "GET", { spectatorPublic: false })), true, "testers still pass the normal gate");
  assert.equal(allowed(run("prelaunch", nonTester, "/watch/WC4ZGX", "GET", { spectatorPublic: false })), false);
  // private mode: a signed-in tester or admin can open the front page without being bounced to sign-in
  assert.equal(allowed(run("private", tester, "/")), true);
  assert.equal(allowed(run("private", admin, "/balata-press")), true);
  assert.equal(allowed(run("private", nonTester, "/")), false);
});

// ------------------------------------------------------------------------------------------------ waitlist (E3)
test("the waitlist endpoint is closed by default, in every mode, for everyone", () => {
  for (const who of [stranger, tester, admin]) {
    const d = run("prelaunch", who, "/api/launch-interest", "POST");
    assert.deepEqual([d.action, (d as { status: number }).status, (d as { code: string }).code], ["deny", 503, "waitlist_closed"]);
  }
  assert.equal(allowed(run("prelaunch", stranger, "/api/launch-interest", "POST", { waitlistOpen: true })), true);
  assert.equal(allowed(run("private", stranger, "/api/launch-interest", "POST", { waitlistOpen: true })), false, "never public in private mode");
  assert.equal(run("prelaunch", stranger, "/api/launch-interest", "GET", { waitlistOpen: true }).action, "deny");
});

// ------------------------------------------------------------------------------------------------ launch (inactive)
test("'launch' set by mistake behaves exactly like Pre-Launch", () => {
  for (const who of [stranger, nonTester, tester, admin]) {
    for (const p of ["/", "/signup", "/golf-trips", "/api/app/play", "/api/auth/signup", "/website/features"]) {
      assert.deepEqual(run("launch", who, p, p.startsWith("/api") ? "POST" : "GET"), run("prelaunch", who, p, p.startsWith("/api") ? "POST" : "GET"), p);
    }
  }
});

test("the inactive launch rules (tested with the test-only override): strangers still need to sign in, signed-in people defer to each route", () => {
  const L = { launchEnabled: true };
  assert.equal(allowed(run("launch", stranger, "/signup", "GET", L)), true);
  assert.equal(allowed(run("launch", stranger, "/api/auth/signup", "POST", L)), true);
  assert.equal(allowed(run("launch", stranger, "/balata-press", "GET", L)), true);
  const page = run("launch", stranger, "/golf-trips", "GET", L);
  assert.deepEqual([page.action, (page as { to: string }).to], ["redirect", "/login"]);
  assert.equal((run("launch", stranger, "/api/app/play", "GET", L) as { status: number }).status, 401);
  assert.equal(allowed(run("launch", nonTester, "/golf-trips", "GET", L)), true);
  assert.equal(run("launch", nonTester, "/admin", "GET", L).action, "redirect", "admin areas stay admin-only at launch");
  assert.equal(homeFor("launch"), "/");
});

// ------------------------------------------------------------------------------------------------ the real route tree
const ROOT = path.resolve(__dirname, "../..");
function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out); else out.push(full);
  }
  return out;
}
function discoverRoutes(): string[] {
  const appDir = path.join(ROOT, "app");
  const urls = new Set<string>();
  for (const file of walk(appDir)) {
    const rel = path.relative(appDir, file).split(path.sep).join("/");
    if (!/(^|\/)(page\.(tsx|ts)|route\.ts)$/.test(rel) || /page\.app\.tsx$/.test(rel)) continue;
    let url = "/" + rel.replace(/\/?(page\.(tsx|ts)|route\.ts)$/, "");
    url = url.replace(/\/\([^)]+\)/g, "");
    url = url.replace(/\[\.\.\.[^\]]+\]/g, "x").replace(/\[([^\]]+)\]/g, (_m, name: string) => (name === "code" ? "WC4ZGX" : "x"));
    urls.add(url === "" ? "/" : url);
  }
  for (const generated of ["/robots.txt", "/sitemap.xml", "/manifest.webmanifest"]) urls.add(generated);
  return [...urls].sort();
}
const ROUTES = discoverRoutes();

/** What a stranger may do in Pre-Launch today (waitlist closed, spectators on): the WHOLE list. Every other route in app/ is refused. */
const EXPECTED_STRANGER_PRELAUNCH: readonly string[] = [
  "GET /",
  
  "GET /.well-known/apple-app-site-association",
  "GET /.well-known/assetlinks.json",
  "GET /api/app/version",
  
  "GET /balata-press",
  "GET /about",
  "GET /privacy",
  "GET /terms",
  "GET /guidelines",
  "GET /email/unsubscribe",
  "POST /api/email/unsubscribe",
  
  "GET /auth/callback",
  "GET /auth/website-complete",
  
  
  "GET /forgot-password",
  "GET /login",
  "GET /login/email",
  "GET /manifest.webmanifest",
  "GET /reset-password",
  "GET /robots.txt",
  "GET /sitemap.xml",
  
  
  
  "POST /api/auth/login",
  "POST /api/auth/forgot-password",
  "POST /api/auth/oauth",
  "POST /api/auth/password-session",
  "POST /api/auth/resend-verification",
  "POST /api/auth/verify-code",
].sort();
// plus the scheduled jobs, which carry their own secret
const CRON = ROUTES.filter((u) => u.startsWith("/api/internal/"));

function strangerAllowed(mode: SiteMode): string[] {
  const out: string[] = [];
  for (const url of ROUTES) for (const method of ["GET", "POST"]) if (allowed(run(mode, stranger, url, method))) out.push(`${method} ${url}`);
  return out.sort();
}

test("the real route tree: a Pre-Launch stranger can open exactly the approved list, nothing else (default deny)", () => {
  assert.ok(ROUTES.length > 300, `found ${ROUTES.length} routes`);
  const got = strangerAllowed("prelaunch");
  const cronAllowed = got.filter((entry) => CRON.some((u) => entry.endsWith(` ${u}`)));
  const rest = got.filter((entry) => !cronAllowed.includes(entry));
  assert.ok(cronAllowed.length > 0, "cron routes are named and carry their own secret");
  assert.deepEqual(rest, [...EXPECTED_STRANGER_PRELAUNCH].sort());
});

test("the real route tree: every discovered route outside the approved list is refused to a stranger and a non-tester", () => {
  const expected = new Set(EXPECTED_STRANGER_PRELAUNCH);
  const cron = new Set(CRON);
  for (const url of ROUTES) {
    for (const method of ["GET", "POST", "PUT", "PATCH", "DELETE"]) {
      const key = `${method} ${url}`;
      if (expected.has(key) || (cron.has(url) && method === "GET") || key === "POST /api/internal/csuite/writeup") continue; // the writer posts with its own token
      const mine = run("prelaunch", stranger, url, method);
      if (url === "/api/auth/signup" || url === "/api/auth/age-check") { assert.equal(mine.action, "deny", key); continue; }
      assert.equal(allowed(mine), false, `stranger ${key}`);
      const api = url.startsWith("/api/");
      if (api && url !== "/api/launch-interest" && !url.startsWith("/api/auth/")) assert.deepEqual([mine.action, (mine as { status: number }).status], ["deny", 401], key);
    }
  }
});

test("the real route tree: signed-in people who are not testers get only their account rights on top", () => {
  const strangerSet = new Set(strangerAllowed("prelaunch"));
  const extra: string[] = [];
  for (const url of ROUTES) for (const method of ["GET", "POST", "DELETE"]) {
    const key = `${method} ${url}`;
    if (!strangerSet.has(key) && allowed(run("prelaunch", nonTester, url, method))) extra.push(key);
  }
  const unique = extra.sort();
  assert.deepEqual(unique.filter((k) => !/^(GET|POST|DELETE) \/(api\/(account\/(delete|privacy|sessions|me)|auth\/signout)|settings\/delete-account)$/.test(k)), []);
  assert.ok(unique.some((k) => k === "POST /api/account/delete"));
});

test("the real route tree: testers reach everything except admin and development areas; admins reach those too", () => {
  for (const url of ROUTES) {
    if (url.startsWith("/api/auth/signup") || url === "/api/auth/age-check" || url.startsWith("/signup") || url.startsWith("/new-user") || url.startsWith("/start") || url === "/api/launch-interest") continue;
    const isAdminArea = /^\/(api\/)?(admin|dev|portal\/admin)(\/|$)/.test(url);
    assert.equal(allowed(run("prelaunch", tester, url, "GET")), !isAdminArea, `tester GET ${url}`);
    assert.equal(allowed(run("prelaunch", admin, url, "GET")), true, `admin GET ${url}`);
  }
});

test("the same route tree in private mode shows no marketing page to a stranger", () => {
  const priv = strangerAllowed("private");
  for (const marketing of ["GET /", "GET /balata-press", "GET /about", "GET /robots.txt", "GET /sitemap.xml"]) assert.ok(!priv.includes(marketing), marketing);
  for (const signin of ["GET /login", "POST /api/auth/login",  "GET /api/app/version"]) assert.ok(priv.includes(signin), signin);
});

test("features stays private (owner E4)", () => {
  for (const mode of ["private", "prelaunch"] as const) assert.equal(allowed(run(mode, stranger, "/website/features")), false);
  assert.equal(allowed(run("prelaunch", tester, "/website/features")), true);
});
