/**
 * Import a trip → "Hole by hole" (owner 2026-12-09, project_specs.md "Import a trip: Nassau or Regular, and match winners
 * worked out from the scores"): who won a match from each side's score on every hole. Pure.
 */
export type MatchWinner = 0 | 1 | "halved";
export interface MatchPlayResult {
  winner: MatchWinner;
  /** Nassau: Front 9, Back 9, Overall. */
  nassau?: [MatchWinner, MatchWinner, MatchWinner];
  /** "2 & 1", "1 up", "Halved". */
  text: string;
}

const result = (diff: number): MatchWinner => diff > 0 ? 0 : diff < 0 ? 1 : "halved";

/**
 * `sides[s][h]`: side s's score on hole h (already net when strokes are given). Null when a hole is missing on either
 * side. Lower score wins the hole; the match goes to whoever won more. `nassau` only for 18 holes.
 */
export function matchPlay(sides: [(number | null)[], (number | null)[]], holeCount: 9 | 18, nassau = false): MatchPlayResult | null {
  const won: number[] = [];
  for (let h = 0; h < holeCount; h++) {
    const a = sides[0][h], b = sides[1][h];
    if (a == null || b == null) return null;
    won.push(a < b ? 1 : a > b ? -1 : 0);
  }
  const sum = (from: number, to: number) => won.slice(from, to).reduce((x, y) => x + y, 0);
  // Closed out early ("3 & 2") when the lead is bigger than the holes left; else "N up" or Halved.
  let up = 0, text = "";
  for (let h = 0; h < holeCount; h++) {
    up += won[h];
    const left = holeCount - 1 - h;
    if (Math.abs(up) > left) { text = left > 0 ? `${Math.abs(up)} & ${left}` : `${Math.abs(up)} up`; break; }
  }
  if (!text) text = up === 0 ? "Halved" : `${Math.abs(up)} up`;
  const total = sum(0, holeCount);
  return {
    winner: result(total), text,
    ...(nassau && holeCount === 18 ? { nassau: [result(sum(0, 9)), result(sum(9, 18)), result(total)] as [MatchWinner, MatchWinner, MatchWinner] } : {}),
  };
}

/**
 * Strokes a player gets on each hole: `strokes` (their handicap minus the match's lowest) on the hardest holes by the
 * course's hole handicaps (1 = hardest). Null without every hole's handicap (then the match is gross).
 */
export function strokesByHole(strokes: number, strokeIndex: (number | null)[] | null | undefined, holeCount: 9 | 18): number[] | null {
  const si = strokeIndex?.slice(0, holeCount);
  if (!si || si.length < holeCount || si.some((x) => x == null)) return null;
  const n = Math.max(0, Math.round(strokes));
  return (si as number[]).map((x) => Math.floor(n / holeCount) + (x <= n % holeCount ? 1 : 0));
}

/** Points a match gives each side: Regular 1 (½ each when halved); Nassau 1 for each part. */
/** Nassau parts' worth as a share of a match's points (owner 2026-12-14): Front ½, Back ½, Overall 1 — 2 a match. */
export const NASSAU_WEIGHTS = [0.5, 0.5, 1] as const;
/** Points as the app shows them: 2½, ¾, 1¼ (halved matches can split a half point). */
export function pointsLabel(n: number): string {
  const whole = Math.floor(n + 1e-9), rest = Math.round((n - whole) * 4) / 4;
  const frac = rest === 0.25 ? "¼" : rest === 0.5 ? "½" : rest === 0.75 ? "¾" : "";
  return `${whole || !frac ? whole : ""}${frac}`;
}
/** A round's point values (owner 2026-12-24): points a match, and the Nassau parts' points (null = not Nassau). */
export interface PointValues { perMatch: number; nassau: readonly [number, number, number] | null }
export function matchPoints(m: { winner: MatchWinner; nassau?: [MatchWinner, MatchWinner, MatchWinner]; result?: string }, nassauRound = false, values?: PointValues): [number, number] {
  const weights = values?.nassau ?? NASSAU_WEIGHTS, per = values?.perMatch ?? 1;
  // A forfeit hands the side that didn't forfeit the match's full value: all of front, back and overall in a Nassau round (owner 2026-12-14).
  if (m.result === "Forfeit" && m.winner !== "halved") { const full = nassauRound ? weights[0] + weights[1] + weights[2] : per; return m.winner === 0 ? [full, 0] : [0, full]; }
  const parts = m.nassau ?? [m.winner];
  return parts.reduce<[number, number]>((p, w, k) => { const v = m.nassau ? weights[k] : per;
    return w === "halved" ? [p[0] + v / 2, p[1] + v / 2] : w === 0 ? [p[0] + v, p[1]] : [p[0], p[1] + v]; }, [0, 0]);
}
