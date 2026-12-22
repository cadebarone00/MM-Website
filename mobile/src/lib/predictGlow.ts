/**
 * Predict green glow (owner 2026-12-21, docs/superpowers/specs/2026-12-21-predict-green-glow-design.md): the glow color
 * behind Predict's boxes and slide-ups, the chart's gold line, and the volume bars under the candles.
 */

/** Balata green; Maroon Masters (the trip mod) glows maroon. */
export function glowColor(mod: boolean): string {
  return mod ? "#7a1f2b" : "#2f7a57";
}

/**
 * The chart's gold line: Balata gold in the green app (colors.gold), the maroon gold on Maroon Masters
 * (maroonMastersColors.gold). Same values as lib/theme.ts, typed here so the node tests don't load expo.
 */
export function goldLine(mod: boolean): string {
  return mod ? "#c9a86e" : "#e2d795";
}

/** The Maroon Masters gold line (kept for older callers; use goldLine(mod)). */
export const GOLD_LINE = goldLine(true);

/** Volume bar colors: the candle closed up, down, or flat. */
export const VOL_UP = "#7fd39a";
export const VOL_DOWN = "#ff9a9a";
export const VOL_FLAT = "rgba(255,255,255,0.4)";

/**
 * One candle's volume bar: its height as a share of the tallest bar in view (coins bet), colored by the candle's move.
 * No bets (or nothing to compare to) = no bar.
 */
export function volumeBar(bar: { o: number; c: number; v: number }, topV: number): { share: number; color: string } | null {
  if (!(bar.v > 0) || !(topV > 0)) return null;
  const share = Math.min(1, Math.max(0, bar.v / topV));
  const color = Math.abs(bar.c - bar.o) < 0.0005 ? VOL_FLAT : bar.c > bar.o ? VOL_UP : VOL_DOWN;
  return { share, color };
}
