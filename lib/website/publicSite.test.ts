import { test } from "node:test";
import assert from "node:assert/strict";
import { isPublicSitePath, normalizeLaunchEmail, publicSiteLockEnabled } from "./publicSite";

test("front page, marketing tabs, sign-in pages, api and files are public", () => {
  for (const path of ["/", "/website", "/website/help", "/login", "/login/email", "/auth/callback", "/forgot-password",
    "/reset-password", "/start/log-in", "/start/forgot", "/start/reset-code", "/start/reset-password", "/api/launch-interest", "/.well-known/apple-app-site-association", "/manifest.webmanifest", "/fonts/a.woff2"]) {
    assert.equal(isPublicSitePath(path), true, path);
  }
});

test("everything else is blocked, including look-alike prefixes", () => {
  for (const path of ["/dev", "/dev/people/cam", "/dashboard", "/admin", "/play/x/2026", "/fantasy", "/pickems", "/websites", "/loginx", "/start/sign-up", "/start/log-in/extra", "/t/cup/2026", "/balata-live"]) {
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

test("the waitlist is closed unless WAITLIST_OPEN is exactly on", async () => {
  const { waitlistOpen } = await import("./publicSite");
  assert.equal(waitlistOpen({}), false);
  for (const v of ["", "off", "true", "1", "yes", "onn"]) assert.equal(waitlistOpen({ WAITLIST_OPEN: v }), false, v);
  assert.equal(waitlistOpen({ WAITLIST_OPEN: "on" }), true);
  assert.equal(waitlistOpen({ WAITLIST_OPEN: " ON " }), true);
});
