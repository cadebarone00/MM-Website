import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GUIDELINES_TEXT, PRIVACY_TEXT, TERMS_TEXT } from "./legalDocs";
import { legalBlanks, parseInline, parseLegal } from "./legalMarkdown";

const DOCS = { "terms-and-conditions.md": TERMS_TEXT, "privacy-policy.md": PRIVACY_TEXT, "community-guidelines.md": GUIDELINES_TEXT };
const read = (name: string) => readFileSync(join(process.cwd(), "docs", "legal", name), "utf8").replace(/\r\n/g, "\n");
const forApp = (text: string) => { const cut = text.indexOf("\n---\n\n# Before You Publish"); return (cut === -1 ? text : text.slice(0, cut)).trimEnd() + "\n"; };

test("the shared copy matches docs/legal (run: node scripts/sync-legal-docs.mjs)", () => {
  for (const [name, text] of Object.entries(DOCS)) assert.equal(text, forApp(read(name)), `${name} copy is out of date`);
  assert.ok(!TERMS_TEXT.includes("Before You Publish"), "the owner checklist never reaches the website or the app");
});

test("website links: our pages, https and mailto keep their address; anything else is plain words", () => {
  assert.deepEqual(parseInline("See our [Terms](/terms).", { links: true }), [
    { text: "See our ", bold: false, placeholder: false },
    { text: "Terms", bold: false, placeholder: false, href: "/terms" },
    { text: ".", bold: false, placeholder: false },
  ]);
  assert.equal(parseInline("[x](javascript:alert(1))", { links: true })[0].href, undefined);
  assert.equal(parseInline("[x](mailto:a@b.co)", { links: true })[0].href, "mailto:a@b.co");
  assert.deepEqual(parseInline("See our [Terms](/terms)."), [{ text: "See our Terms.", bold: false, placeholder: false }], "the app keeps words only");
});

test("what the owner asked for is in the text", () => {
  assert.match(TERMS_TEXT, /zero tolerance for objectionable content/i, "Apple's wording");
  assert.match(TERMS_TEXT, /Barone Latto LLC/);
  assert.match(TERMS_TEXT, /Collin County, Texas/);
  assert.match(GUIDELINES_TEXT, /within 24 hours/);
  for (const length of ["1 day", "7 days", "30 days", "permanent"]) assert.ok(GUIDELINES_TEXT.includes(length), length);
  for (const banned of ["Slurs", "Threats", "Sexual content", "Harassment", "Cheating"]) assert.ok(GUIDELINES_TEXT.includes(banned), banned);
  assert.match(GUIDELINES_TEXT, /Trash talk is welcome/);
  for (const text of [TERMS_TEXT, PRIVACY_TEXT]) assert.match(text, /\(\/guidelines\)/, "links the Community Guidelines");
});

test("all three read cleanly: a title first and no leftover Markdown symbols", () => {
  for (const text of Object.values(DOCS)) {
    const blocks = parseLegal(text, { links: true });
    assert.equal(blocks[0].kind, "heading");
    for (const block of blocks) {
      const parts = "text" in block ? block.text : block.kind === "table" ? [...block.header, ...block.rows.flat()].flat() : [];
      for (const part of parts) assert.ok(!part.text.includes("**") && !/^#/.test(part.text) && !part.text.includes("]("), part.text);
    }
  }
});

// Not a failure yet (owner 2026-12-21: mailing address later, date = the day it deploys). Before App Store review,
// this list must be empty: fill the blanks in docs/legal/*.md and re-run node scripts/sync-legal-docs.mjs.
const blanks = Object.entries(DOCS).flatMap(([name, text]) => legalBlanks(text).map((b) => `${name} ${b}`));
test("no [BLANKS] left on the public pages", { todo: blanks.length ? `still to fill: ${blanks.join(", ")}` : false }, () => {
  assert.deepEqual(blanks, []);
});
