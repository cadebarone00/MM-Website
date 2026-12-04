import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const makeConfig = require("../../app.config.js") as (input: { config: Record<string, unknown> }) => Record<string, unknown>;
const eas = JSON.parse(readFileSync(resolve("eas.json"), "utf8"));
const base = JSON.parse(readFileSync(resolve("app.json"), "utf8")).expo;

test("production build selects the Christmas icon and loading screen", () => {
  const before = process.env.APP_LAUNCH_THEME;
  try {
    process.env.APP_LAUNCH_THEME = eas.build.production.env.APP_LAUNCH_THEME;
    const config = makeConfig({ config: base });
    assert.equal(config.icon, "./assets/icon-christmas.png");
    assert.equal((config.extra as Record<string, unknown>).launchTheme, "christmas-1");
    assert.equal((config.extra as { eas: { projectId: string } }).eas.projectId, base.extra.eas.projectId);
  } finally { if (before === undefined) delete process.env.APP_LAUNCH_THEME; else process.env.APP_LAUNCH_THEME = before; }
});

test("without the Christmas build setting the regular icon remains", () => {
  const before = process.env.APP_LAUNCH_THEME;
  try { delete process.env.APP_LAUNCH_THEME; assert.equal(makeConfig({ config: base }).icon, "./assets/icon.png"); }
  finally { if (before === undefined) delete process.env.APP_LAUNCH_THEME; else process.env.APP_LAUNCH_THEME = before; }
});
