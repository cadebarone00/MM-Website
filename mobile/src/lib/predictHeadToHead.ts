/**
 * Team Head To Head's Points box (owner 2026-12-22): on a points trip every point goes to one team or is split, so a
 * team's points line is a spread line in other words. With `total` points shared and Team A's spread `spread` (always
 * x.5), Team A covers exactly when it gets more than (total - spread) / 2 points. Points come in half points, so:
 *   Team A covers  = Team A "Over aOver"   (aOver = the half point just under that)
 *   Team B covers  = Team B "Over bOver"   = Team A "Under aOver + ½"
 * Buying a points side buys the matching spread side: same pool, same price, settled the same way.
 */
export function pointsLine(total: number, spread: number): { aOver: number; bOver: number } {
  const aOver = Math.floor(((total - spread) / 2) * 2 + 1e-9) / 2;
  return { aOver, bOver: total - aOver - 0.5 };
}

/** 15.5 → "15½", 12 → "12", 0.5 → "½" (owner style: "3½ TODAY"). */
export function halfText(n: number): string {
  const whole = Math.floor(n + 1e-9), half = n - whole > 0.25;
  return half ? `${whole === 0 ? "" : whole}½` : String(whole);
}

/** "-3.5" / "+2.5": a spread as it reads on a button. */
export function spreadText(spread: number): string {
  return spread > 0 ? `+${spread}` : String(spread);
}

/** The spread line whose Team A points line sits nearest the projected points (where the Points box starts). */
export function projectedSpread(spreads: readonly number[], total: number, projectedA: number | undefined, fallback: number): number {
  if (projectedA === undefined || !spreads.length) return fallback;
  return spreads.reduce((best, s) => Math.abs(pointsLine(total, s).aOver + 0.25 - projectedA) < Math.abs(pointsLine(total, best).aOver + 0.25 - projectedA) ? s : best);
}
