import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildSchemeCss, COLOR_SCHEMES, colorFamily, colorScheme, DEFAULT_COLOR_SCHEME, hexToOklch, MAROON, oklchToHex, schemeAttribute, schemeColor } from "./colorSchemes.ts";
import { contrastRatio } from "./tournamentTheme.ts";
import { preferenceChangeFromBody, preferencesFromRow } from "../profile/preferences.ts";

const globals = readFileSync("app/globals.css", "utf8");

test("app/color-schemes.css is up to date (run `npm run build:schemes` after changing globals.css or a scheme)", () => {
  // Git on Windows checks files out with CRLF line endings; compare the content only.
  const lf = (text: string) => text.replace(/\r\n/g, "\n");
  assert.equal(lf(readFileSync("app/color-schemes.css", "utf8")), buildSchemeCss(lf(globals)));
});

test("Balata is the default and needs no attribute; unknown values fall back to it; The Maroon is its own scheme", () => {
  assert.equal(DEFAULT_COLOR_SCHEME, "balata");
  assert.equal(COLOR_SCHEMES[0].name, "Balata", "Balata is first in the Settings picker");
  assert.deepEqual([COLOR_SCHEMES[0].deep, COLOR_SCHEMES[0].accent, COLOR_SCHEMES[0].paper], ["#123c2d", "#c9a86e", "#fbf8f1"]);
  assert.equal(colorScheme(undefined), "balata");
  assert.equal(colorScheme("purple"), "balata");
  assert.equal(colorScheme("maroon"), "maroon", "golfers who chose The Maroon keep it");
  assert.equal(schemeAttribute("balata"), undefined);
  assert.equal(schemeAttribute("maroon"), "maroon");
  assert.equal(schemeAttribute("green"), "green");
  const css = buildSchemeCss(globals);
  assert.ok(css.includes("\nhtml:not([data-scheme]){--color-maroon-900:"), "no attribute = Balata green");
  assert.ok(!css.includes('html[data-scheme="maroon"]'), "<html data-scheme=maroon> is globals.css as written");
  assert.doesNotMatch(css, /data-scheme="balata"/);
});

test("KeepMaroon: inside data-scheme=maroon the maroon colors come back, later and at least as specific as every scheme", () => {
  const css = buildSchemeCss(globals);
  const start = css.indexOf("/* The Maroon: kept");
  assert.ok(start > 0 && css.lastIndexOf("/* ") === start, "written after every scheme");
  const kept = css.slice(start);
  assert.ok(kept.includes('\nhtml [data-scheme="maroon"]{--color-maroon-900:#240001;'), "globals.css's own maroon");
  assert.ok(kept.includes('\nhtml[data-mode="light"] [data-scheme="maroon"], html [data-scheme="maroon"] .profile-body{'));
  assert.ok(kept.includes('\nhtml[data-mode="light"] [data-scheme="maroon"] .profile-root{'));
  assert.doesNotMatch(kept, /--color-(score|ink|fairway)-/);
});

test("color maths round-trips; each scheme's reference colors land on its own", () => {
  for (const hex of ["#500001", "#fbf8f1", "#b8945a", "#240001", "#ffffff", "#000000"]) assert.equal(oklchToHex(hexToOklch(hex)), hex);
  for (const scheme of COLOR_SCHEMES) for (const family of ["deep", "accent", "paper"] as const) {
    const lightness = (hex: string) => hexToOklch(hex).l;
    const mapped = schemeColor(MAROON[family], family, scheme);
    assert.ok(Math.abs(lightness(mapped) - lightness(MAROON[family])) < 0.01, `${scheme.name} ${family} keeps lightness`);
  }
});

test("only maroon / gold / cream roles change; greys, greens and score colors are left alone", () => {
  assert.equal(colorFamily("--lm-bg-111111", "#111111"), null);
  assert.equal(colorFamily("--lm-ink-a7d6a6", "#a7d6a6"), null);
  assert.equal(colorFamily("--lm-ink-ffb4b4", "#ffb4b4"), null);
  assert.equal(colorFamily("--lm-bg-240001", "#240001"), "deep");
  assert.equal(colorFamily("--lm-ink-d6b85c", "#d6b85c"), "accent");
  assert.equal(colorFamily("--color-cream-50", "#fbf8f1"), "paper");
  const css = buildSchemeCss(globals);
  for (const untouched of ["--color-score-", "--color-ink-", "--color-fairway-"]) assert.doesNotMatch(css, new RegExp(untouched));
});

test("every scheme keeps text as readable as The Maroon (lightness is kept)", () => {
  const pairs: [string, string][] = [["#fbf8f1", "#240001"], ["#fbf8f1", "#500001"], ["#f4efe6", "#1d0b11"], ["#765018", "#fbf8f1"], ["#d6b85c", "#240001"]];
  for (const scheme of COLOR_SCHEMES) for (const [a, b] of pairs) {
    const original = contrastRatio(a, b);
    const recolored = contrastRatio(schemeColor(a, colorFamily("", a)!, scheme), schemeColor(b, colorFamily("", b)!, scheme));
    assert.ok(recolored >= Math.min(4.5, original * 0.85), `${scheme.name}: ${a} on ${b} ${recolored.toFixed(2)} (Maroon ${original.toFixed(2)})`);
  }
});

test("each scheme twin is one step more specific, and light mode still beats dark", () => {
  const css = buildSchemeCss(globals);
  assert.match(css, /html\[data-scheme="green"\]\{--color-maroon-900:/);
  assert.match(css, /html\[data-scheme="green"\]\[data-mode="light"\], html\[data-scheme="green"\] \.profile-body\{/);
  assert.ok(css.indexOf('html[data-scheme="green"]{--lm-bg-') < css.indexOf('html[data-scheme="green"][data-mode="light"], '));
});

test("color scheme is a saved preference: read back with Balata as default, odd values refused", () => {
  assert.equal(preferencesFromRow({}).colorScheme, "balata");
  assert.equal(preferencesFromRow({ color_scheme: "maroon" }).colorScheme, "maroon");
  assert.deepEqual(preferenceChangeFromBody({ colorScheme: "balata" }), { ok: true, change: { colorScheme: "balata" } });
  assert.equal(preferencesFromRow({ color_scheme: "navy" }).colorScheme, "navy");
  assert.deepEqual(preferenceChangeFromBody({ colorScheme: "desert" }), { ok: true, change: { colorScheme: "desert" } });
  assert.equal(preferenceChangeFromBody({ colorScheme: "pink" }).ok, false);
});
