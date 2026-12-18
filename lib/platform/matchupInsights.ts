import type { ProfileHistoryRound } from "./playerRoundsRows";
import { roundStats, type RoundStats } from "../profile/roundStats";
import { sameCourse, type CourseKey } from "./predictModel";

/**
 * Matchup Stats (project_specs.md "Matchup Stats: full page with tabs", owner 2026-12-17): the plain facts behind each
 * tab. Course, Form and Team Fit come from a player's saved rounds; edges compare the stat rows side by side.
 */

export type PlayStyle = "Birdie maker" | "Steady" | "Scrambler" | "Fairway finder" | "Grinder";
export interface PlayerInsight {
  /** 18-hole average at this round's course, and how many rounds it's from (0 = first time there). */
  courseAverage: number | null; courseRounds: number;
  /** 18-hole average on this trip so far. */
  tripAverage: number | null; tripRounds: number;
  /** Last 5 18-hole rounds vs all of them (null until there are 5). */
  recentAverage: number | null; overallAverage: number | null;
  style: PlayStyle | null;
  /** Form tab (owner 2026-12-17): see formInsight. */
  form: FormInsight;
}

/**
 * Form tab extras (owner 2026-12-17), from 18-hole rounds, newest first:
 * lastFive = last 5 scores; consistency = how far apart the last 10 scores usually are (spread under 3 = Steady,
 * 5+ = Streaky, between = Normal; needs 5 rounds); blowUps = double bogeys or worse per round over the last 5 rounds
 * with hole scores; lastPlayed = date of the newest round of any length; bestRecent = lowest of the last 10.
 */
export interface FormInsight {
  lastFive: number[]; consistency: "Steady" | "Normal" | "Streaky" | null; blowUps: number | null;
  lastPlayed: string | null; bestRecent: number | null;
}

export function formInsight(rounds: ProfileHistoryRound[]): FormInsight {
  const newest = [...rounds].sort((a, b) => b.datePlayed.localeCompare(a.datePlayed));
  const full = newest.filter((r) => r.holesPlayed === 18);
  const ten = full.slice(0, 10).map((r) => r.total);
  let consistency: FormInsight["consistency"] = null;
  if (ten.length >= 5) {
    const mean = ten.reduce((a, b) => a + b, 0) / ten.length;
    const spread = Math.sqrt(ten.reduce((a, b) => a + (b - mean) ** 2, 0) / ten.length);
    consistency = spread < 3 ? "Steady" : spread >= 5 ? "Streaky" : "Normal";
  }
  const carded = full.filter((r) => r.holes.length >= 18).slice(0, 5);
  const blowUps = carded.length ? Math.round((carded.reduce((a, r) => a + r.holes.filter((h) => h.strokes - h.par >= 2).length, 0) / carded.length) * 10) / 10 : null;
  return { lastFive: full.slice(0, 5).map((r) => r.total), consistency, blowUps, lastPlayed: newest[0]?.datePlayed ?? null, bestRecent: ten.length ? Math.min(...ten) : null };
}

/** "Today", "3d", "5w", "4mo", "2y" since a YYYY-MM-DD date. */
export function sinceText(date: string | null, today = new Date()): string | null {
  if (!date) return null;
  const then = Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.max(0, Math.round((now - then) / 86400000));
  return days === 0 ? "Today" : days < 14 ? `${days}d` : days < 60 ? `${Math.round(days / 7)}w` : days < 730 ? `${Math.round(days / 30)}mo` : `${Math.round(days / 365)}y`;
}

const average = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

export function playerInsight(rounds: ProfileHistoryRound[], course: CourseKey | null, tripId: string): PlayerInsight {
  const full = rounds.filter((r) => r.holesPlayed === 18).sort((a, b) => b.datePlayed.localeCompare(a.datePlayed));
  const at = full.filter((r) => sameCourse(r, course)), trip = full.filter((r) => r.tripId === tripId);
  const enough = full.length >= 5;
  return {
    courseAverage: average(at.map((r) => r.total)), courseRounds: at.length,
    tripAverage: average(trip.map((r) => r.total)), tripRounds: trip.length,
    recentAverage: enough ? average(full.slice(0, 5).map((r) => r.total)) : null, overallAverage: enough ? average(full.map((r) => r.total)) : null,
    style: playStyle(roundStats(rounds)),
    form: formInsight(rounds),
  };
}

/** One word for how someone scores, from their hole-by-hole cards (per 18 holes). */
export function playStyle(stats: RoundStats | null): PlayStyle | null {
  const s = stats?.scoring;
  if (!s || s.holes < 18) return null;
  if (s.birdies >= 2) return "Birdie maker";
  if (s.doubles <= 1.5) return "Steady";
  if ((stats?.scrambling?.pct ?? 0) >= 35) return "Scrambler";
  if ((stats?.driving?.fairwayPct ?? 0) >= 55) return "Fairway finder";
  return "Grinder";
}

/** How two partners' styles cover each other in a best-ball pair. */
export function teamFit(a: PlayStyle | null, b: PlayStyle | null): { label: string; good: boolean } | null {
  if (!a || !b) return null;
  const set = new Set([a, b]);
  if (set.has("Birdie maker") && (set.has("Steady") || set.has("Grinder") || set.has("Scrambler"))) return { label: "Best fit", good: true };
  if (a !== b) return { label: "Good cover", good: true };
  return { label: "Same style", good: false };
}

/** Holes of each par, and the par types this course has more of than a usual 4 / 10 / 4 layout. */
export function courseLayout(par: number[]): { counts: Record<3 | 4 | 5, number>; heavy: (3 | 4 | 5)[] } {
  const counts = { 3: 0, 4: 0, 5: 0 } as Record<3 | 4 | 5, number>;
  for (const p of par) if (p === 3 || p === 4 || p === 5) counts[p]++;
  const usual = { 3: 4, 4: 10, 5: 4 } as const;
  return { counts, heavy: ([3, 4, 5] as const).filter((p) => counts[p] > usual[p]) };
}

export type StatUnit = "pct" | "toPar" | "num";
export interface EdgeRow { id: string; label: string; unit: StatUnit; higher: boolean; values: (number | null)[] }
/** The smallest gap that really matters, per stat. Smaller gaps are near-ties. */
export const EDGE_GAP: Record<string, number> = {
  handicap: 2, average: 2, scoring: 1.5, par3: 0.15, par4: 0.15, par5: 0.15, bounceBack: 5, fallOff: 5, fairways: 5, gir: 5,
  putts: 1, threePutts: 0.3, scrambling: 5, birdies: 0.5, parOrBetter: 5,
};

export interface Edge { side: 0 | 1 | null; gap: number; real: boolean; /** Bar length, 0 to 1. */ size: number }
/** Which side leads a row: for pairs each side counts its better player. `sides`: each column's side. */
export function rowEdge(row: EdgeRow, sides: (0 | 1)[]): Edge {
  const best = (side: 0 | 1) => {
    const xs = row.values.filter((v, i): v is number => v !== null && sides[i] === side);
    return xs.length ? (row.higher ? Math.max(...xs) : Math.min(...xs)) : null;
  };
  const a = best(0), b = best(1);
  if (a === null || b === null || a === b) return { side: null, gap: 0, real: false, size: 0 };
  const gap = Math.abs(a - b), step = EDGE_GAP[row.id] ?? 1;
  return { side: (row.higher ? a > b : a < b) ? 0 : 1, gap, real: gap >= step, size: Math.min(1, gap / (step * 3)) };
}

/** A stat value as the table shows it. */
export function statText(unit: StatUnit, n: number): string {
  if (unit === "pct") return `${Math.round(n)}%`;
  if (unit === "toPar") return n > 0 ? `+${n.toFixed(1)}` : n === 0 ? "E" : n.toFixed(1);
  return n.toFixed(1);
}
/** The gap between the two sides, signed for the side that leads ("+12%", "+0.8"). */
export const gapText = (unit: StatUnit, gap: number) => `+${unit === "pct" ? `${Math.round(gap)}%` : gap.toFixed(1)}`;

export interface TopEdge { side: 0 | 1; label: string; lead: string; trail: string; gap: string }
/** Overview: stats won by each side (and even), and the three biggest real edges with both sides' numbers. */
export function edgeSummary(rows: EdgeRow[], sides: (0 | 1)[]): { wins: [number, number]; even: number; top: TopEdge[] } {
  const wins: [number, number] = [0, 0];
  let even = 0;
  const real: (TopEdge & { weight: number })[] = [];
  for (const row of rows) {
    const e = rowEdge(row, sides);
    if (e.side === null) { if (([0, 1] as const).every((side) => row.values.some((v, i) => v !== null && sides[i] === side))) even++; continue; }
    wins[e.side]++;
    if (!e.real) continue;
    const best = (side: 0 | 1) => { const xs = row.values.filter((v, i): v is number => v !== null && sides[i] === side); return row.higher ? Math.max(...xs) : Math.min(...xs); };
    real.push({ side: e.side, label: row.label, lead: statText(row.unit, best(e.side)), trail: statText(row.unit, best(e.side === 0 ? 1 : 0)), gap: gapText(row.unit, e.gap),
      weight: e.gap / (EDGE_GAP[row.id] ?? 1) });
  }
  return { wins, even, top: real.sort((x, y) => y.weight - x.weight).slice(0, 3).map(({ weight: _w, ...t }) => t) };
}
