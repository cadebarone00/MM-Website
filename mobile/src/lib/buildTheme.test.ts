import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const makeConfig = require("../../app.config.js") as (input: { config: Record<string, unknown> }) => Record<string, unknown>;
const eas = JSON.parse(readFileSync(resolve("eas.json"), "utf8"));
const base = JSON.parse(readFileSync(resolve("app.json"), "utf8")).expo;

test("Christmas remains available as an explicit build option", () => {
  const before = process.env.APP_LAUNCH_THEME;
  try {
    process.env.APP_LAUNCH_THEME = "christmas-1";
    const config = makeConfig({ config: base });
    assert.equal(config.icon, "./assets/icon-christmas-green.png");
    assert.equal((config.extra as Record<string, unknown>).launchTheme, "christmas-1");
    assert.equal((config.extra as Record<string, unknown>).appTheme, "christmas-1");
    const isSplash = (plugin: unknown) => Array.isArray(plugin) && plugin[0] === "expo-splash-screen";
    // The launch splash is the app's regular green one in every build: the full-screen Christmas override was dropped
    // (the Balata splash replaced it), so the Christmas build only changes the icon and the loading theme.
    assert.deepEqual((config.plugins as unknown[]).find(isSplash), (base.plugins as unknown[]).find(isSplash));
    assert.equal((config.extra as { eas: { projectId: string } }).eas.projectId, base.extra.eas.projectId);
  } finally { if (before === undefined) delete process.env.APP_LAUNCH_THEME; else process.env.APP_LAUNCH_THEME = before; }
});

test("without the Christmas build setting the regular icon remains", () => {
  const before = process.env.APP_LAUNCH_THEME;
  try { delete process.env.APP_LAUNCH_THEME; assert.equal(makeConfig({ config: base }).icon, "./assets/icon-green.png"); }
  finally { if (before === undefined) delete process.env.APP_LAUNCH_THEME; else process.env.APP_LAUNCH_THEME = before; }
});

test("production build selects Christmas 1 for TestFlight", () => {
  assert.equal(eas.build.production.env?.APP_LAUNCH_THEME, "christmas-1");
  const before = process.env.APP_LAUNCH_THEME;
  try { process.env.APP_LAUNCH_THEME = eas.build.production.env.APP_LAUNCH_THEME; const config = makeConfig({ config: base }); assert.equal(config.icon, "./assets/icon-christmas-green.png"); assert.equal((config.extra as Record<string, unknown>).appTheme, "christmas-1"); }
  finally { if (before === undefined) delete process.env.APP_LAUNCH_THEME; else process.env.APP_LAUNCH_THEME = before; }
});

test("general can be explicitly selected for development", () => {
  const before = process.env.APP_LAUNCH_THEME;
  try { process.env.APP_LAUNCH_THEME = "general"; const config = makeConfig({ config: base }); assert.equal((config.extra as Record<string, unknown>).appTheme, "general"); assert.equal(config.icon, "./assets/icon-green.png"); }
  finally { if (before === undefined) delete process.env.APP_LAUNCH_THEME; else process.env.APP_LAUNCH_THEME = before; }
});
