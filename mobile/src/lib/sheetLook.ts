/**
 * The calm glass slide-up's colors (docs/superpowers/specs/2026-12-23-slide-up-glass-design.md, owner 2026-12-23):
 * a touch lighter at the top fading into the page, a thin ivory top line, a darker backdrop and a brighter grab line,
 * so an open sheet reads as its own layer. Pass the palette in use (useTripColors), so Maroon Masters gets maroon.
 * No Expo imports here, so the tests can load it.
 */
export type SheetPalette = { page: string; raised: string; cream: string };
export type SheetLook = {
  /** Solid top-to-bottom fill (phones without Liquid Glass). */
  gradient: [string, string];
  /** The same fill, partly see-through, laid over the glass. */
  glassGradient: [string, string];
  gradientStops: [number, number];
  topLine: string;
  backdrop: string;
  grabber: string;
  glassTint: string;
};

/** Today's backdrop is 55%; the calm sheet dims the page a little more so the sheet pops. */
export const CALM_BACKDROP_OPACITY = 0.65;

/** "#rrggbb" at `alpha` → "rgba(r,g,b,alpha)" (theme.ts withAlpha; that file needs Expo). Anything else is kept. */
function alpha(hex: string, value: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${value})`;
}

export function sheetLook(palette: SheetPalette): SheetLook {
  return {
    gradient: [palette.raised, palette.page],
    glassGradient: [alpha(palette.raised, 0.85), alpha(palette.page, 0.85)],
    gradientStops: [0, 0.35],
    topLine: alpha(palette.cream, 0.28),
    backdrop: alpha("#000000", CALM_BACKDROP_OPACITY),
    grabber: alpha(palette.cream, 0.55),
    glassTint: alpha(palette.page, 0.6),
  };
}
