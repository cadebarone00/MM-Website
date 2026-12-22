/**
 * A tiny Markdown reader for the legal pages (docs/legal/*.md → lib/legal/legalDocs.ts): only what those files use:
 * headings, paragraphs, bullet and numbered lists, quotes, tables, and dividers, with **bold**, [links](/path) and
 * [PLACEHOLDERS] inside the text. Shared by the website pages (/privacy, /terms, /guidelines) and the phone app.
 * By default links keep their words only (the app); `{ links: true }` keeps the link address too (the website).
 * Pure, so it's tested without a browser or a phone.
 */
export type Inline = { text: string; bold: boolean; placeholder: boolean; href?: string };
export type LegalBlock =
  | { kind: "heading"; level: 1 | 2 | 3; text: Inline[] }
  | { kind: "paragraph"; text: Inline[] }
  | { kind: "item"; marker: string; text: Inline[] }
  | { kind: "quote"; text: Inline[] }
  | { kind: "table"; header: Inline[][]; rows: Inline[][][] }
  | { kind: "rule" };
export type LegalOptions = { links?: boolean };

const LINK = /\[([^\]]+)\]\(([^)]*)\)/g;

/** Bold and placeholder pieces of text that has no links in it. */
function pieces(line: string, href?: string): Inline[] {
  const out: Inline[] = [];
  line.split("**").forEach((part, i) => {
    const bold = i % 2 === 1;
    part.split(/(\[[^\]]+\])/).forEach((piece) => {
      if (!piece) return;
      const placeholder = !href && /^\[[^\]]+\]$/.test(piece);
      out.push(href ? { text: piece, bold, placeholder, href } : { text: piece, bold, placeholder });
    });
  });
  return out;
}

/** One line of text → pieces: bold where it's **…**, gold where it's a [PLACEHOLDER] still to fill in, links when asked. */
export function parseInline(line: string, options: LegalOptions = {}): Inline[] {
  if (!options.links) return pieces(line.replace(LINK, "$1")); // [words](link) → words
  const out: Inline[] = [];
  let last = 0;
  for (const match of line.matchAll(LINK)) {
    out.push(...pieces(line.slice(last, match.index)));
    out.push(...pieces(match[1], safeHref(match[2])));
    last = match.index! + match[0].length;
  }
  out.push(...pieces(line.slice(last)));
  return out;
}

/** Only our own pages, https pages and mailto links; anything else stays plain words (empty string = no link). */
function safeHref(href: string): string | undefined {
  const h = href.trim();
  return /^\/[A-Za-z0-9/_-]*$/.test(h) || /^https:\/\/[^\s"<>]+$/.test(h) || /^mailto:[^\s"<>]+$/.test(h) ? h : undefined;
}

export function parseLegal(text: string, options: LegalOptions = {}): LegalBlock[] {
  const inline = (line: string) => parseInline(line, options);
  const cells = (row: string) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => inline(cell.trim()));
  const isDivider = (row: string) => /^\|?\s*:?-{3,}/.test(row.trim());
  const blocks: LegalBlock[] = [];
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let paragraph: string[] = [];
  const flush = () => { if (paragraph.length) blocks.push({ kind: "paragraph", text: inline(paragraph.join("\n")) }); paragraph = []; };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) { flush(); continue; }
    const heading = /^(#{1,3})\s+(.*)$/.exec(trimmed);
    if (heading) { flush(); blocks.push({ kind: "heading", level: heading[1].length as 1 | 2 | 3, text: inline(heading[2]) }); continue; }
    if (/^-{3,}$/.test(trimmed)) { flush(); blocks.push({ kind: "rule" }); continue; }
    if (trimmed.startsWith(">")) { flush(); blocks.push({ kind: "quote", text: inline(trimmed.replace(/^>\s?/, "")) }); continue; }
    const item = /^(-|\d+\.)\s+(.*)$/.exec(trimmed);
    if (item) { flush(); blocks.push({ kind: "item", marker: item[1] === "-" ? "•" : item[1], text: inline(item[2]) }); continue; }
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

/** The [BLANKS] still to fill in (e.g. "[MONTH DAY, YEAR]"), each once, in the order they appear. Links don't count. */
export const legalBlanks = (text: string) => [...new Set(text.replace(LINK, "$1").match(/\[[^\]]+\]/g) ?? [])];
