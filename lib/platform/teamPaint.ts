import { teamColor } from "./teamColors.ts";

/**
 * Shared by the app and the server (moved from mobile/src/components/trips for the Live Activity, 2026-11-29).
 * Each team's colors on the Golf tab (website GolfTripHome teamColorVars): the organizer's Team Color (Settings →
 * Competition), else the defaults. Left = Team A, right = Team B.
 * - glow / onDark: the corner glow, win % and bar (defaults gold / rose).
 * - base / text: filled team color and the lettering on it — match sheet status, lead chips, win chart (defaults maroon / cream).
 */
export type TeamPaint = { glow: string; onDark: string; base: string; text: string };
const DEFAULT_PAINT: [TeamPaint, TeamPaint] = [
  { glow: "#dcc495", onDark: "#dcc495", base: "#7a1f2b", text: "#ffffff" },
  { glow: "#e89a9a", onDark: "#e89a9a", base: "#f3ece0", text: "#2a0d16" },
];

export function teamPaint(setup?: Record<string, unknown>): [TeamPaint, TeamPaint] {
  const ids: unknown[] = Array.isArray(setup?.teamColors) ? setup.teamColors : [];
  return DEFAULT_PAINT.map((fallback, index) => {
    const color = teamColor(typeof ids[index] === "string" ? ids[index] : null);
    return color ? { glow: color.id === "maroon" ? "#b13b50" : color.onDark, onDark: color.onDark, base: color.base, text: color.text } : fallback;
  }) as [TeamPaint, TeamPaint];
}

/** The website's glow strength: the team color at 65%, fading to nothing. */
export const glowOf = (hex: string) => `${hex}A6`;
