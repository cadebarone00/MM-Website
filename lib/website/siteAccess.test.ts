import { test } from "node:test";
import assert from "node:assert/strict";
import { accessConfig, engineSetting, evaluateSiteAccess, isAppApiRequest, loggablePath, refusalMessage, type SiteAccessDeps } from "./siteAccess";

const OWNER = "owner-id", CAM = "cam-id", TESTFLIGHT_TESTER = "tester-id", NOBODY_NEW = "someone-registered-directly";
const ADMINS = new Set([OWNER, CAM]);

/** A fake world: cookie holder, bearer tokens, admin list. Counts every lookup so the quick paths can be proven. */
function world(opts: { cookie?: string | null; tokens?: Record<string, string>; throwOn?: "cookie" | "admin" } = {}) {
  const calls = { cookie: 0, bearer: 0, admin: 0 };
  const deps: SiteAccessDeps = {
    async cookieUserId() { calls.cookie++; if (opts.throwOn === "cookie") throw new Error("down"); return opts.cookie ?? null; },
    async bearerUserId(token) { calls.bearer++; return opts.tokens?.[token] ?? null; },
    async isAdmin(id) { calls.admin++; if (opts.throwOn === "admin") throw new Error("down"); return ADMINS.has(id); },
  };
  return { deps, calls };
}
const config = accessConfig({}); // production default: prelaunch, spectators closed, waitlist open (owner 2026-12-16)
const ask = (w: ReturnType<typeof world>, path: string, method = "GET", authorization: string | null = null) =>
  evaluateSiteAccess({ path, method, authorization }, w.deps, config);

test("the switch defaults to the old gate except in production, where it is on", () => {
  assert.equal(engineSetting({}), "off");
  assert.equal(engineSetting({ SITE_ACCESS_ENGINE: "" }), "off");
  assert.equal(engineSetting({ SITE_ACCESS_ENGINE: "yes" }), "off");
  assert.equal(engineSetting({ VERCEL_ENV: "production" }), "on");
  assert.equal(engineSetting({ SITE_ACCESS_ENGINE: "off", VERCEL_ENV: "production" }), "off");
  assert.equal(engineSetting({ SITE_ACCESS_ENGINE: "shadow" }), "shadow");
  assert.equal(engineSetting({ SITE_ACCESS_ENGINE: " ON " }), "on");
});

test("the config: unset mode = prelaunch, a typo = private, spectators closed, waitlist open", () => {
  assert.equal(accessConfig({}).mode.mode, "prelaunch");
  assert.equal(accessConfig({ SITE_MODE: "pre-launch" }).mode.mode, "private");
  assert.equal(accessConfig({ SITE_MODE: "launch" }).mode.mode, "prelaunch");
  assert.equal(accessConfig({}).spectatorPublic, false);
  assert.equal(accessConfig({ SPECTATORS_PUBLIC: "on" }).spectatorPublic, true);
  assert.equal(accessConfig({}).waitlistOpen, true);
  assert.equal(accessConfig({ WAITLIST_OPEN: "off" }).waitlistOpen, false);
});

test("a stranger sees the home page and the guide and nothing else, with no lookups at all for public pages and files", async () => {
  const w = world();
  for (const p of ["/", "/balata-press", "/about", "/marketing/course-hero.jpg", "/robots.txt", "/login"]) {
    const r = await ask(w, p);
    assert.equal(r.decision.action, "allow", p);
  }
  assert.deepEqual(w.calls, { cookie: 0, bearer: 0, admin: 0 });
  for (const p of ["/website", "/website/features", "/dashboard", "/admin", "/golf-trips", "/profile", "/dev", "/contact", "/watch/WC4ZGX"]) {
    const r = await ask(w, p);
    assert.equal(r.decision.action, "redirect", p);
    assert.equal((r.decision as { to: string }).to, "/", p);
  }
});

test("a stranger's private API call is a JSON 401, never a page", async () => {
  const r = await ask(world(), "/api/app/play");
  assert.deepEqual([r.decision.action, (r.decision as { status: number }).status, (r.decision as { code: string }).code], ["deny", 401, "sign_in_required"]);
  assert.equal(refusalMessage("sign_in_required"), "Sign in to continue.");
});

test("you and Cam (admins) get in on the website with the normal sign-in cookie", async () => {
  for (const id of [OWNER, CAM]) {
    const w = world({ cookie: id });
    for (const p of ["/admin", "/admin/launch-interest", "/dashboard", "/website", "/golf-trips", "/profile", "/dev"]) assert.equal((await ask(w, p)).decision.action, "allow", `${id} ${p}`);
    assert.equal((await ask(w, "/api/admin/feed", "POST")).decision.action, "allow");
    assert.equal((await ask(w, "/api/account/search")).decision.action, "allow");
  }
});

test("you and Cam get in through the phone app's Bearer token too", async () => {
  const w = world({ tokens: { "owner-token": OWNER }, cookie: null });
  const r = await ask(w, "/api/app/play", "GET", "Bearer owner-token");
  assert.equal(r.decision.action, "allow");
  assert.equal(w.calls.cookie, 0, "a token answers for itself; the cookie is not used");
});

test("the gate is website-only: every phone app API call with a token passes (the route checks the token itself)", async () => {
  const w = world({ tokens: { "tester-token": TESTFLIGHT_TESTER } });
  for (const p of ["/api/golf-trips", "/api/app/profile", "/api/golf-trips/abc/scoring"]) {
    assert.equal((await ask(w, p, "GET", "Bearer tester-token")).decision.action, "allow", p);
  }
  // A dead token passes the gate too; the API route answers 401 so the app shows sign-in.
  assert.equal((await ask(w, "/api/app/play", "GET", "Bearer expired")).decision.action, "allow");
  assert.deepEqual(w.calls, { cookie: 0, bearer: 0, admin: 0 });
});

test("a token never opens website pages, and an API call with no token is still gated", async () => {
  const w = world({ tokens: { "tester-token": TESTFLIGHT_TESTER } });
  assert.equal((await ask(w, "/golf-trips", "GET", "Bearer tester-token")).decision.action, "redirect");
  assert.notEqual((await ask(w, "/api/golf-trips")).decision.action, "allow");
  assert.equal(isAppApiRequest({ path: "/api/golf-trips", authorization: "Bearer " }), false);
  assert.equal(isAppApiRequest({ path: "/dashboard", authorization: "Bearer abc" }), false);
});

test("app testers are NOT let in for now: a signed-in non-admin is refused (403 for the API, home page for pages)", async () => {
  const w = world({ cookie: TESTFLIGHT_TESTER });
  const api = await ask(w, "/api/app/play");
  assert.deepEqual([api.decision.action, (api.decision as { status: number }).status, (api.decision as { code: string }).code], ["deny", 403, "not_a_tester"]);
  const page = await ask(w, "/golf-trips");
  assert.deepEqual([page.decision.action, (page.decision as { to: string }).to], ["redirect", "/"]);
  assert.equal((await ask(w, "/admin")).decision.action, "redirect");
});

test("someone who registered straight through Supabase gets nothing", async () => {
  const w = world({ cookie: NOBODY_NEW });
  for (const p of ["/api/account/search", "/api/golf-trips/abc/scoring", "/api/app/profile", "/dashboard", "/golf-trips"]) {
    assert.equal((await ask(w, p)).decision.action === "allow", false, p);
  }
});

test("everyone keeps the right to delete their account and sign out", async () => {
  const w = world({ cookie: NOBODY_NEW });
  for (const p of ["/api/account/delete", "/api/account/privacy", "/api/auth/signout"]) assert.equal((await ask(w, p, "POST")).decision.action, "allow", p);
});

test("registration is closed for everyone, admins included; the waitlist is open to everyone; no lookups either way", async () => {
  const w = world({ cookie: OWNER });
  assert.equal((await ask(w, "/api/auth/signup", "POST")).decision.action, "deny");
  assert.equal((await ask(w, "/api/launch-interest", "POST")).decision.action, "allow");
  assert.equal((await ask(world(), "/api/launch-interest", "POST")).decision.action, "allow");
  assert.equal((await evaluateSiteAccess({ path: "/api/launch-interest", method: "POST", authorization: null }, w.deps, accessConfig({ WAITLIST_OPEN: "off" }))).decision.action, "deny");
  assert.equal((await ask(w, "/signup")).decision.action, "redirect");
  assert.deepEqual(w.calls, { cookie: 0, bearer: 0, admin: 0 });
});

test("if the visitor can't be looked up, access fails closed (503), including for an admin's cookie", async () => {
  for (const throwOn of ["cookie", "admin"] as const) {
    const r = await ask(world({ cookie: OWNER, throwOn }), "/admin");
    assert.deepEqual([r.decision.action, (r.decision as { status: number }).status, (r.decision as { code: string }).code], ["deny", 503, "access_check_unavailable"], throwOn);
  }
});

test("the old marketing site, the games library, features and open-app pages are all behind the wall", async () => {
  for (const p of ["/website", "/website/features", "/website/games", "/website/games/best-ball", "/website/help", "/website/open"]) {
    assert.equal((await ask(world(), p)).decision.action, "redirect", p);
    assert.equal((await ask(world({ cookie: CAM }), p)).decision.action, "allow", p);
  }
  for (const p of ["/contact", "/privacy"]) assert.equal((await ask(world(), p)).decision.action, "redirect", p);
});

test("adding a file extension to a private page does not open it (the matcher gap is closed by routing every path through the engine)", async () => {
  for (const p of ["/golf-trips/invite/abc.png", "/dashboard/trips/x.json", "/profile/someone.svg", "/admin.png"]) {
    assert.notEqual((await ask(world(), p)).decision.action, "allow", p);
  }
});

test("spectator pages and data are behind the sign-in wall", async () => {
  const w = world();
  for (const p of ["/balata-live/WC4ZGX", "/balata-live/WC4ZGX/tv", "/tap-in/WC4ZGX", "/watch/WC4ZGX", "/api/watch/WC4ZGX"]) assert.notEqual((await ask(w, p)).decision.action, "allow", p);
  for (const p of ["/balata-live", "/api/live", "/api/app/live", "/api/watch/WC4ZGX/extra", "/balata-live/WC4ZGX/admin"]) assert.notEqual((await ask(w, p)).decision.action, "allow", p);
  assert.notEqual((await ask(w, "/api/watch/WC4ZGX", "POST")).decision.action, "allow");
});

test("logs never carry a code, token or id", () => {
  assert.equal(loggablePath("/balata-live/WC4ZGX/tv?x=1"), "/balata-live");
  assert.equal(loggablePath("/api/golf-trips/00000000-0000-0000-0000-000000000000/scoring"), "/api/golf-trips");
  assert.equal(loggablePath("/golf-trips/invite/secret-token"), "/golf-trips");
  assert.equal(loggablePath("/api/watch/WC4ZGX"), "/api/watch");
});
