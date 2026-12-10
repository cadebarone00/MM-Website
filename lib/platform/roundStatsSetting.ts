/**
 * Stats for one round (owner 2026-12-09): off when the trip's Player Stats is off, or that round is switched off
 * (`roundStats: { "<round>": false }`); otherwise on.
 */
export function roundStatsOn(setup: Record<string, unknown> | null | undefined, round: number): boolean {
  if (!setup) return true;
  if (setup.playerStats === false) return false;
  const per = setup.roundStats as Record<string, unknown> | undefined;
  return per?.[String(round)] !== false;
}
