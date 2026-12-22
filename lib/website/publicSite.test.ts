import { test } from "node:test";
import assert from "node:assert/strict";
import { isPublicSitePath, normalizeLaunchEmail, publicSiteLockEnabled } from "./publicSite";

test("only approved marketing pages, sign-in pages and required files are public", () => {
  for (const path of ["/", "/balata-press", "/about", "/privacy", "/terms", "/guidelines", "/robots.txt", "/sitemap.xml", "/login", "/login/email", "/auth/callback", "/forgot-password",
    "/reset-password", "/start/log-in", "/start/forgot", "/start/reset-code", "/start/reset-password", "/.well-known/apple-app-site-association", "/manifest.webmanifest", "/fonts/a.woff2"]) {
    assert.equal(isPublicSitePath(path), true, path);
  }
});

test("everything else is blocked, including look-alike prefixes", () => {
  for (const path of ["/dev", "/dev/people/cam", "/dashboard", "/admin", "/play/x/2026", "/fantasy", "/pickems", "/websites", "/loginx", "/start/sign-up", "/start/log-in/extra", "/t/cup/2026", "/balata-live", "/about/x", "/aboutx", "/contact", "/privacy/x", "/terms/x", "/guidelinesx", "/robots.txt/x"]) {
    assert.equal(isPublicSitePath(path), false, path);
  }
});

test("lock is on only in production unless the flag says otherwise", () => {
  assert.equal(publicSiteLockEnabled({}), false);
  assert.equal(publicSiteLockEnabled({ VERCEL_ENV: "preview" }), false);
  assert.equal(publicSiteLockEnabled({ VERCEL_ENV: "production" }), true);
  assert.equal(publicSiteLockEnabled({ VERCEL_ENV: "production", PUBLIC_SITE_LOCK: "off" }), false);
  assert.equal(publicSiteLockEnabled({ PUBLIC_SITE_LOCK: " ON " }), true);
});

test("email box accepts real emails only", () => {
  assert.equal(normalizeLaunchEmail("  Cade@Example.COM "), "cade@example.com");
  for (const bad of ["", "nope", "a@b", "a b@c.com", "x@y.c", 42, null, `${"a".repeat(320)}@x.com`]) {
    assert.equal(normalizeLaunchEmail(bad), null, String(bad));
  }
});

test("the waitlist is open unless WAITLIST_OPEN is off (owner 2026-12-16)", async () => {
  const { waitlistOpen } = await import("./publicSite");
  assert.equal(waitlistOpen({}), true);
  for (const v of ["", "on", "true", " ON "]) assert.equal(waitlistOpen({ WAITLIST_OPEN: v }), true, v);
  assert.equal(waitlistOpen({ WAITLIST_OPEN: "off" }), false);
  assert.equal(waitlistOpen({ WAITLIST_OPEN: " OFF " }), false);
});

test("spectator pages open only with SPECTATORS_PUBLIC=on (Maroon Masters, owner 2026-12-21)", () => {
  const on = { SPECTATORS_PUBLIC: "on" };
  for (const path of ["/balata-live/W8K2QA", "/balata-live/w8k2qa/tv", "/tap-in/W8K2QA", "/watch/W8K2QA"]) {
    assert.equal(isPublicSitePath(path, on), true, path);
    assert.equal(isPublicSitePath(path, {}), false, path);
  }
  for (const path of ["/balata-live", "/balata-live/W8K2QA/admin", "/watch/../admin", "/balata-live/X8K2QA"]) assert.equal(isPublicSitePath(path, on), false, path);
});
