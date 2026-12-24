import assert from "node:assert/strict";
import { test } from "node:test";
import { teamPaint } from "./teamPaint.ts";
import { teamColor } from "./teamColors.ts";

// Owner 2026-12-24: the Maroon Masters' "Maroon" team showed white and "White" showed maroon. No colors were ever picked,
// so the defaults (gold on Team A, rose on Team B) were used. A team named after a color now wears that color.
test("a team named after a color wears it when no color was picked", () => {
  const [maroon, white] = teamPaint({ teamNames: ["Maroon", "White"] });
  assert.equal(maroon.base, teamColor("maroon")!.base);
  assert.equal(white.base, teamColor("white")!.base);
  assert.equal(white.onDark, teamColor("white")!.onDark);
  assert.equal(maroon.glow, "#b13b50");
});

test("a picked color still wins over the name; plain names keep the defaults", () => {
  assert.equal(teamPaint({ teamNames: ["Maroon", "White"], teamColors: ["navy", null] })[0].base, teamColor("navy")!.base);
  assert.deepEqual(teamPaint({ teamNames: ["Eagles", "Hawks"] }), teamPaint(undefined));
  assert.equal(teamPaint({ teamNames: ["White", "Maroon"] })[0].base, teamColor("white")!.base); // the name wins over the side
  assert.equal(teamPaint({ teamNames: ["Team Maroon", "The White"] })[1].base, teamColor("white")!.base);
});
