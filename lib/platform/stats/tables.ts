import { isBirdieOrBetter, isBogeyOrWorse } from "../../golf/holeResult.ts";
import { countable, type StatsOptions } from "./count.ts";
import type { StatCard } from "./types.ts";

/**
 * The trip's holes and 3-hole stretches, course by course (owner 2027-01-02, live trip Stats: tap Hardest hole and see
 * every hole). Counts and plain averages only; views sort and round. Same counting rule as `statsFor` (`countable`);
 * a card with no `course` is left out.
 */
export interface HoleRow { course: string; hole: number; par: number; plays: number; avgToPar: number;
  /** Birdies or Better. */ birdies: number; /** Bogey or worse. */ bogeys: number }
export interface StretchRow { course: string; from: number; to: number; plays: number; avgToPar: number }

const counted = (cards: StatCard[], options: StatsOptions) => cards.filter((card) => card.course !== undefined && countable(card, options) === true);
const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

export function holeTable(cards: StatCard[], options: StatsOptions = {}): HoleRow[] {
  const map = new Map<string, { course: string; hole: number; par: number; toPar: number[] }>();
  for (const card of counted(cards, options)) for (const h of card.holes) {
    if (h.strokes === null || h.par === null) continue;
    const key = `${card.course}#${h.n}`;
    const entry = map.get(key) ?? { course: card.course!, hole: h.n, par: h.par, toPar: [] };
    entry.toPar.push(h.strokes - h.par);
    map.set(key, entry);
  }
  return [...map.values()].map((e) => ({ course: e.course, hole: e.hole, par: e.par, plays: e.toPar.length, avgToPar: average(e.toPar),
    birdies: e.toPar.filter(isBirdieOrBetter).length, bogeys: e.toPar.filter(isBogeyOrWorse).length }));
}

export function stretchTable(cards: StatCard[], options: StatsOptions = {}): StretchRow[] {
  const map = new Map<string, { course: string; from: number; sums: number[] }>();
  for (const card of counted(cards, options)) {
    const byNumber = new Map(card.holes.filter((h) => h.strokes !== null && h.par !== null).map((h) => [h.n, h.strokes! - h.par!]));
    for (const [n, a] of byNumber) {
      const b = byNumber.get(n + 1), c = byNumber.get(n + 2);
      if (b === undefined || c === undefined) continue;
      const key = `${card.course}#${n}`;
      const entry = map.get(key) ?? { course: card.course!, from: n, sums: [] };
      entry.sums.push(a + b + c);
      map.set(key, entry);
    }
  }
  return [...map.values()].map((e) => ({ course: e.course, from: e.from, to: e.from + 2, plays: e.sums.length, avgToPar: average(e.sums) }));
}
