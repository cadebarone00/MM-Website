import test from "node:test";
import assert from "node:assert/strict";
import { DARK_BACKGROUND, TEAM_COLORS, contrast, teamColor } from "./teamColors.ts";

test("every team color has lettering that reads well on it", () => {
  for (const color of TEAM_COLORS) assert.ok(contrast(color.base, color.text) >= 4.5, `${color.name}: ${contrast(color.base, color.text).toFixed(2)}`);
});

test("dark colors get white lettering, light colors dark lettering", () => {
  assert.equal(teamColor("navy")?.text, "#ffffff");
  assert.equal(teamColor("white")?.text, "#1a1a1a");
  assert.equal(teamColor("gold")?.text, "#1a1a1a");
});

test("each color has its own id and a secondary shade different from it", () => {
  assert.equal(new Set(TEAM_COLORS.map(color => color.id)).size, TEAM_COLORS.length);
  for (const color of TEAM_COLORS) assert.match(color.secondary, /^#[0-9a-f]{6}$/);
  for (const color of TEAM_COLORS) assert.notEqual(color.secondary, color.base);
  assert.equal(teamColor("nope"), undefined);
});

test("every team color reads on the dark match box; bright colors stay as they are", () => {
  for (const color of TEAM_COLORS) assert.ok(contrast(color.onDark, DARK_BACKGROUND) >= 4.5, `${color.name} on dark`);
  assert.equal(teamColor("gold")?.onDark, teamColor("gold")?.base);
  assert.notEqual(teamColor("navy")?.onDark, teamColor("navy")?.base);
});

test("a color off the wheel gets its own readable shades", () => {
  const custom = teamColor("#12AB9C")!;
  assert.equal(custom.base, "#12ab9c");
  assert.ok(contrast(custom.onDark, DARK_BACKGROUND) >= 4.5);
  assert.equal(teamColor("#12ab9"), undefined);
});
