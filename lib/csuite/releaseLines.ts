/** QC "release notes accurate": the latest build's player-facing lines, and how many an owner ticked as confirmed shipped. */
export function releaseLinesFrom(changes: { sha: string; player: boolean }[], confirmedShas: string[]): { total: number; confirmed: number } {
  const player = changes.filter((c) => c.player).map((c) => c.sha);
  const confirmed = new Set(confirmedShas);
  return { total: player.length, confirmed: player.filter((sha) => confirmed.has(sha)).length };
}
