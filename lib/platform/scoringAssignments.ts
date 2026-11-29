/** An attester records the strokes of one other player; each golfer has exactly one attester. */
export type ScoringAssignment = { playerId: string; attesterId: string };
export type AssignmentResult = { ok: true; assignments: ScoringAssignment[] } | { ok: false; reason: "too_few" | "duplicate_player" | "invalid_assignment" };

/** Automatic in-group rotation. A single player needs attestation disabled or another assigned player. */
export function automaticScoringAssignments(players: readonly string[]): AssignmentResult {
  if (players.length < 2) return { ok: false, reason: "too_few" };
  if (players.some(id => !id) || new Set(players).size !== players.length) return { ok: false, reason: "duplicate_player" };
  return { ok: true, assignments: players.map((playerId, index) => ({ playerId, attesterId: players[(index + players.length - 1) % players.length] })) };
}

/** Organizer edits must remain a complete one-to-one assignment and never allow self-attestation. */
export function validateScoringAssignments(players: readonly string[], assignments: readonly ScoringAssignment[]): AssignmentResult {
  if (players.length < 2) return { ok: false, reason: "too_few" };
  const roster = new Set(players);
  if (players.some(id => !id) || roster.size !== players.length) return { ok: false, reason: "duplicate_player" };
  if (assignments.length !== players.length) return { ok: false, reason: "invalid_assignment" };
  const scored = new Set<string>(), attesters = new Set<string>();
  for (const { playerId, attesterId } of assignments) {
    if (!roster.has(playerId) || !roster.has(attesterId) || playerId === attesterId || scored.has(playerId) || attesters.has(attesterId)) return { ok: false, reason: "invalid_assignment" };
    scored.add(playerId); attesters.add(attesterId);
  }
  return { ok: true, assignments: assignments.map(assignment => ({ ...assignment })) };
}
