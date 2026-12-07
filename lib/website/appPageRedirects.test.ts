import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { appPageRedirects } from "./appPageRedirects";

// The same path matcher Next.js uses for next.config redirects.
const { pathToRegexp } = createRequire(import.meta.url)("next/dist/compiled/path-to-regexp") as { pathToRegexp: (path: string, keys?: unknown[]) => RegExp };
const rules = appPageRedirects().map((rule) => ({ ...rule, regex: pathToRegexp(rule.source, []) }));
const redirected = (path: string) => rules.some((rule) => rule.regex.test(path));

test("old app pages go to the website home", () => {
  for (const path of ["/play", "/play/rounds", "/profile", "/profile/cade", "/rounds/abc", "/settings", "/new-user", "/fantasy", "/pickems", "/wagers",
    "/golf-trips", "/golf-trips/7f3a-trip", "/golf-trips/new", "/golf-trips/new/dates", "/golf-trips/trip/flights", "/golf-trips/import", "/golf-trips/live",
    "/tournaments", "/tournaments/the-maroon", "/tournaments/the-maroon/2026", "/tournaments/live", "/tournaments/new",
    "/leagues", "/leagues/abc-123", "/leagues/new", "/leagues/league"]) {
    assert.equal(redirected(path), true, path);
  }
});

test("links people are sent, sign-in, Balata Live, organizer tools, the website and the app's server keep working", () => {
  for (const path of ["/", "/website", "/website/features", "/dashboard", "/dashboard/stats", "/login/email", "/signup", "/start", "/onboarding", "/auth/callback",
    "/golf-trips/join", "/golf-trips/join/ABC123", "/golf-trips/invite", "/golf-trips/invite/xyz",
    "/tournaments/join", "/tournaments/invite/abc", "/tournaments/code", "/tournaments/request-access", "/tournaments/studio", "/tournaments/studio/abc", "/tournaments/create", "/tournaments/mine",
    "/leagues/join", "/leagues/join/CODE", "/tap-in/WSNZBF", "/balata-live/WSNZBF", "/t/the-maroon", "/watch", "/watch-live", "/broadcast", "/admin", "/portal/admin",
    "/api/app/profile", "/api/golf-trips/abc/places", "/dev", "/contact", "/schedule", "/the-maroon", "/playground", "/profiles"]) {
    assert.equal(redirected(path), false, path);
  }
});

test("every rule goes home, temporarily (easy to change later)", () => {
  for (const rule of appPageRedirects()) assert.deepEqual([rule.destination, rule.permanent], ["/", false]);
});
