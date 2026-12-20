/**
 * The electronic leaderboard (owner 2026-12-20, from tour leaderboard photos; rules in project_specs.md, "New
 * tournament pieces for hole 18"): a big screen with a title bar on top, a strip under it and a sponsor panel on each
 * side. This file is its sizes, what a screen page holds and the words on it: no three.js, no canvas.
 */
import { golfScore } from "./tournament";
import { tidySponsor, type SponsorChoice } from "./sponsors";

export interface VideoBoardSpec {
  /** Overall size: 1 = a screen about 7 m wide. 0.6 to 2.4. */
  scale: number;
  /** The event's name on the title bar. */
  title: string;
  /** Each side panel is on or off by itself, and takes its own sponsor ("none" = a plain panel). */
  leftPanel: boolean; rightPanel: boolean;
  leftSponsor: SponsorChoice; rightSponsor: SponsorChoice;
  /** Stands on a solid skirted base as wide as the board (the look of a board at the water's edge) instead of open legs. */
  base: boolean;
}
export const VIDEO_BOARD_LIMITS = { scale: { min: 0.6, max: 2.4 }, title: 40 } as const;
export function videoBoardSpec(input: Partial<VideoBoardSpec> = {}): VideoBoardSpec {
  const scale = Number.isFinite(input.scale) ? Math.min(VIDEO_BOARD_LIMITS.scale.max, Math.max(VIDEO_BOARD_LIMITS.scale.min, input.scale!)) : 1;
  return {
    scale, title: (input.title ?? "").trim().slice(0, VIDEO_BOARD_LIMITS.title),
    leftPanel: input.leftPanel ?? true, rightPanel: input.rightPanel ?? true,
    leftSponsor: input.leftSponsor ?? "none", rightSponsor: input.rightSponsor ?? "none",
    base: input.base === true,
  };
}
/** A board's settings as they may be saved with a layout: anything unreadable falls back, a sponsor that is not one shows plain, no title of its own. */
export function savedVideoBoard(raw: unknown): VideoBoardSpec {
  const r = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  return videoBoardSpec({
    scale: typeof r.scale === "number" ? r.scale : undefined,
    leftPanel: typeof r.leftPanel === "boolean" ? r.leftPanel : undefined, rightPanel: typeof r.rightPanel === "boolean" ? r.rightPanel : undefined,
    leftSponsor: tidySponsor(r.leftSponsor, "video_board") ?? "none", rightSponsor: tidySponsor(r.rightSponsor, "video_board") ?? "none",
    base: r.base === true,
  });
}
/** How high the face starts off the ground, before `scale`: open legs, or the taller skirted base. */
export const boardLegs = (spec: VideoBoardSpec) => spec.base ? 2.4 : VIDEO_BOARD.legs;

/** Sizes in meters, before `scale`. The screen is 16:9; the title bar and the strip are as wide as the screen. */
export const VIDEO_BOARD = { screenW: 7.2, screenH: 4.05, titleH: 0.8, stripH: 0.62, panelW: 2.7, gap: 0.12, legs: 1.7, deep: 0.45 } as const;
/** The whole board's size in meters: width (panels that are on included), height of the face, height off the ground. */
export function videoBoardSize(spec: VideoBoardSpec) {
  const b = VIDEO_BOARD, panels = (spec.leftPanel ? 1 : 0) + (spec.rightPanel ? 1 : 0);
  return {
    width: (b.screenW + panels * (b.panelW + b.gap)) * spec.scale,
    faceHeight: (b.titleH + b.screenH + b.stripH) * spec.scale,
    top: (boardLegs(spec) + b.titleH + b.screenH + b.stripH) * spec.scale,
    // The screen column sits off-center when only one panel is on.
    screenX: ((spec.leftPanel ? 1 : 0) - (spec.rightPanel ? 1 : 0)) * ((b.panelW + b.gap) / 2) * spec.scale,
  };
}

// ---- What the screen shows.

export interface LeaderRow {
  /** "1", "T2". */
  position: string;
  name: string;
  /** Total score to par. */
  toPar: number;
  /** Holes finished today: 18 = finished (then `today` is shown), fewer = "Thru 12". 0 = not started. */
  thru: number;
  /** Today's strokes, shown once the round is finished. */
  today?: number;
}
export interface LeadersPage { kind: "leaders"; rows: LeaderRow[] }
export interface PlayerPage {
  kind: "player";
  name: string;
  /** Today's score to par, total score to par, position ("T6"). */
  today: number; total: number; position: string;
  /** What just happened, in two short lines: "For birdie" / "12 feet", or "Finished hole 18" / "With an eagle". */
  moment: [string, string];
}
export type BoardPage = LeadersPage | PlayerPage;

/** "LEADER  -6" (or "LEADERS" when the top spot is shared). Empty list = "". */
export function leaderLine(rows: LeaderRow[]): string {
  if (!rows.length) return "";
  const best = Math.min(...rows.map((r) => r.toPar)), shared = rows.filter((r) => r.toPar === best).length > 1;
  return `${shared ? "LEADERS" : "LEADER"}  ${golfScore(best)}`;
}
/** The last column of a leaders row: today's strokes when finished, "Thru 12" on the course, a dash before the start. */
export function thruText(row: LeaderRow): string {
  if (row.thru >= 18) return row.today !== undefined && Number.isFinite(row.today) ? String(Math.trunc(row.today)) : "F";
  return row.thru > 0 ? `Thru ${Math.trunc(row.thru)}` : "-";
}
/** How many leaders fit on the screen: the full page, and the big-type page shown when the board is far away. */
export const LEADER_ROWS = 5, FAR_LEADER_ROWS = 3;
/** A name short enough for big type: first initial and last name ("Marcus Bell" = "M. BELL"). One word stays as it is. */
export function shortName(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) return (words[0] ?? "").toUpperCase();
  return `${words[0][0]}. ${words[words.length - 1]}`.toUpperCase();
}
/**
 * Whether the board should use its big-type page: true when the face is under 150 px tall on the screen, false once it
 * is over 185 px, otherwise whatever it was (so it does not flip back and forth at one distance).
 */
export function wantsBigType(facePx: number, was: boolean): boolean {
  return facePx < 150 ? true : facePx > 185 ? false : was;
}

/** Made-up pages for the look test (the page says "Sample data"). */
export const SAMPLE_BOARD_PAGES: BoardPage[] = [
  { kind: "leaders", rows: [
    { position: "1", name: "Marcus Bell", toPar: -6, thru: 18, today: 66 },
    { position: "T2", name: "Wes Calloway", toPar: -5, thru: 18, today: 67 },
    { position: "T2", name: "Cole Brennan", toPar: -5, thru: 17 },
    { position: "4", name: "Dana Whitlock", toPar: -3, thru: 16 },
    { position: "5", name: "Eli Navarro", toPar: 0, thru: 18, today: 72 },
  ] },
  { kind: "player", name: "Cole Brennan", today: -2, total: -5, position: "T2", moment: ["For birdie", "12 feet"] },
  { kind: "player", name: "Marcus Bell", today: -6, total: -6, position: "1", moment: ["Finished hole 18", "With an eagle"] },
];
