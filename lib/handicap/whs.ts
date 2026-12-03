// lib/handicap/whs.ts
/**
 * USGA World Handicap System math: differential per round, and Handicap
 * Index as the (adjusted) average of the best differentials from a player's
 * most recent rounds, using the real WHS Rule 5.2a "rounds used" table.
 * Deliberately excludes the Playing Conditions Calculation (PCC) and the
 * official soft-cap/hard-cap rules that limit how fast a real GHIN index
 * can rise — see the design spec's "Out of scope". Everything else here
 * matches the real table, except (owner 2026-12-02) an index starts after
 * 1 round instead of 3: 1 or 2 rounds use the 3-round row (lowest 1, −2.0),
 * so the index doesn't jump when the 3rd round arrives. No adjustment is
 * ever positive.
 */

interface RoundsUsedRow {
  use: number;
  adjustment: number;
}

// Index 0 = 1 round, index 19 = 20 rounds. Real WHS Rule 5.2a table from
// 3 rounds on; 1 and 2 rounds (owner 2026-12-02) reuse the 3-round row.
const ROUNDS_USED_TABLE: RoundsUsedRow[] = [
  { use: 1, adjustment: -2.0 }, // 1 round
  { use: 1, adjustment: -2.0 }, // 2
  { use: 1, adjustment: -2.0 }, // 3 rounds
  { use: 1, adjustment: -1.0 }, // 4
  { use: 1, adjustment: 0 },    // 5
  { use: 2, adjustment: -1.0 }, // 6
  { use: 2, adjustment: 0 },    // 7
  { use: 2, adjustment: 0 },    // 8
  { use: 3, adjustment: 0 },    // 9
  { use: 3, adjustment: 0 },    // 10
  { use: 3, adjustment: 0 },    // 11
  { use: 4, adjustment: 0 },    // 12
  { use: 4, adjustment: 0 },    // 13
  { use: 4, adjustment: 0 },    // 14
  { use: 5, adjustment: 0 },    // 15
  { use: 5, adjustment: 0 },    // 16
  { use: 6, adjustment: 0 },    // 17
  { use: 6, adjustment: 0 },    // 18
  { use: 7, adjustment: 0 },    // 19
  { use: 8, adjustment: 0 },    // 20
];

const MIN_ROUNDS_FOR_INDEX = 1;

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function calculateDifferential(totalScore: number, rating: number, slope: number): number {
  return round1(((totalScore - rating) * 113) / slope);
}

/**
 * `differentials` must already be limited by the caller to the rounds that
 * should count (most recent ones) — this function only knows counts and
 * values, never dates. Returns [] with no rounds. Any entries past
 * 20 are dropped defensively.
 */
export function contributingDifferentialIndexes(differentials: number[]): number[] {
  if (differentials.length < MIN_ROUNDS_FOR_INDEX) return [];
  const considered = differentials.slice(0, 20);
  return considered.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value)
    .slice(0, ROUNDS_USED_TABLE[considered.length - MIN_ROUNDS_FOR_INDEX].use).map((entry) => entry.index);
}

export function calculateHandicapIndex(differentials: number[]): number | null {
  if (differentials.length < MIN_ROUNDS_FOR_INDEX) return null;
  const considered = differentials.slice(0, 20);
  const row = ROUNDS_USED_TABLE[considered.length - MIN_ROUNDS_FOR_INDEX];
  const lowest = contributingDifferentialIndexes(considered).map((index) => considered[index]);
  const average = lowest.reduce((sum, d) => sum + d, 0) / lowest.length;
  return round1(average + row.adjustment);
}

/**
 * `differentialsChronological` must be ALL of a player's differentials,
 * oldest first. Replays what the Handicap Index would have been after each
 * round (using only that round and the ones before it, capped at the most
 * recent 20 as of that point) and returns the lowest index ever reached.
 * Returns null until the player has logged a round.
 */
export function calculateLowIndex(differentialsChronological: number[]): number | null {
  let low: number | null = null;
  for (let i = 0; i < differentialsChronological.length; i++) {
    const windowStart = Math.max(0, i + 1 - 20);
    const asOfThisRound = differentialsChronological.slice(windowStart, i + 1);
    const index = calculateHandicapIndex(asOfThisRound);
    if (index !== null && (low === null || index < low)) low = index;
  }
  return low;
}
