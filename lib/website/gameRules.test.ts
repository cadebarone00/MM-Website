import assert from "node:assert/strict";
import { test } from "node:test";
import { COMPETE_FLOW, COMPETE_SIDE_GAMES } from "./competeFlow";
import { GAME_CATEGORIES, GAME_PAGE_SUBHEADING, GAME_PARTS, GAME_RULES, gameFaqJsonLd, gameRuleHref, gamesInCategory, getGameRule, inlineParts, plainText, relatedGames } from "./gameRules";

test("all 21 games from the owner's Drive folder are in the library", () => {
  assert.equal(GAME_RULES.length, 21);
  for (const slug of ["best-ball", "scramble", "shamble", "alternate-shot", "chapman", "stroke-play", "match-play", "stableford", "round-robin",
    "skins", "nassau", "wolf", "vegas", "daytona", "sixes", "nines", "bingo-bango-bongo", "snake", "greenies", "closest-to-the-pin", "longest-drive"]) {
    assert.ok(getGameRule(slug), `missing ${slug}`);
  }
});

test("unknown game = null", () => {
  assert.equal(getGameRule("nope"), null);
  assert.equal(getGameRule(""), null);
});

test("every game is complete, fits Google's limits and has no unpublished placeholders", () => {
  const slugs = new Set<string>();
  for (const g of GAME_RULES) {
    assert.match(g.slug, /^[a-z0-9-]+$/);
    assert.ok(!slugs.has(g.slug), `duplicate slug ${g.slug}`);
    slugs.add(g.slug);
    assert.ok(g.seoTitle.length <= 60, `${g.slug} title is ${g.seoTitle.length} characters`);
    assert.ok(g.seoDescription.length <= 160, `${g.slug} description is ${g.seoDescription.length} characters`);
    assert.ok(g.rules.length > 0 && g.scoring.length > 0 && g.strategy.length > 0 && g.faq.length > 0, `${g.slug} empty part`);
    const all = JSON.stringify(g);
    assert.ok(!/\[CADE|Review notes|waitlist/i.test(all), `${g.slug} has unpublished text`);
    for (const b of [...g.rules, ...g.scoring, ...g.strategy]) {
      if (b.kind === "table") for (const row of b.rows) assert.equal(row.length, b.columns.length, `${g.slug} table row`);
    }
  }
});

test("plain words: no rule numbers or rulebook names (owner 2026-12-13)", () => {
  for (const g of GAME_RULES) {
    const all = JSON.stringify({ summary: g.summary, rules: g.rules, scoring: g.scoring, strategy: g.strategy, faq: g.faq });
    assert.ok(!/Rule \d|World Handicap|USGA|R&A|Rules of Golf|PGA Tour/.test(all), `${g.slug} still cites a rulebook`);
  }
});

test("Wolf: Lone Wolf is worth one point per opponent (owner 2026-12-13)", () => {
  const wolf = JSON.stringify(getGameRule("wolf"));
  assert.match(wolf, /1 point from every other player/);
  assert.ok(!/6 to the Wolf|9 to the Wolf/.test(wolf));
});

test("Daytona explains the app's five-player version too", () => {
  assert.ok(getGameRule("daytona")!.rules.some((b) => b.kind === "label" && /five/i.test(b.text)));
});

test("game pages: title is the name, same subheading everywhere (owner 2026-12-13)", () => {
  assert.equal(GAME_PAGE_SUBHEADING, "Rules, Scoring, and Strategy");
  for (const g of GAME_RULES) assert.ok(!("h1" in g), `${g.slug} still has its own long title`);
});

test("every game is Rules, Scoring, Strategy; Scoring keeps an example table (owner 2026-12-13)", () => {
  assert.deepEqual(GAME_PARTS.map((p) => p.title), ["Rules", "Scoring", "Strategy"]);
  for (const g of GAME_RULES) {
    assert.ok(g.scoring.some((b) => b.kind === "table"), `${g.slug} scoring has no table`);
    assert.ok(!("sections" in g), `${g.slug} still uses old sections`);
  }
});

test("every game opens with a two-sentence summary (owner 2026-12-13)", () => {
  for (const g of GAME_RULES) assert.equal(g.summary.match(/[.!?](?=\s|$)/g)?.length, 2, `${g.slug}: ${g.summary}`);
});

test("every related link points at a real page, never itself", () => {
  for (const g of GAME_RULES) {
    for (const r of g.related) assert.ok(getGameRule(r), `${g.slug} → ${r} missing`);
    assert.equal(relatedGames(g).length, g.related.length);
  }
});

test("library groups cover every game once", () => {
  const counted = GAME_CATEGORIES.flatMap((c) => gamesInCategory(c.id));
  assert.equal(counted.length, GAME_RULES.length);
  assert.deepEqual(gamesInCategory("team").map((g) => g.slug), ["best-ball", "scramble", "shamble", "alternate-shot", "chapman"]);
});

test("names and aliases link; case and spaces don't matter", () => {
  assert.equal(gameRuleHref("Best Ball"), "/website/games/best-ball");
  assert.equal(gameRuleHref("  best ball "), "/website/games/best-ball");
  assert.equal(gameRuleHref("Sixes (Round Robin)"), "/website/games/sixes");
  assert.equal(gameRuleHref("Nines (5-3-1)"), "/website/games/nines");
  assert.equal(gameRuleHref("Longest drive"), "/website/games/longest-drive");
  assert.equal(gameRuleHref("Points"), null);
  assert.equal(gameRuleHref(""), null);
});

test("every game in the home page chart and side games links to its page (except non-games)", () => {
  const noPage = new Set(["Singles", "Points", "Total Strokes", "Counting Strokes"]);
  const names = [...COMPETE_FLOW.flatMap((p) => p.steps.flatMap((s) => s.items)), ...COMPETE_SIDE_GAMES];
  for (const n of names) if (!noPage.has(n)) assert.ok(gameRuleHref(n), `${n} has no rules page`);
});

test("bold markers split and strip", () => {
  assert.deepEqual(inlineParts("Jake wins **3 and 2**"), [{ text: "Jake wins ", bold: false }, { text: "3 and 2", bold: true }]);
  assert.equal(plainText("**Lone Wolf** wins"), "Lone Wolf wins");
  assert.deepEqual(inlineParts("no bold"), [{ text: "no bold", bold: false }]);
});

test("FAQ label has every question, without bold markers", () => {
  const game = getGameRule("wolf")!;
  const ld = gameFaqJsonLd(game);
  assert.equal(ld["@type"], "FAQPage");
  assert.equal(ld.mainEntity.length, game.faq.length);
  assert.ok(!JSON.stringify(ld).includes("**"));
});
