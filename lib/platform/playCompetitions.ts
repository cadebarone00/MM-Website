/** The independent choices in the Play competition builder. */
export type CompetitionSide = "individual" | "partners";
export type CompetitionFormat = "own_ball" | "scramble" | "shamble" | "alternate_shot" | "chapman";
export type CompetitionScoring = "stroke" | "match" | "stableford";
export type PlayCompetition = { side: CompetitionSide; format: CompetitionFormat; scoring: CompetitionScoring };

export const MAX_PLAY_COMPETITIONS = 3;

/**
 * Validate data from an untrusted boundary. This checks the user's scorecard and count requirements; it does not
 * assert that every combination has an implemented scoring engine or that a given player count is supported.
 */
export function validatePlayCompetitions(value: unknown): value is PlayCompetition[] {
  if (!Array.isArray(value) || value.length > MAX_PLAY_COMPETITIONS) return false;
  const sides = ["individual", "partners"];
  const formats = ["own_ball", "scramble", "shamble", "alternate_shot", "chapman"];
  const scoring = ["stroke", "match", "stableford"];
  for (const item of value) {
    if (!item || typeof item !== "object" || !sides.includes(item.side) || !formats.includes(item.format) || !scoring.includes(item.scoring)) return false;
    if (item.side === "individual" && item.format !== "own_ball") return false;
  }
  // Different playing formats can change which shots are hit even when both use one score per player or side.
  return value.every(item => item.format === value[0]?.format);
}
