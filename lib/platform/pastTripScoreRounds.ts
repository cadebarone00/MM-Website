import { courseDisplayName } from "./courseDisplayName.ts";
import { COUNTING, isMatchRound, ownBall, teamByStrokes, type FairwayResult, type GreenResult, type PastFormat, type TripDraft } from "./pastTripModel.ts";

/** Import a trip → Scores (owner 2026-12-09): the rounds that need scores and who gets a row, for the scorecards and the spreadsheet. Pure, no spreadsheet library. */
/** Who gets a row in a round: its players (or, hole by hole, the match players; a shared-ball side as "A & B"). */
export interface SheetRound { number: number; title: string; holes: 9 | 18; par: (number | null)[]; stats: boolean; rows: { key: string; name: string; side?: { match: string; side: 0 | 1 } }[] }

/** The rounds that need scores, as the Scores page shows them. */
export function sheetRounds(draft: TripDraft): SheetRound[] {
  const kind = draft.kind;
  if (!kind || draft.remember === "winner") return [];
  const solo = kind !== "team";
  const named = draft.players.filter((p) => p.name.trim());
  const name = (id: string) => draft.players.find((p) => p.id === id)?.name.trim() ?? "";
  return draft.rounds.flatMap((r): SheetRound[] => {
    if (!r.format) return [];
    const holes: 9 | 18 = r.holes === 9 ? 9 : 18;
    // Stats rows only when hole by hole was remembered (owner 2026-12-12).
    const base = { number: r.number, holes, par: (r.holePars ?? []).slice(0, holes), stats: draft.remember === "holes" && r.stats !== false,
      // "Round 1 - Fourball at Mid Pines" (owner 2026-12-14): plain dash and words, no dots.
      title: `Round ${r.number} - ${r.format}${r.course.trim() ? ` at ${courseDisplayName(r.course)}` : ""}` };
    const all = draft.matches.filter((m) => m.round === r.number);
    // A forfeit (owner 2026-12-14): the shared-ball card is skipped, but whoever didn't forfeit still played their own
    // ball and keeps their row, so their round counts (and they aren't shown as DNF).
    const matches = all.filter((m) => m.forfeit === undefined);
    // Match rounds: hole by hole needs every hole; "Who won the matches" (owner 2026-12-17) asks each player's total on
    // the same scorecard / template so the individual leaderboard has scores. Shared-ball cards only hole by hole.
    if (isMatchRound(kind, r.format)) {
      if (!ownBall(r.format as PastFormat) && draft.remember !== "holes") return [];
      if (!ownBall(r.format as PastFormat)) return [{ ...base, stats: false, rows: matches.flatMap((m) => ([0, 1] as const).map((s) => ({ key: `${m.id}:${s}`, name: m.sides[s].map(name).join(" & "), side: { match: m.id, side: s } }))) }];
      // Everyone in a match this round keeps a row, forfeits included (owner 2026-12-14: a blank row is fine, a missing one
      // drops a real score); when individual scores count, every player does.
      const ids = solo ? named.map((p) => p.id) : [...new Set(all.flatMap((m) => [...m.sides[0], ...m.sides[1]]))];
      return [{ ...base, rows: ids.map((id) => ({ key: id, name: name(id) })) }];
    }
    // When the team wins on strokes, every own-ball round needs everyone's score (owner 2026-12-12).
    const scored = r.format === COUNTING || ((solo || teamByStrokes(draft)) && ownBall(r.format as PastFormat));
    return scored ? [{ ...base, rows: named.map((p) => ({ key: p.id, name: p.name.trim() })) }] : [];
  });
}

/** A player's rows under their scores (owner 2026-12-09: "the player stats underneath each hole"). */
export const STAT_ROWS = { putts: "Putts", fairway: "Fairways (Y/N)", green: "Greens (Y/N)" } as const;
type StatKey = keyof typeof STAT_ROWS;

export interface SheetScores {
  /** Per round and player key: their holes (18 long), the total when only that was typed, and stats. */
  players: { round: number; player: string; holes: (number | null)[] | null; total: number | null; putts?: (number | null)[]; fairway?: (FairwayResult | null)[]; green?: (GreenResult | null)[] }[];
  /** A shared-ball side's holes. */
  sides: { match: string; side: 0 | 1; holes: (number | null)[] }[];
  problems: string[];
}

/** Each round's columns: a gap column, then its holes and Total, left to right in round order. */
function columnsOf(rounds: SheetRound[]) {
  let at = 1;
  return rounds.map((r) => { const start = at + 1; at = start + r.holes + 1; return { round: r, start }; }); // Total at start + holes, then a gap
}
/** A sheet column's letters: 0 → A, 26 → AA. */
function colLetter(c: number): string { let out = ""; for (let n = c + 1; n > 0; n = Math.floor((n - 1) / 26)) out = String.fromCharCode(65 + ((n - 1) % 26)) + out; return out; }
/** Everyone with a row in any round, in the order they first show up. */
function namesOf(rounds: SheetRound[]) {
  const names: string[] = [];
  for (const r of rounds) for (const row of r.rows) if (!names.some((n) => n.toLowerCase() === row.name.toLowerCase())) names.push(row.name);
  return names;
}

/** One template row: what it is (for the styled copy) and its cells. `gaps`: the blank columns between rounds. */
export interface TemplateRow { kind: "group" | "title" | "hole" | "par" | "blank" | "player" | "stat"; cells: (string | number)[]; gaps: number[]; spans?: { start: number; width: number }[] }

/**
 * The template (owner 2026-12-09): rounds side by side (title, Hole 1–9 / 1–18 + Total, Par), players down the side with
 * Putts / Fairways / Greens right under each player and a blank row between players. Grouped: the rounds played with
 * your own ball (they can count for handicap) on top, then the one-ball team rounds (Alt Shot, Scramble…) with a row
 * per pair.
 */
export function templateTable(rounds: SheetRound[]): TemplateRow[] {
  const groups = [
    // The same two parts and names as the app's Scores page (owner 2026-12-12).
    { label: "Individual Scores", rounds: rounds.filter((r) => !r.rows.some((x) => x.side)) },
    { label: "Team Rounds", rounds: rounds.filter((r) => r.rows.some((x) => x.side)) },
  ].filter((g) => g.rounds.length);
  const widthOf = (rs: SheetRound[]) => { const c = columnsOf(rs); return c.length ? c[c.length - 1].start + c[c.length - 1].round.holes + 1 : 1; };
  const width = Math.max(1, ...groups.map((g) => widthOf(g.rounds)));
  const out: TemplateRow[] = [];
  groups.forEach((g, gi) => {
    const cols = columnsOf(g.rounds), gaps = [1, ...cols.slice(1).map((c) => c.start - 1)];
    const blank = () => Array<string | number>(width).fill("");
    const row = (kind: TemplateRow["kind"], cells = blank(), spans?: TemplateRow["spans"]) => out.push({ kind, cells, gaps, ...(spans ? { spans } : {}) });
    if (gi > 0) { row("blank"); row("blank"); }
    const label = blank(); label[0] = g.label; row("group", label);
    const title = blank(), hole = blank(), par = blank();
    hole[0] = "Hole"; par[0] = "Par";
    for (const { round: r, start } of cols) {
      title[start] = r.title;
      for (let h = 0; h < r.holes; h++) { hole[start + h] = h + 1; par[start + h] = r.par[h] ?? ""; }
      hole[start + r.holes] = "Tot";
      const known = r.par.slice(0, r.holes);
      par[start + r.holes] = known.length === r.holes && known.every((x) => typeof x === "number") ? (known as number[]).reduce((a, b) => a + b, 0) : "";
    }
    row("title", title, cols.map((c) => ({ start: c.start, width: c.round.holes + 1 })));
    row("hole", hole); row("par", par);
    for (const name of namesOf(g.rounds)) {
      row("blank"); // a blank row before each player, so each one stands out (owner 2026-12-09)
      const line = blank(); line[0] = name;
      // Tot adds itself up once pasted at A1 (owner 2026-12-14); blank until a hole is typed, so it never reads as 0.
      const at = out.length + 1;
      for (const { round: r, start } of cols) if (r.rows.some((x) => x.name === name)) {
        const span = `${colLetter(start)}${at}:${colLetter(start + r.holes - 1)}${at}`;
        line[start + r.holes] = `=IF(COUNT(${span})=0,"",SUM(${span}))`;
      }
      row("player", line);
      if (g.rounds.some((r) => r.stats && r.rows.some((x) => x.name === name && !x.side))) for (const stat of Object.values(STAT_ROWS)) { const cells = blank(); cells[0] = stat; row("stat", cells); }
    }
  });
  return out;
}
export const templateGrid = (rounds: SheetRound[]) => templateTable(rounds).map((r) => r.cells);

/** Copy template (plain text): the grid, tab-separated, so it pastes into any sheet as cells. */
export const scoreTemplateText = (rounds: SheetRound[]) => templateGrid(rounds).map((row) => row.join("\t")).join("\n");

/** Template colors (owner 2026-12-14: white cards so typed scores show without changing the font color): white cells
 *  and dark green text, with the app's green kept on the Hole row (gold numbers) and a light green Par row. */
const INK = { board: "#ffffff", green: "#0d3023", gold: "#e7dd9e", tint: "#eef3ef", muted: "#4a5e52", line: "#b9c4bc" };
const esc = (v: string | number) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  // Anything past plain ASCII (accents, dashes, apostrophes) as an HTML number, so no sheet can misread it as "Â…" (owner 2026-12-14).
  .replace(/[^\x00-\x7f]/g, (c) => `&#${c.codePointAt(0)};`);

/**
 * Copy template (styled; owner 2026-12-14: white cards): the same table as HTML — white cells with dark green text,
 * a green Hole row with gold numbers, a light green Par row, soft lines — which Google Sheets and
 * Excel keep when pasted. The plain text copy goes along with it for anything that can't take styles.
 */
export function scoreTemplateHtml(rounds: SheetRound[]): string {
  const rows = templateTable(rounds);
  const cell = (v: string | number, style: string, span = 1) => `<td${span > 1 ? ` colspan="${span}"` : ""} style="${style}">${esc(v)}</td>`;
  const border = `border:1px solid ${INK.line};`;
  // Every cell on the board color, like the app's sheet; Georgia stands in for the app's serif.
  const base = `font-family:Georgia,'Times New Roman',serif;font-size:11pt;height:24px;background:${INK.board};color:${INK.green};`;
  const html = rows.map((r) => {
    const width = r.cells.length;
    if (r.kind === "group") return `<tr>${cell(r.cells[0], `${base}font-weight:bold;font-size:14pt;padding:6px 8px;`, width)}</tr>`;
    if (r.kind === "blank") return `<tr>${cell("", base, width)}</tr>`;
    if (r.kind === "title") {
      const parts: string[] = [cell("", base)];
      let c = 1;
      for (const s2 of r.spans ?? []) {
        while (c < s2.start) { parts.push(cell("", base)); c++; }
        parts.push(cell(r.cells[s2.start], `${base}font-weight:bold;text-align:left;padding-left:4px;`, s2.width));
        c += s2.width;
      }
      return `<tr>${parts.join("")}</tr>`;
    }
    return `<tr>${r.cells.map((v, c) => {
      if (c > 0 && r.gaps.includes(c)) return cell("", base);
      const inRound = c > 0 && (r.spans ?? rows.find((x) => x.kind === "title" && x.gaps === r.gaps)?.spans ?? []).some((s2) => c >= s2.start && c < s2.start + s2.width);
      if (c > 0 && !inRound) return cell("", base);
      const head = c === 0;
      const style = r.kind === "hole" ? `${base}${border}background:${INK.green};color:${INK.gold};font-weight:bold;font-size:10pt;${head ? "" : "text-align:center;"}`
        : r.kind === "par" ? `${base}${border}background:${INK.tint};color:${INK.muted};font-size:10pt;${head ? "" : "text-align:center;"}`
        : r.kind === "player" ? `${base}${border}${head ? "font-weight:bold;" : "text-align:center;font-weight:bold;"}`
        : `${base}${border}color:${INK.muted};font-size:10pt;${head ? "padding-left:14px;" : "text-align:center;"}`;
      return cell(v, `${style}${head ? "min-width:140px;" : "width:34px;"}`);
    }).join("")}</tr>`;
  }).join("");
  // Tells the sheet the text is UTF-8 (Google Sheets / Excel otherwise read it as Latin-1: the stray "Â").
  return `<meta charset="utf-8"><table style="border-collapse:collapse;background:${INK.board};">${html}</table>`;
}

const yes = (v: unknown) => /^(y|yes|1|✓|x|hit|true)$/i.test(String(v ?? "").trim());
const no = (v: unknown) => /^(n|no|0|✗|miss|false)$/i.test(String(v ?? "").trim());

/**
 * Reads the filled-in grid back (pasted, or an uploaded sheet's first tab). Rounds are found by their "Round N" title
 * cells; each name row is that player's scores and the Putts / Fairways / Greens rows under it are their stats.
 */
export function readScoreGrid(grid: unknown[][], rounds: SheetRound[]): SheetScores {
  const out: SheetScores = { players: [], sides: [], problems: [] };
  const cell = (row: unknown[] | undefined, c: number) => { const v = row?.[c]; return v === undefined || v === null || String(v).trim() === "" ? null : String(v).trim(); };
  const isTitle = (row: unknown[] | undefined) => !!row?.some((v) => /^round\s*\d+/i.test(String(v ?? "").trim()));
  if (!grid.some(isTitle)) return { ...out, problems: ["Couldn't find the rounds. Copy the whole template, title row included."] };
  // Each group (individual / team rounds) has its own title row: the rounds' columns come from the latest one above.
  let starts: { round: SheetRound; start: number }[] = [];
  let current: string | null = null;
  for (const row of grid) {
    if (isTitle(row)) {
      starts = rounds.map((r) => ({ round: r, start: row.findIndex((v) => new RegExp(`^round\\s*${r.number}\\b`, "i").test(String(v ?? "").trim())) })).filter((x) => x.start >= 0);
      current = null;
      continue;
    }
    if (/^(individual (rounds|scores)|team rounds)/i.test(String(row?.[0] ?? "").trim())) continue;
    const label = cell(row, 0);
    if (!label || /^(hole|par)$/i.test(label)) continue;
    const stat = (Object.keys(STAT_ROWS) as StatKey[]).find((k) => label.toLowerCase().startsWith(STAT_ROWS[k].split(" ")[0].toLowerCase()));
    if (!stat) {
      current = label;
      if (!rounds.some((r) => r.rows.some((x) => x.name.toLowerCase() === label.toLowerCase()))) { out.problems.push(`"${label}" isn't a player on this trip.`); current = null; continue; }
    }
    if (!current) continue;
    for (const { round: r, start } of starts) {
      const who = r.rows.find((x) => x.name.toLowerCase() === current!.toLowerCase());
      if (!who) continue;
      const values = Array.from({ length: 18 }, (_, h) => h < r.holes ? cell(row, start + h) : null);
      if (!stat) {
        const holes = values.map((v) => v === null ? null : Number(v));
        const bad = holes.findIndex((v) => v !== null && (!Number.isInteger(v) || v < 1 || v > 15));
        if (bad >= 0) { out.problems.push(`Round ${r.number}, ${who.name}: hole ${bad + 1} should be a number from 1 to 15.`); continue; }
        const typed = cell(row, start + r.holes), total = typed === null ? null : Number(typed);
        if (who.side) { if (holes.some((v) => v !== null)) out.sides.push({ ...who.side, holes }); continue; }
        if (!holes.some((v) => v !== null) && (total === null || !Number.isFinite(total))) continue;
        out.players.push({ round: r.number, player: who.key, holes: holes.some((v) => v !== null) ? holes : null, total: holes.some((v) => v !== null) ? null : total });
        continue;
      }
      // Stats are read even when the round's Stats switch is off (owner 2026-12-14): pasting them turns it on.
      if (who.side || !values.some((v) => v !== null)) continue;
      let line = out.players.find((x) => x.round === r.number && x.player === who.key);
      if (!line) { line = { round: r.number, player: who.key, holes: null, total: null }; out.players.push(line); }
      if (stat === "putts") line.putts = values.map((v) => v === null || !Number.isFinite(Number(v)) ? null : Number(v));
      else if (stat === "fairway") line.fairway = values.map((v, h) => r.par[h] === 3 ? null : yes(v) ? "center" : no(v) ? "right" : null);
      else line.green = values.map((v) => yes(v) ? "center" : no(v) ? "right" : null);
    }
  }
  return out;
}

/** Paste scores: the copied grid back (tabs, or commas, between cells). */
export function readPastedScores(text: string, rounds: SheetRound[]): SheetScores {
  if (!text.trim()) return { players: [], sides: [], problems: ["Nothing to read. Copy the filled-in scorecard first."] };
  const grid = text.replace(/\r/g, "").split("\n").map((line) => line.includes("\t") ? line.split("\t") : line.split(","));
  return readScoreGrid(grid, rounds);
}
