import { isBirdieOrBetter, isBogeyOrWorse, isParOrBetter, markerForToPar } from "../../golf/holeResult.ts";
import type { CardSource, StatCard, StatHole, StatNote } from "./types.ts";

/**
 * Every stat for a set of cards. Counts and plain averages only; null = nothing recorded (never 0).
 * The rules, one answer each (spec "Rules"):
 *  - a card counts once it is submitted (cards in progress only when asked);
 *  - a card with a scored hole whose par is unknown is left out and reported, never scored against a made-up par;
 *  - "Birdies" is exactly birdies (`mix.birdies`); eagles are their own number; the two together are "Birdies or Better"
 *    (`birdiesOrBetter`). Labels and meanings live in definitions.ts;
 *  - per-round averages use real 18-hole rounds only (all 18 scored, not a par-3 course); hole stats use every hole;
 *  - a green hit is the ticked box; a fairway hit is "center";
 *  - putts per green hit divides by greens hit only; putts per hole is its own number;
 *  - a birdie streak keeps going through an eagle; only a par or worse ends it.
 */
export interface Stats {
  cards: number;
  /** Real 18-hole rounds: what the per-round averages are based on. */
  eighteens: number;
  scoringAvg: number | null;
  low18: number | null;
  /** Handicap-style 18-hole average: every hole capped at double bogey (par + 2) before adding up. Real 18s with a
   *  hole-by-hole card only. */
  scoringAvgCapped: number | null;
  /** Average total over 9-hole rounds (every hole scored, or a total-only nine). */
  scoringAvg9: number | null;
  /** Holes with a score, their strokes and strokes to par. */
  holes: number; strokes: number; toPar: number;
  /** `mix.birdies` is exactly birdies: the number for anything labelled "Birdies". An eagle is never a birdie. */
  mix: { eagles: number; birdies: number; pars: number; bogeys: number; doubles: number };
  /** Birdies plus eagles or better: always labelled "Birdies or Better". */
  birdiesOrBetter: number;
  parOrBetter: number;
  /** The longest run of holes in a row, inside one card, each no worse than birdie, and how far under par it went.
   *  An eagle keeps it going (birdie, birdie, birdie, eagle, birdie = 5 holes, 6 under). */
  birdieStreak: { holes: number; underPar: number };
  /** The longest run of holes in a row, inside one card (play order), each par or better. A blank hole ends it. */
  parStreak: number;
  /** The longest run of holes in a row, inside one card, with exactly one putt. A hole with no putts ends it. */
  onePuttStreak: number;
  /** One-round bests (owner 2027-01-02, live trip Stats). 18-hole numbers use real 18s only. */
  bests: {
    /** Highest total over real 18s (the low is `low18`). */ high18: number | null;
    /** Lowest strokes on holes numbered 1-9 / 10-18 of an 18-hole card with all nine scored (by hole number). */ front9: number | null; back9: number | null;
    /** Most Birdies or Better on one card. */ birdiesInRound: number | null;
    /** Fewest putts on a real 18 with putts on every hole. */ fewestPutts: number | null;
    /** Most fairways hit (center) / greens hit on one card. */ fairwaysInRound: number | null; greensInRound: number | null;
  };
  putts: { holes: number; total: number;
    /** Putts per Green (PPG, owner 2026-12-30): putts divided by the greens played, which is every hole with putts in. */ perHole: number;
    onePutts: number; threePutts: number;
    /** Average putts over real 18s where every hole has putts; null when there is none. */ perRound: number | null;
    /** Average number of 3-putts (or worse) a round, over the same rounds as `perRound`; null when there is none. */ threePuttsPerRound: number | null;
    /** Average putts on the greens hit; null when no hit green has putts. */ perGreenHit: number | null } | null;
  fairways: { holes: number; hit: number; left: number; right: number } | null;
  greens: { holes: number; hit: number } | null;
  /** Par or better after a missed green. */
  scrambling: { chances: number; made: number } | null;
  /** Bounce back: a birdie or better on the hole right after a bogey or worse (same card). */
  bounceBack: { chances: number; made: number } | null;
  /** Fall off: a bogey or worse on the hole right after a birdie or better (same card). */
  fallOff: { chances: number; made: number } | null;
  /** Per-round averages over the real 18s that have a hole-by-hole card: strokes to par, and birdies or better. */
  perRound: { rounds: number; toPar: number; birdiesOrBetter: number } | null;
  byPar: { par: 3 | 4 | 5; holes: number; strokes: number }[];
  /** Cards this count left out, and why. */
  leftOut: StatNote[];
}

export interface StatsOptions {
  /** Live screens only: also count cards that are not submitted yet. */ includeInProgress?: boolean;
  /** A live round's "Today" (owner 2026-12-07): the round being played stands in for a full round in the per-round
   *  numbers, so they show from the first hole instead of waiting for 18. Never for trip or all-time numbers. */
  roundInProgress?: boolean;
}

type Played = StatHole & { strokes: number; par: number };

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const scored = (card: StatCard) => card.holes.filter((h) => h.strokes !== null);
const cardTotal = (card: StatCard) => card.holes.length ? sum(scored(card).map((h) => h.strokes!)) : card.total ?? null;

/** A real 18: 18 holes all scored and not a par-3 course, or a total-only 18 (owner 2026-12-14). */
export function realEighteen(card: StatCard): boolean {
  if (card.size !== 18) return false;
  if (!card.holes.length) return card.total != null;
  const played = scored(card);
  return played.length === 18 && !played.every((h) => h.par === 3);
}

/** Whether a card counts: submitted (or in progress when asked), and no scored hole without a par. The one rule. */
export function countable(card: StatCard, options: StatsOptions = {}): true | false | "no-pars" {
  if (!card.submitted && !options.includeInProgress) return false;
  return scored(card).some((h) => h.par === null) ? "no-pars" : true;
}

export function statsFor(cards: StatCard[], options: StatsOptions = {}): Stats {
  const leftOut: StatNote[] = [];
  const counted = cards.filter((card) => {
    const answer = countable(card, options);
    if (answer === "no-pars") leftOut.push({ card: card.id, who: card.who, hole: null, rule: "no-pars", detail: "the round has no pars" });
    return answer === true;
  });
  const holes = counted.flatMap((card) => scored(card) as Played[]);
  const eighteens = counted.filter(options.roundInProgress ? (card) => scored(card).length > 0 : realEighteen);
  const totals = eighteens.map((card) => cardTotal(card)!);
  const carded = eighteens.filter((card) => card.holes.length > 0);
  const nines = counted.filter((card) => card.size === 9 && (card.holes.length ? scored(card).length === 9 : card.total != null));

  // Hole after hole, inside one card: what followed a bad hole, and what followed a good one.
  const follow = { bounceChances: 0, bounced: 0, fallChances: 0, fell: 0 };
  for (const card of counted) {
    const played = scored(card) as Played[];
    played.forEach((h, i) => {
      const next = played[i + 1];
      if (!next) return;
      if (isBogeyOrWorse(h.strokes - h.par)) { follow.bounceChances++; if (isBirdieOrBetter(next.strokes - next.par)) follow.bounced++; }
      if (isBirdieOrBetter(h.strokes - h.par)) { follow.fallChances++; if (isBogeyOrWorse(next.strokes - next.par)) follow.fell++; }
    });
  }

  const mix = { eagles: 0, birdies: 0, pars: 0, bogeys: 0, doubles: 0 };
  const bucket = { eagle: "eagles", birdie: "birdies", par: "pars", bogey: "bogeys", "double-or-worse": "doubles" } as const;
  for (const h of holes) mix[bucket[markerForToPar(h.strokes - h.par)]]++;

  let birdieStreak = { holes: 0, underPar: 0 };
  for (const card of counted) {
    let run = { holes: 0, underPar: 0 };
    for (const h of card.holes) {
      const under = h.strokes !== null && h.par !== null && isBirdieOrBetter(h.strokes - h.par) ? h.par - h.strokes : 0;
      run = under ? { holes: run.holes + 1, underPar: run.underPar + under } : { holes: 0, underPar: 0 };
      if (run.holes > birdieStreak.holes || (run.holes === birdieStreak.holes && run.underPar > birdieStreak.underPar)) birdieStreak = run;
    }
  }

  /** The longest run inside one card of holes that pass `ok` (a blank hole never passes). */
  const longestRun = (ok: (h: StatHole) => boolean) => {
    let best = 0;
    for (const card of counted) { let run = 0; for (const h of card.holes) { run = ok(h) ? run + 1 : 0; best = Math.max(best, run); } }
    return best;
  };
  const parStreak = longestRun((h) => h.strokes !== null && h.par !== null && isParOrBetter(h.strokes - h.par));
  const onePuttStreak = longestRun((h) => h.strokes !== null && h.putts === 1);
  const most = (values: number[]) => values.length ? Math.max(...values) : null;
  const least = (values: number[]) => values.length ? Math.min(...values) : null;
  const nine = (from: number) => least(counted.flatMap((card) => {
    if (card.size !== 18) return [];
    const these = scored(card).filter((h) => h.n >= from && h.n < from + 9);
    return these.length === 9 ? [sum(these.map((h) => h.strokes!))] : [];
  }));
  const withHoles = counted.filter((card) => scored(card).length > 0);
  const bests = {
    high18: most(totals),
    front9: nine(1), back9: nine(10),
    birdiesInRound: most(withHoles.map((card) => (scored(card) as Played[]).filter((h) => isBirdieOrBetter(h.strokes - h.par)).length)),
    fewestPutts: least(carded.filter((card) => realEighteen(card) && scored(card).every((h) => h.putts !== null)).map((card) => sum(scored(card).map((h) => h.putts!)))),
    fairwaysInRound: most(withHoles.filter((card) => card.holes.some((h) => h.fairway !== null)).map((card) => card.holes.filter((h) => h.strokes !== null && h.fairway === "center").length)),
    greensInRound: most(withHoles.filter((card) => card.holes.some((h) => h.gir !== null)).map((card) => card.holes.filter((h) => h.strokes !== null && h.gir === true).length)),
  };

  const putted = holes.filter((h) => h.putts !== null);
  const puttRounds = carded.filter((card) => scored(card).every((h) => h.putts !== null));
  const threePuttRounds = options.roundInProgress ? carded.filter((card) => card.holes.some((h) => h.putts !== null)) : puttRounds;
  const puttedGreens = putted.filter((h) => h.gir === true);
  const driven = holes.filter((h) => h.fairway !== null);
  const approached = holes.filter((h) => h.gir !== null);
  const missed = approached.filter((h) => h.gir === false);

  return {
    cards: counted.length,
    eighteens: eighteens.length,
    scoringAvg: totals.length ? sum(totals) / totals.length : null,
    low18: totals.length ? Math.min(...totals) : null,
    scoringAvgCapped: carded.length ? sum(carded.map((card) => sum((scored(card) as Played[]).map((h) => Math.min(h.strokes, h.par + 2))))) / carded.length : null,
    scoringAvg9: nines.length ? sum(nines.map((card) => cardTotal(card)!)) / nines.length : null,
    holes: holes.length, strokes: sum(holes.map((h) => h.strokes)), toPar: sum(holes.map((h) => h.strokes - h.par)),
    mix,
    birdiesOrBetter: holes.filter((h) => isBirdieOrBetter(h.strokes - h.par)).length,
    parOrBetter: holes.filter((h) => isParOrBetter(h.strokes - h.par)).length,
    birdieStreak, parStreak, onePuttStreak, bests,
    putts: putted.length ? {
      holes: putted.length, total: sum(putted.map((h) => h.putts!)), perHole: sum(putted.map((h) => h.putts!)) / putted.length,
      onePutts: putted.filter((h) => h.putts === 1).length, threePutts: putted.filter((h) => h.putts! >= 3).length,
      perRound: puttRounds.length ? sum(puttRounds.map((card) => sum(scored(card).map((h) => h.putts!)))) / puttRounds.length : null,
      threePuttsPerRound: threePuttRounds.length ? sum(threePuttRounds.map((card) => card.holes.filter((h) => (h.putts ?? 0) >= 3).length)) / threePuttRounds.length : null,
      perGreenHit: puttedGreens.length ? sum(puttedGreens.map((h) => h.putts!)) / puttedGreens.length : null,
    } : null,
    fairways: driven.length ? { holes: driven.length, hit: driven.filter((h) => h.fairway === "center").length,
      left: driven.filter((h) => h.fairway === "left").length, right: driven.filter((h) => h.fairway === "right").length } : null,
    greens: approached.length ? { holes: approached.length, hit: approached.filter((h) => h.gir).length } : null,
    scrambling: missed.length ? { chances: missed.length, made: missed.filter((h) => isParOrBetter(h.strokes - h.par)).length } : null,
    bounceBack: follow.bounceChances ? { chances: follow.bounceChances, made: follow.bounced } : null,
    fallOff: follow.fallChances ? { chances: follow.fallChances, made: follow.fell } : null,
    perRound: carded.length ? { rounds: carded.length,
      toPar: sum(carded.map((card) => sum((scored(card) as Played[]).map((h) => h.strokes - h.par)))) / carded.length,
      birdiesOrBetter: sum(carded.map((card) => (scored(card) as Played[]).filter((h) => isBirdieOrBetter(h.strokes - h.par)).length)) / carded.length } : null,
    byPar: ([3, 4, 5] as const).flatMap((par) => { const these = holes.filter((h) => h.par === par); return these.length ? [{ par, holes: these.length, strokes: sum(these.map((h) => h.strokes)) }] : []; }),
    leftOut,
  };
}

/**
 * Scope is only which cards go in: one round, one day, one trip, one player or everything, then the same counter.
 * A filter left out means "any".
 */
export function pickCards(cards: StatCard[], want: { who?: string; trip?: string; round?: number; date?: string; source?: CardSource }): StatCard[] {
  return cards.filter((card) => (want.who === undefined || card.who === want.who) && (want.trip === undefined || card.trip === want.trip)
    && (want.round === undefined || card.round === want.round) && (want.date === undefined || card.date === want.date)
    && (want.source === undefined || card.source === want.source));
}

/** The one way a share is turned into a whole percent (null when there is nothing to divide by). */
export const wholePercent = (hit: number, of: number): number | null => of ? Math.round((hit / of) * 100) : null;
/** The one way an average is rounded for show (one decimal). */
export const oneDecimal = (value: number | null): number | null => value === null ? null : Math.round(value * 10) / 10;
