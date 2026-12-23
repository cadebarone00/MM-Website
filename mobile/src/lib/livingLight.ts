/**
 * Living light (owner 2026-12-21, docs/superpowers/specs/2026-12-21-living-light-design.md): soft gold, ivory and green
 * lights drifting behind the top of Golf Trips, Tourneys and Leagues. Pure math: each light's slow looping path, sampled
 * every half second so one native-driver clock (0 → 1 over LOOP_SECONDS) can move them with `interpolate`, and how bright
 * a gold edge at a given spot is as the lights pass (Create / Join).
 */

/** One full loop of every path: 7 minutes (2026-12-23, so the glow field never visibly repeats). Every period below divides it, so the loop has no seam. */
export const LOOP_SECONDS = 420;
/** One sample every half second, both ends included. */
export const SAMPLES = LOOP_SECONDS * 2 + 1;
/** Paths are designed on a 320pt-wide screen and scaled to the real width. */
const DESIGN_WIDTH = 320;
/** How far (design points) a light reaches an edge. */
const GLINT_REACH = 170;

export type LightSpec = {
  key: "gold" | "ivory" | "green"; color: string; opacity: number;
  /** Size of the light (design points). */
  w: number; h: number;
  /** Middle of its path, how far it swings, the seconds per swing across and down, and where in the swing it starts. */
  cx: number; cy: number; ax: number; ay: number; px: number; py: number; phase: number;
};

// Gold = colors.gold, ivory = colors.cream (typed here so this file stays plain math with no app imports).
export const LIGHTS: LightSpec[] = [
  { key: "gold", color: "#c9a86e", opacity: 0.55, w: 260, h: 200, cx: 150, cy: 90, ax: 150, ay: 70, px: 14, py: 21, phase: 0 },
  { key: "ivory", color: "#fbf8f1", opacity: 0.35, w: 240, h: 180, cx: 190, cy: 120, ax: 150, ay: 80, px: 12, py: 28, phase: 2.1 },
  { key: "green", color: "#2f7a57", opacity: 0.6, w: 220, h: 200, cx: 160, cy: 160, ax: 90, ay: 60, px: 21, py: 12, phase: 4 },
];

/** Which lights make a gold edge glint, and how strongly. */
const EDGE_LIGHTS: { key: LightSpec["key"]; weight: number }[] = [{ key: "gold", weight: 1 }, { key: "ivory", weight: 0.85 }];

/** Where a light's middle is, `seconds` into the loop, on a screen `width` points wide. */
export function lightCenter(light: LightSpec, seconds: number, width: number): { x: number; y: number } {
  const k = width / DESIGN_WIDTH;
  const x = light.cx + light.ax * Math.sin((2 * Math.PI * seconds) / light.px + light.phase);
  const y = light.cy + light.ay * Math.sin((2 * Math.PI * seconds) / light.py + light.phase * 1.7);
  return { x: x * k, y: y * k };
}

/** The clock values (0 → 1) the samples sit at. */
export function sampleInput(): number[] {
  return Array.from({ length: SAMPLES }, (_, i) => i / (SAMPLES - 1));
}

const secondsAt = (i: number) => (i / (SAMPLES - 1)) * LOOP_SECONDS;

/** A light's middle at every sample. */
export function sampleCenters(light: LightSpec, width: number): { xs: number[]; ys: number[] } {
  const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const c = lightCenter(light, secondsAt(i), width);
    xs.push(c.x); ys.push(c.y);
  }
  return { xs, ys };
}

/** How bright (0–1) a gold edge at `point` (screen points, from the light layer's top-left) is at every sample. */
export function glintStrength(point: { x: number; y: number }, width: number): number[] {
  const reach = GLINT_REACH * (width / DESIGN_WIDTH);
  const lights = EDGE_LIGHTS.map((e) => ({ light: LIGHTS.find((l) => l.key === e.key)!, weight: e.weight }));
  return Array.from({ length: SAMPLES }, (_, i) => {
    let best = 0;
    for (const { light, weight } of lights) {
      const c = lightCenter(light, secondsAt(i), width);
      const near = Math.max(0, 1 - Math.hypot(c.x - point.x, c.y - point.y) / reach);
      best = Math.max(best, weight * near * near);
    }
    return Math.round(best * 1000) / 1000;
  });
}

/**
 * Where in the loop (0–1) the light is at `nowMs` (owner 2026-12-21: "don't restart it every time you switch"). Every
 * page reads it from the clock time, so Golf Trips, Tourneys and Leagues all show the light in the same spot, and coming
 * back to a tab picks up where the light would be now.
 */
export function loopPhase(nowMs: number): number {
  const loopMs = LOOP_SECONDS * 1000;
  return (((nowMs % loopMs) + loopMs) % loopMs) / loopMs;
}

/**
 * My Performance's edge glow (owner 2026-12-21, choice A): two small lights drifting side to side along the curved bottom
 * of My Performance, on the same loop. Designed on a 340pt-wide band; `share` = how far each side of the middle it
 * swings, as a share of the width.
 */
export type EdgeGlowSpec = { key: "gold" | "ivory"; opacity: number; w: number; h: number; share: number; period: number; phase: number };

export const EDGE_GLOWS: EdgeGlowSpec[] = [
  { key: "gold", opacity: 0.75, w: 150, h: 60, share: 130 / 340, period: 14, phase: 0 },
  { key: "ivory", opacity: 0.45, w: 130, h: 50, share: 130 / 340, period: 12, phase: 2.1 },
];

/** Where an edge light's middle is across a band `width` points wide, `seconds` into the loop. */
export function edgeGlowX(glow: EdgeGlowSpec, seconds: number, width: number): number {
  return width / 2 + glow.share * width * Math.sin((2 * Math.PI * seconds) / glow.period + glow.phase);
}

/** An edge light's middle at every sample (see sampleInput). */
export function sampleEdgeGlowXs(glow: EdgeGlowSpec, width: number): number[] {
  return Array.from({ length: SAMPLES }, (_, i) => edgeGlowX(glow, secondsAt(i), width));
}
