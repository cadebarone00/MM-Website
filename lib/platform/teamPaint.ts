import { TEAM_COLORS, teamColor } from "./teamColors.ts";

/**
 * Shared by the app and the server (moved from mobile/src/components/trips for the Live Activity, 2026-11-29).
 * Each team's colors on the Golf tab (website GolfTripHome teamColorVars): the organizer's Team Color (Settings →
 * Competition), else a color the team is named after, else Maroon (Team A) and White (Team B). Left = Team A, right = Team B.
 * - glow / onDark: the corner glow, win % and bar.
 * - base / text: filled team color and the lettering on it: match sheet status, lead chips, win chart.
 */
export type TeamPaint = { glow: string; onDark: string; base: string; text: string };
/** Only if the palette ever loses Maroon or White. */
const DEFAULT_PAINT: [TeamPaint, TeamPaint] = [
  { glow: "#dcc495", onDark: "#dcc495", base: "#7a1f2b", text: "#ffffff" },
  { glow: "#e89a9a", onDark: "#e89a9a", base: "#f3ece0", text: "#2a0d16" },
];

/** "Maroon", "Team White", "The Navy" → that palette color's id; any other name → null. */
const colorNamed = (name: unknown) => typeof name === "string" ? TEAM_COLORS.find((c) => c.name.toLowerCase() === name.trim().toLowerCase().replace(/^(the|team)\s+/, ""))?.id ?? null : null;

export function teamPaint(setup?: Record<string, unknown>): [TeamPaint, TeamPaint] {
  const ids: unknown[] = Array.isArray(setup?.teamColors) ? setup.teamColors : [];
  const names: unknown[] = Array.isArray(setup?.teamNames) ? setup.teamNames : [];
  return DEFAULT_PAINT.map((fallback, index) => {
    // A picked color first; else a team named after a color wears it (owner 2026-12-24: "Maroon" showed white).
    // Nothing picked and no color name: Maroon and White, the same two Settings and the import show as picked (owner 2026-12-24).
    const color = teamColor(typeof ids[index] === "string" && teamColor(ids[index]) ? ids[index] : colorNamed(names[index]) ?? (index === 0 ? "maroon" : "white"));
    return color ? { glow: color.id === "maroon" ? "#b13b50" : color.onDark, onDark: color.onDark, base: color.base, text: color.text } : fallback;
  }) as [TeamPaint, TeamPaint];
}

/** The website's glow strength: the team color at 65%, fading to nothing. */
export const glowOf = (hex: string) => `${hex}A6`;
