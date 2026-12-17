import type { TripRoundScoring } from "../tripScoring.ts";
import { ownStrokes } from "./holes.ts";
import { isPressFormat, pressMatchKey, pressPart, pressRun, pressText } from "../tripPress.ts";
import { SHARED_BALL_FORMATS, type MatchResult, type Mode, type PartResult, type RoundRules } from "./types.ts";

const HOLES = 18;

export interface MatchInput {
  rules: RoundRules; index: number; a: string[]; b: string[]; scoring: TripRoundScoring; mode: Mode;
  /** Handicap strokes received per hole per player (own-ball net). null = gross. */
  strokes: Record<string, number[]> | null;
  /** Shared-ball net: each side's strokes per hole from the side's average handicap. */
  sideStrokes?: [number[], number[]] | null;
  startHole?: number;
}

/** One match (or stroke-play pairing): hole by hole in play order, then lead, text, points and projected points. */
export function matchResult(input: MatchInput): MatchResult {
  const { rules, index, a, b, scoring } = input;
  if (isPressFormat(rules.format)) return pressMatchResult(input);
  const shared = SHARED_BALL_FORMATS.has(rules.format);
  const stroke = rules.matchType === "Stroke Play";
  const start = input.startHole && input.startHole >= 1 && input.startHole <= HOLES ? input.startHole : 1;
  const everyone = [...a, ...b];
  const own = input.strokes, sides = input.sideStrokes;
  const net = input.mode === "net" && (shared ? !!sides : !!own && everyone.every(id => !!own[id]));
  const mode: Mode = net ? "net" : "gross";
  const cards = new Map(everyone.map(id => [id, ownStrokes(scoring, id, HOLES)]));

  const sideScore = (ids: string[], side: 0 | 1, hole: number): number | null => {
    const scores = ids.map(id => {
      const s = cards.get(id)![hole - 1];
      return s === null ? null : s - (net && !shared ? own![id][hole - 1] ?? 0 : 0);
    });
    const entered = scores.filter((s): s is number => s !== null);
    const raw = shared
      ? (entered.length && new Set(entered).size === 1 ? entered[0] : null)
      : (entered.length === scores.length ? Math.min(...entered) : null);
    return raw === null ? null : raw - (net && shared ? sides![side][hole - 1] ?? 0 : 0);
  };

  // Per hole in play order. diff > 0 = side a ahead (match play: hole won; stroke play: strokes saved).
  const diffs: { hole: number; diff: number }[] = [];
  let lead = 0;
  for (let n = 1; n <= HOLES; n++) {
    const hole = (start + n - 2) % HOLES + 1;
    const x = sideScore(a, 0, hole), y = sideScore(b, 1, hole);
    if (x === null || y === null) break;
    const diff = stroke ? y - x : x < y ? 1 : x > y ? -1 : 0;
    diffs.push({ hole, diff });
    lead += diff;
    if (!stroke && !rules.nassau && Math.abs(lead) > HOLES - n) break;
  }
  const thru = diffs.length;
  // Ended early, counted as is (Step 5b): every match is over where it stands.
  const finished = !!rules.endedEarly || thru === HOLES || (!stroke && !rules.nassau && thru > 0 && Math.abs(lead) > HOLES - thru);

  const part = (from: number, to: number): PartResult => {
    const inPart = diffs.filter(d => d.hole >= from && d.hole <= to);
    return { lead: inPart.reduce((sum, d) => sum + d.diff, 0), thru: inPart.length, finished: !!rules.endedEarly || inPart.length === to - from + 1 };
  };
  const overall: PartResult = { lead, thru, finished };
  const nassau = rules.nassau && !stroke ? { front: part(1, 9), back: part(10, 18), overall } : null;
  const parts = nassau ? [nassau.front, nassau.back, nassau.overall] : [overall];

  // Nassau points default to the legacy Front ½, Back ½, Overall 1 split unless explicitly configured.
  const values = nassau ? rules.nassauPoints ?? [rules.pointsPerMatch / 2, rules.pointsPerMatch / 2, rules.pointsPerMatch] : [rules.pointsPerMatch];
  const points: [number, number] = [0, 0], projected: [number, number] = [0, 0];
  for (const [k, p] of parts.entries()) {
    const ppm = values[k] ?? rules.pointsPerMatch;
    const share = (l: number): [number, number] => (l > 0 ? [ppm, 0] : l < 0 ? [0, ppm] : [ppm / 2, ppm / 2]);
    const proj = p.thru ? share(p.lead) : ([ppm / 2, ppm / 2] as [number, number]);
    projected[0] += proj[0]; projected[1] += proj[1];
    if (p.finished) { const f = share(p.lead); points[0] += f[0]; points[1] += f[1]; }
  }

  const n = Math.abs(lead);
  let text = "";
  if (thru) {
    if (stroke) text = finished ? (lead === 0 ? "Tied" : `Won by ${n}`) : (lead === 0 ? "All square" : `Leads by ${n}`);
    else text = lead === 0 ? (rules.endedEarly ? "Halved" : "AS") : finished && thru < HOLES && !rules.endedEarly ? `${n}&${HOLES - thru}` : `${n} UP`;
  } else if (rules.endedEarly) text = stroke ? "Tied" : "Halved";
  return { round: rules.round, index, a, b, kind: stroke ? "stroke" : "match", mode, lead, thru, finished, text, nassau, points, projected };
}

/**
 * Balata Press (owner 2026-12-17): press points decide the match, which then pays like any match (win = the points,
 * level = half each). Nassau: front, back and overall each by press points; a press counts for the nine of the hole
 * that settled it. Never ends early. `lead` = press points difference (+ = side a).
 */
function pressMatchResult(input: MatchInput): MatchResult {
  const { rules, index, a, b, scoring } = input;
  const everyone = [...a, ...b];
  const own = input.strokes;
  const net = input.mode === "net" && !!own && everyone.every(id => !!own[id]);
  const gross = Object.fromEntries(everyone.map(id => [id, ownStrokes(scoring, id, HOLES)]));
  const key = pressMatchKey(a, b);
  const run = pressRun({ a, b, gross, strokes: net ? own : null, startHole: input.startHole, decisions: (scoring.press ?? []).filter(d => d.matchKey === key) });

  const whole = pressPart(run, 1, HOLES);
  const asPart = (p: ReturnType<typeof pressPart>): PartResult => ({ lead: p.a - p.b, thru: p.thru, finished: p.finished });
  const overall = asPart(whole);
  const nassau = rules.nassau ? { front: asPart(pressPart(run, 1, 9)), back: asPart(pressPart(run, 10, 18)), overall } : null;
  const parts = nassau ? [nassau.front, nassau.back, nassau.overall] : [overall];
  const values = nassau ? rules.nassauPoints ?? [rules.pointsPerMatch / 2, rules.pointsPerMatch / 2, rules.pointsPerMatch] : [rules.pointsPerMatch];
  const points: [number, number] = [0, 0], projected: [number, number] = [0, 0];
  for (const [k, p] of parts.entries()) {
    const ppm = values[k] ?? rules.pointsPerMatch;
    const share = (l: number): [number, number] => (l > 0 ? [ppm, 0] : l < 0 ? [0, ppm] : [ppm / 2, ppm / 2]);
    const proj = p.thru ? share(p.lead) : ([ppm / 2, ppm / 2] as [number, number]);
    projected[0] += proj[0]; projected[1] += proj[1];
    if (p.finished) { const f = share(p.lead); points[0] += f[0]; points[1] += f[1]; }
  }
  const text = whole.thru ? pressText(whole.a, whole.b) : "";
  return {
    round: rules.round, index, a, b, kind: "match", mode: net ? "net" : "gross", lead: overall.lead, thru: whole.thru, finished: whole.finished, text, nassau, points, projected,
    press: { a: whole.a, b: whole.b, awaiting: run.awaiting },
  };
}
