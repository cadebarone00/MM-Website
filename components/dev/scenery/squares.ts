/**
 * The course cut into even, slightly overlapping squares for Gemini pictures (owner 2026-12-19).
 * Used by scripts/scenery/exportSquares.ts (saves the photos) and scene.ts (lays the finished pictures back down).
 * Positions are meters from the middle of the course: cx east, cy north. Square 1 is the north-west corner.
 */
export const SQUARE_SIDE = 400;
const OVERLAP = 40; // at least this much shared ground, so neighbors can fade into each other

export type Square = { n: number; cx: number; cy: number };

export function courseSquares(width: number, depth: number): Square[] {
  const along = (size: number) => {
    const count = Math.max(1, Math.ceil((size - OVERLAP) / (SQUARE_SIDE - OVERLAP)));
    const step = count > 1 ? (size - SQUARE_SIDE) / (count - 1) : 0;
    return Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * step);
  };
  return along(depth).reverse().flatMap((cy) => along(width).map((cx) => ({ cx, cy }))).map((s, i) => ({ n: i + 1, ...s }));
}
