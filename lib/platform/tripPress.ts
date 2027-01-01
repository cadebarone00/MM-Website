import { scorePressRound } from "../games/pressRound.ts";
import { playOrder as holeOrder } from "./personalRound.ts";
import type { PressResult } from "../games/pressMatch.ts";

/**
 * Balata Press as a trip round format (owner 2026-12-17, project_specs.md "Balata Press as a trip round format").
 * Same rules and engine as Play's Balata Press (lib/games/pressRound.ts). A trip match is played in its group's order
 * (shotgun starts included); Bank / Press choices are saved per match and hole (supabase/golf_trip_press.sql).
 */
export const PRESS_FORMATS: ReadonlySet<string> = new Set(["Press Singles", "Press Fourball"]);
export const isPressFormat = (format: string | null | undefined): boolean => !!format && PRESS_FORMATS.has(format);

/** One saved Bank / Press choice. `scores` = the gross scores (side a players, then side b) when it was made: a later
 *  score change on that hole asks again, like Play. */
export interface PressSaved { matchKey: string; hole: number; press: boolean; scores: number[] }

/** A match's id for its choices: the two sides' player ids, each sorted. The same players = the same match. */
export const pressMatchKey = (a: readonly string[], b: readonly string[]): string => `${[...a].sort().join(",")}|${[...b].sort().join(",")}`;

export interface PressRunInput {
  a: readonly string[]; b: readonly string[];
  /** Each player's gross score per hole (hole 1 first, 18 long); null = not entered. */
  gross: Record<string, readonly (number | null)[]>;
  /** Net: each player's handicap strokes per hole. null = gross. */
  strokes: Record<string, readonly number[]> | null;
  startHole?: number;
  decisions: readonly PressSaved[];
}

/** Waiting for a Bank / Press choice on `hole`: who won it and by how much. */
export interface PressAwaiting { hole: number; winner: 0 | 1; margin: number; scores: number[] }

export interface PressRun {
  result: PressResult;
  /** Hole numbers in play order. */
  order: number[];
  awaiting: PressAwaiting | null;
  /** Points per hole, credited to the hole that settled them (a press is settled on the next hole): + = side a. */
  credits: { hole: number; points: number }[];
}

const HOLES = 18;

/** Hole numbers (1 to 18) in playing order from a start hole: the one shared order (personalRound.playOrder). */
export function playOrder(startHole = 1): number[] {
  return holeOrder([0, HOLES], startHole).map((index) => index + 1);
}

/** More strokes than anyone gets on one hole. */
const NET_LIFT = 10;

/** Scores one Press match as far as it can go (stops at a missing score or a choice still to make). */
export function pressRun(input: PressRunInput): PressRun {
  const ids = [...input.a, ...input.b];
  const order = playOrder(input.startHole);
  const grossAt = (id: string, hole: number) => input.gross[id]?.[hole - 1] ?? null;
  const rows = ids.map(id => Array.from({ length: HOLES }, (_, i) => {
    const s = grossAt(id, i + 1);
    // Net can reach 0 or less (a 2 with two strokes); Press only compares scores on a hole, so everyone is lifted by the same amount.
    return s === null ? null : s - (input.strokes?.[id]?.[i] ?? 0) + (input.strokes ? NET_LIFT : 0);
  }));
  const teams = ids.map((_, i) => (i < input.a.length ? 0 : 1));
  const decisions: (boolean | undefined)[] = Array.from({ length: HOLES }, (_, i) => {
    const saved = input.decisions.find(d => d.hole === i + 1);
    if (!saved) return undefined;
    const now = ids.map(id => grossAt(id, i + 1));
    return saved.scores.length === now.length && now.every((s, k) => s === saved.scores[k]) ? saved.press : undefined;
  });
  const out = scorePressRound({ holes: order.map(h => h - 1), scores: rows, teams, decisions });

  let awaiting: PressAwaiting | null = null;
  if (out.awaiting === "decision" && out.nextHole !== null) {
    const values = rows.map(r => r[out.nextHole!] as number);
    const a = values.filter((_, i) => teams[i] === 0), b = values.filter((_, i) => teams[i] === 1);
    const winner = Math.min(...a) < Math.min(...b) ? 0 : 1;
    const margin = winner === 0 ? Math.max(...b) - Math.min(...a) : Math.max(...a) - Math.min(...b);
    awaiting = { hole: out.nextHole + 1, winner, margin, scores: ids.map(id => grossAt(id, out.nextHole! + 1) as number) };
  }

  const credits = out.result.holes.map((h, i) => {
    // A press's points land on the hole that settled it (the next one); everything else on its own hole.
    const hole = h.pressed && i + 1 < order.length ? order[i + 1] : order[i];
    if (h.points == null || h.winner === null || h.points === 0) return { hole, points: 0 };
    const toA = h.points < 0 ? h.winner === "b" : h.winner === "a";
    return { hole, points: toA ? Math.abs(h.points) : -Math.abs(h.points) };
  });
  return { result: out.result, order, awaiting, credits };
}

/** Press points for holes `from`–`to` (a Nassau nine, or 1–18): each side's total, holes counted, and whether it's done. */
export function pressPart(run: PressRun, from: number, to: number): { a: number; b: number; thru: number; finished: boolean } {
  const inPart = (hole: number) => hole >= from && hole <= to;
  let a = 0, b = 0;
  for (const c of run.credits) if (inPart(c.hole)) { if (c.points > 0) a += c.points; else b -= c.points; }
  const played = run.result.holes.map((_, i) => run.order[i]);
  const thru = played.filter(inPart).length;
  // A press still open (settled on a hole not played yet) keeps its part open.
  const open = run.result.holes.some((h, i) => h.points === null && inPart(run.order[i + 1] ?? run.order[i]));
  return { a, b, thru, finished: thru === to - from + 1 && !open };
}

/**
 * The simulated Bank / Press choice for Predict: press only when the margin is 2 or more (pressing a one-stroke win can
 * never beat banking it). Returns the press points of one simulated match, credited per hole like pressRun (+ = side a).
 */
export function simulatedPressCredits(sideA: readonly (readonly number[])[], sideB: readonly (readonly number[])[]): number[] {
  const holes = sideA[0]?.length ?? 0;
  const credits = Array.from({ length: holes }, () => 0);
  let open: { winner: 0 | 1; margin: number } | null = null;
  for (let h = 0; h < holes; h++) {
    const a = sideA.map(p => p[h]), b = sideB.map(p => p[h]);
    const bestA = Math.min(...a), bestB = Math.min(...b);
    const winner: 0 | 1 | null = bestA === bestB ? null : bestA < bestB ? 0 : 1;
    if (open) {
      if (winner !== null) {
        const toA = winner === open.winner ? open.winner === 0 : open.winner === 1;
        const pts = winner === open.winner ? open.margin : 1;
        credits[h] += toA ? pts : -pts;
      }
      open = null;
    }
    if (winner === null) continue;
    const margin = winner === 0 ? Math.max(...b) - bestA : Math.max(...a) - bestB;
    if (margin >= 2 && h < holes - 1) open = { winner, margin };
    else credits[h] += winner === 0 ? 1 : -1;
  }
  return credits;
}

/** Score text: the leader's points first ("7–4"); level = "4–4". */
export const pressText = (a: number, b: number): string => `${Math.max(a, b)}–${Math.min(a, b)}`;

/** The database's list of choices; anything malformed is dropped. */
export function pressSavedFromJson(data: unknown): PressSaved[] {
  if (!Array.isArray(data)) return [];
  return data.flatMap((row) => {
    const r = (row ?? {}) as Record<string, unknown>;
    const scores = Array.isArray(r.scores) ? r.scores : null;
    if (typeof r.matchKey !== "string" || !Number.isInteger(r.hole) || typeof r.press !== "boolean" || !scores || !scores.every((s) => Number.isInteger(s))) return [];
    return [{ matchKey: r.matchKey, hole: r.hole as number, press: r.press, scores: scores as number[] }];
  });
}

export interface PressSave { round: number; matchKey: string; hole: number; press: boolean; scores: number[] }

/** A save request from the phone, checked. */
export function pressSaveFromBody(body: unknown): { ok: true; value: PressSave } | { ok: false; error: string } {
  const b = (body ?? {}) as Record<string, unknown>;
  const { round, matchKey, hole, press, scores } = b;
  if (!Number.isInteger(round) || (round as number) < 1 || (round as number) > 50 || !Number.isInteger(hole) || (hole as number) < 1 || (hole as number) > 18) return { ok: false, error: "Check the hole." };
  if (typeof matchKey !== "string" || matchKey.length < 3 || matchKey.length > 400 || !/^[0-9a-f,-]+\|[0-9a-f,-]+$/i.test(matchKey)) return { ok: false, error: "Check the match." };
  if (typeof press !== "boolean") return { ok: false, error: "Choose Bank or Press." };
  if (!Array.isArray(scores) || scores.length < 2 || scores.length > 4 || !scores.every((s) => Number.isInteger(s) && s >= 1 && s <= 30)) return { ok: false, error: "Enter the scores first." };
  return { ok: true, value: { round: round as number, matchKey, hole: hole as number, press, scores: scores as number[] } };
}

/** A Press match as the scorecard needs it: the sides, names, and net strokes (null = gross). */
export interface PressMatchSetup { key: string; a: string[]; b: string[]; strokes: Record<string, number[]> | null; startHole: number }
