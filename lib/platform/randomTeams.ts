/**
 * Random teams (owner 2026-12-15): Draw Teams shuffles the players into `teamCount` even teams (sizes differ by at most
 * one). Returns player position → team, the same shape as Manual teams' `teamPicks`.
 */
export function drawTeams(playerCount: number, teamCount: number, random: () => number = Math.random): Record<string, number> {
  const order = Array.from({ length: Math.max(0, playerCount) }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const teams = Math.max(1, teamCount);
  return Object.fromEntries(order.map((player, slot) => [String(player), slot % teams]));
}
