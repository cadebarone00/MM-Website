/** Scoring for the first Around the World experience. */
export const AROUND_WORLD_ATTEMPTS = 10;
export function aroundWorldResult(made: number): { score: number; medal: string; mastered: boolean } | null {
  if (!Number.isInteger(made) || made < 0 || made > AROUND_WORLD_ATTEMPTS) return null;
  const score = made * 10;
  return { score, medal: score === 100 ? "Balata 100" : score >= 90 ? "Gold" : score >= 75 ? "Silver" : score >= 60 ? "Bronze" : "No medal", mastered: score === 100 };
}
