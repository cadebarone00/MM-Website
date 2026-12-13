/**
 * A tiny Markdown reader for the Terms / Privacy drafts (lib/legalDocs.ts): only what those two files use: headings,
 * paragraphs, bullet and numbered lists, quotes, tables, and dividers, with **bold** and [PLACEHOLDERS] inside the text.
 * Links keep their words only. Pure, so it's tested without a phone.
 */
export type Inline = { text: string; bold: boolean; placeholder: boolean };
export type LegalBlock =
  | { kind: "heading"; level: 1 | 2 | 3; text: Inline[] }
  | { kind: "paragraph"; text: Inline[] }
  | { kind: "item"; marker: string; text: Inline[] }
  | { kind: "quote"; text: Inline[] }
  | { kind: "table"; header: Inline[][]; rows: Inline[][][] }
  | { kind: "rule" };

/** One line of text → pieces: bold where it's **…**, gold where it's a [PLACEHOLDER] still to fill in. */
export function parseInline(line: string): Inline[] {
  const plain = line.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1"); // [words](link) → words
  const out: Inline[] = [];
  plain.split("**").forEach((part, i) => {
    const bold = i % 2 === 1;
    part.split(/(\[[^\]]+\])/).forEach((piece) => {
      if (piece) out.push({ text: piece, bold, placeholder: /^\[[^\]]+\]$/.test(piece) });
    });
  });
  return out;
}

const cells = (row: string) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => parseInline(cell.trim()));
const isDivider = (row: string) => /^\|?\s*:?-{3,}/.test(row.trim());

export function parseLegal(text: string): LegalBlock[] {
  const blocks: LegalBlock[] = [];
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let paragraph: string[] = [];
  const flush = () => { if (paragraph.length) blocks.push({ kind: "paragraph", text: parseInline(paragraph.join("\n")) }); paragraph = []; };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) { flush(); continue; }
    const heading = /^(#{1,3})\s+(.*)$/.exec(trimmed);
    if (heading) { flush(); blocks.push({ kind: "heading", level: heading[1].length as 1 | 2 | 3, text: parseInline(heading[2]) }); continue; }
    if (/^-{3,}$/.test(trimmed)) { flush(); blocks.push({ kind: "rule" }); continue; }
    if (trimmed.startsWith(">")) { flush(); blocks.push({ kind: "quote", text: parseInline(trimmed.replace(/^>\s?/, "")) }); continue; }
    const item = /^(-|\d+\.)\s+(.*)$/.exec(trimmed);
    if (item) { flush(); blocks.push({ kind: "item", marker: item[1] === "-" ? "•" : item[1], text: parseInline(item[2]) }); continue; }
    if (trimmed.startsWith("|")) {
      flush();
      const header = cells(trimmed);
      const rows: Inline[][][] = [];
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith("|")) {
        i++;
        if (!isDivider(lines[i])) rows.push(cells(lines[i]));
      }
      blocks.push({ kind: "table", header, rows });
      continue;
    }
    paragraph.push(trimmed);
  }
  flush();
  return blocks;
}
