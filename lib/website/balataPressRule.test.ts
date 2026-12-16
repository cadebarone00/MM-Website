import { test } from "node:test";
import assert from "node:assert/strict";
import { balataPressRule } from "./balataPressRule";
import { GAME_PARTS, plainText, gameFaqJsonLd } from "./gameRules";
import { EXAMPLE_HOLES, workedExample } from "../games/balataPressContent";
import { scorePressMatch } from "../games/pressMatch";

const rule = balataPressRule();

test("Balata Press has the same shape as every game in the library (summary, rules, scoring, strategy, FAQ)", () => {
  for (const part of GAME_PARTS) assert.ok(rule[part.key].length > 0, part.key);
  assert.equal(rule.slug, "balata-press");
  assert.ok(rule.faq.length >= 4);
  assert.deepEqual(rule.related, []);
  assert.ok(rule.seoTitle.length <= 60, rule.seoTitle);
  assert.ok(rule.seoDescription.length <= 160 && rule.seoDescription.length >= 80, `${rule.seoDescription.length}`);
  assert.equal(rule.summary.split(/(?<=[.!?])\s+/).length, 3, "the owner's three-sentence summary (2026-12-16)");
  assert.match(plainText(gameFaqJsonLd(rule).mainEntity[0].acceptedAnswer.text), /Two or four/);
});

test("the Scoring example table is the real engine's answer, hole by hole", () => {
  const table = rule.scoring.find((b) => b.kind === "table");
  assert.ok(table && table.kind === "table");
  const engine = scorePressMatch(EXAMPLE_HOLES, EXAMPLE_HOLES.length);
  assert.equal(table.rows.length, EXAMPLE_HOLES.length);
  assert.deepEqual(table.columns, ["Hole", "You", "Them", "Press", "Points"]);
  table.rows.forEach((row, i) => {
    const hole = EXAMPLE_HOLES[i];
    assert.equal(plainText(row[1]), String(hole.a[0]));
    assert.equal(plainText(row[2]), String(hole.b[0]));
    assert.equal(row[3] === "Press", engine.holes[i].pressed);
    const pts = engine.holes[i].points ?? 0;
    assert.equal(row[4] === "0", pts === 0);
  });
  // the lower score of each hole is bold, like every other table in the library
  assert.equal(table.rows[0][1], "**4**");
  assert.equal(table.rows[0][2], "5");
  const note = rule.scoring.find((b) => b.kind === "p");
  const ex = workedExample();
  assert.ok(note && note.kind === "p" && note.text.includes(`You ${ex.youPoints}, Them ${ex.themPoints}`));
});

test("the scoring list gives the three outcomes of a press, from the engine", () => {
  const list = rule.scoring.find((b) => b.kind === "list");
  assert.ok(list && list.kind === "list");
  const text = list.items.join(" ");
  assert.match(text, /next hole:\*\* the margin\. Won the first hole by 2 strokes\? That press pays 2/);
  assert.match(text, /tie the next hole:\*\* 0 points/);
  assert.match(text, /lose the next hole:\*\* the other side gets 1 point for the last hole plus the point for winning the hole: 2 total points/);
});

test("the strategy tips only say what the rules support", () => {
  const tips = rule.strategy.flatMap((b) => (b.kind === "list" ? b.items : [])).join(" ").toLowerCase();
  assert.ok(tips.includes("never press a one-stroke win"));
  assert.ok(!/\b(bet|wager|stake|prize|money)\b/.test(tips));
  // a one-stroke press can never beat banking: win = 1 (same), tie = 0, loss = opponent gets 1
  const engine = (nextA: number, nextB: number) => scorePressMatch([{ a: [4], b: [5], press: true }, { a: [nextA], b: [nextB], press: false }], 3).holes[0].points;
  assert.deepEqual([engine(4, 5), engine(4, 4), engine(5, 4)], [1, 0, -1]);
});

test("the 1 vs 1 / 2 vs 2 switch: each format swaps only its own rules, and the 2 vs 2 example comes from the real engine", () => {
  const one = balataPressRule("1v1"), two = balataPressRule("2v2");
  const items = (r: typeof one) => r.rules.flatMap((b) => (b.kind === "list" ? b.items : []));
  assert.ok(items(one)[0].startsWith("**Play 1 against 1.**"));
  assert.ok(items(two)[0].startsWith("**Play 2 against 2.**"));
  assert.match(items(two).join(" "), /other side's worst score/);
  assert.doesNotMatch(items(one).join(" "), /best ball|worst score/);
  // every other rule is the shared text, unchanged
  assert.deepEqual(items(one).slice(1, 4), items(rule).slice(1, 4));
  const table = two.scoring.find((b) => b.kind === "table");
  assert.ok(table && table.kind === "table");
  assert.equal(table.rows.length, 6);
  assert.deepEqual(table.rows.map((r) => r[4]), ["You 1", "Them 2", "Them 1", "0", "You 2", "You 1"]);
  assert.match(two.scoring.map((b) => (b.kind === "p" ? b.text : "")).join(" "), /Final score: You 4, Them 3\./);
});
