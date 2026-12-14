import { playBoxLines, type PlayBoxRound } from "./playBoxLook.ts";
import type { DailyRow } from "@/lib/platform/dailyBoard";

/**
 * The course video board on the Play tab (project_specs.md "Play box during a round", board design pass, owner 2026-12-08):
 * what goes on it and which screen pages show, in order. Pure: the board and the simulator both read from here.
 */

/** One row of the "Live now" page: a friend's live round. */
export type LiveNowRow = { name: string; score: string; thru: string };

/** Who won a match hole: your side, theirs, halved, or not played yet. */
export type HoleResult = "us" | "them" | "halved" | null;

export type PageId = "teeoff" | "round" | "match" | "leaderboard" | "live" | "attest" | "final" | "last" | "upnext" | "stats" | "christmas" | "welcome" | "daily";

export type BoardData = {
  /** Relevant member event in the top strip. */
  topEvent?: { name: string; phase: "live" | "upcoming" | "recent" } | null;
  /** null = not in a round (the board shows its idle pages). */
  round: PlayBoxRound | null;
  /** My scores on the current nine (for the mini scorecard). */
  nine?: { hole: number; par: number; strokes: number | null }[] | null;
  /** Event leaderboard: top rows incl. me; `team` = Trip team standings. */
  leaderboard?: { team: boolean; rows: { place: string; name: string; score: string; me: boolean }[] } | null;
  liveNow?: LiveNowRow[];
  /** Before tee off: "Tees off in 42 min" and my group's names. */
  teeOff?: { countdown: string | null; group: string[] } | null;
  /** Waiting to attest: who still has to attest (done = already did). */
  attest?: { name: string; done: boolean }[] | null;
  /** After a final round: "Round 3 · Tomorrow 8:10 AM". */
  next?: string | null;
  /** Match play: one entry per hole 1–18. */
  matchHoles?: HoleResult[] | null;
  /** Match play team colors (yours, theirs). */
  teamColors?: { us: string; them: string } | null;
  /** The bottom ticker's items; empty = blank strip. */
  ticker?: string[];
  /** A seasonal screen that takes the place of Your stats when not in a round (see holidayFor). */
  holiday?: "christmas" | null;
  /** Daily Leaderboard (owner 2026-12-13): today's rounds by me + friends, ranked. Only when no Trip / League / Tourney is live. */
  daily?: DailyRow[] | null;
  /** Not in a round. */
  idle?: {
    lastRound: { course: string; score: string; when: string } | null;
    upNext: { name: string; when: string } | null;
    stats: { avg: string; hcp: string; rounds: string } | null;
  };
};

/** The screen's pages in order; only the ones that apply. Never empty. */
export function boardPages(data: BoardData): PageId[] {
  const r = data.round;
  const live = (data.liveNow?.length ?? 0) > 0;
  const keep = (ids: (PageId | false | null | undefined)[]) => ids.filter((id): id is PageId => !!id);
  if (!r) {
    const idle = data.idle;
    // Owner 2026-12-13: Live now → Daily Leaderboard → (Last round) → Coming Up → Your stats.
    const pages = keep([live && "live", (data.daily?.length ?? 0) > 0 && "daily", idle?.lastRound && "last", idle?.upNext && "upnext", idle?.stats && (data.holiday === "christmas" ? "christmas" : "stats")]);
    return pages.length ? pages : ["welcome"];
  }
  const match = !!r.match;
  const board = r.kind !== "play" && (data.leaderboard?.rows.length ?? 0) > 0;
  switch (r.point) {
    case "before": return keep(["teeoff", board && "leaderboard", live && "live"]);
    case "playing": return keep(["round", match && "match", board && "leaderboard", live && "live"]);
    case "attest": return keep(["attest", match && "match", live && "live"]);
    case "final": return keep(["final", match && "match", board && "leaderboard", live && "live"]);
  }
}

/** The board's seasonal screen for a date: Merry Christmas from Dec 1 through Dec 26 (owner 2026-12-08). */
export function holidayFor(date: Date): "christmas" | null {
  return date.getMonth() === 11 && date.getDate() <= 26 ? "christmas" : null;
}

/** The header bar: the round's title (or BALATA when not in a round) and the LIVE / FINAL light. */
export function boardHeader(data: BoardData): { title: string; status: "live" | "final" | null } {
  if (!data.round) return { title: "BALATA", status: null };
  const status = data.round.point === "playing" ? "live" : data.round.point === "final" ? "final" : null;
  return { title: playBoxLines(data.round).title, status };
}

export type ScoreMark = "eagle" | "birdie" | "par" | "bogey" | "double";

/** How a hole score is marked on our scorecards: eagle double circle, birdie circle, bogey square, double+ double square. */
export function scoreMark(strokes: number, par: number): ScoreMark {
  const diff = strokes - par;
  return diff <= -2 ? "eagle" : diff === -1 ? "birdie" : diff === 0 ? "par" : diff === 1 ? "bogey" : "double";
}

/** Who leads a match: "us", "them" or null for all square. */
export function matchLeader(up: number): "us" | "them" | null {
  return up > 0 ? "us" : up < 0 ? "them" : null;
}
