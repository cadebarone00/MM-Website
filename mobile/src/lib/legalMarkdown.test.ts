/// <reference types="node" />
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseInline, parseLegal } from "./legalMarkdown.ts";
import { PRIVACY_TEXT, TERMS_TEXT } from "./legalDocs.ts";

test("bold, placeholders and links", () => {
  assert.deepEqual(parseInline("Email **[x@y.com]** now"), [
    { text: "Email ", bold: false, placeholder: false },
    { text: "[x@y.com]", bold: true, placeholder: true },
    { text: " now", bold: false, placeholder: false },
  ]);
  assert.deepEqual(parseInline("See our [Terms](/terms)."), [{ text: "See our Terms.", bold: false, placeholder: false }]);
});

test("headings, lists, quotes, rules and tables", () => {
  const blocks = parseLegal("# Title\n\nOne\ntwo\n\n- a\n1. b\n> note\n\n---\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n| 3 | 4 |\n");
  assert.deepEqual(blocks.map((b) => b.kind), ["heading", "paragraph", "item", "item", "quote", "rule", "table"]);
  const table = blocks[6] as Extract<(typeof blocks)[number], { kind: "table" }>;
  assert.equal(table.header.length, 2);
  assert.equal(table.rows.length, 2);
  assert.equal(table.rows[1][1][0].text, "4");
});

test("the app copy of Terms + Privacy matches docs/legal (run: node scripts/sync-legal-docs.mjs)", () => {
  const read = (name: string) => readFileSync(join(import.meta.dirname, "..", "..", "..", "docs", "legal", name), "utf8").replace(/\r\n/g, "\n");
  const forApp = (text: string) => { const cut = text.indexOf("\n---\n\n# Before You Publish"); return (cut === -1 ? text : text.slice(0, cut)).trimEnd() + "\n"; };
  assert.equal(TERMS_TEXT, forApp(read("terms-and-conditions.md")), "Terms copy is out of date: run node scripts/sync-legal-docs.mjs");
  assert.equal(PRIVACY_TEXT, forApp(read("privacy-policy.md")), "Privacy copy is out of date: run node scripts/sync-legal-docs.mjs");
  assert.ok(!TERMS_TEXT.includes("Before You Publish"), "the owner checklist never reaches the app");
});

test("both drafts read cleanly: a title first and no leftover Markdown symbols", () => {
  for (const text of [TERMS_TEXT, PRIVACY_TEXT]) {
    const blocks = parseLegal(text);
    assert.equal(blocks[0].kind, "heading");
    for (const block of blocks) {
      const pieces = "text" in block ? block.text : block.kind === "table" ? [...block.header, ...block.rows.flat()].flat() : [];
      for (const piece of pieces) assert.ok(!piece.text.includes("**") && !/^#/.test(piece.text), piece.text);
    }
  }
});
