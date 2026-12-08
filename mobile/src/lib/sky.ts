import type { SunPosition } from "./sun.ts";

/**
 * What the living sky looks like for where the sun is (project_specs.md "Living sky + sun shadows on the Play box", Phase 2,
 * owner 2026-12-08). Pure: the sky draws from it and it's tested. Colors blend smoothly between key moments by the sun's
 * height: night → dusk → sunset → golden hour → day.
 */
export type SkyLook = {
  /** Sky colors, top → just above the horizon. The whole sky is drawn live (the photo's sky was cut out). */
  gradient: [string, string, string];
  /** Cloud colors: lit tops and shaded bellies (white by day, pink-orange at sunset, dim blue-grey at night). */
  clouds: { lit: string; shade: string; opacity: number };
  /** The glow low in the sky on the sun's side: right (east) mornings, left (west) evenings. */
  glow: { side: "left" | "right"; color: string; strength: number };
  /** Light on the fairway / palms / clubhouse: warm at golden hour, dark blue at night. */
  ground: { color: string; opacity: number };
  mountains: { color: string; opacity: number };
  stars: number;
  moon: number;
  /** The sun disc, when it's near the frame: x = 0..1 across the photo (just past an edge = peeking in), y = 0 top of the sky .. 1 the horizon. */
  sun: { x: number; y: number; opacity: number; color: string } | null;
  /** 0 day .. 1 night: the board's screen glows more as it gets dark. */
  night: number;
};

type Key = {
  e: number; grad: [string, string, string]; cloud: [string, string, number]; glowColor: string; glow: number;
  ground: [string, number]; mtn: [string, number]; stars: number; moon: number; night: number;
};

/** Key moments by the sun's height in degrees (below 0 = under the horizon). */
const KEYS: Key[] = [
  { e: -18, grad: ["#03060f", "#070d22", "#101a3c"], cloud: ["#2c3554", "#141a30", 0.55], glowColor: "#3a2a6a", glow: 0, ground: ["#050b1f", 0.62], mtn: ["#0a1230", 0.7], stars: 1, moon: 1, night: 1 },
  { e: -8, grad: ["#0b1233", "#22265a", "#4a3a7a"], cloud: ["#5a4f80", "#2a2a52", 0.7], glowColor: "#6a3f8a", glow: 0.25, ground: ["#0c1430", 0.5], mtn: ["#1a1d48", 0.6], stars: 0.6, moon: 0.8, night: 0.8 },
  { e: -3, grad: ["#26306a", "#7a4a7e", "#e0745a"], cloud: ["#c9789a", "#5a3f6e", 0.85], glowColor: "#ff6a3d", glow: 0.6, ground: ["#2a1830", 0.32], mtn: ["#40305a", 0.45], stars: 0.15, moon: 0.3, night: 0.5 },
  { e: 1, grad: ["#3a5aa0", "#e58a5a", "#ffc06a"], cloud: ["#ffb47e", "#9a5d72", 0.95], glowColor: "#ff8a3d", glow: 0.75, ground: ["#ff7a30", 0.16], mtn: ["#c06050", 0.25], stars: 0, moon: 0, night: 0.2 },
  { e: 8, grad: ["#4a7fd0", "#9fb8e0", "#ffd59a"], cloud: ["#fff0d8", "#cdb4a8", 1], glowColor: "#ffb347", glow: 0.35, ground: ["#ffb050", 0.1], mtn: ["#d0905a", 0.1], stars: 0, moon: 0, night: 0 },
  { e: 20, grad: ["#3d7fd9", "#7fb2ec", "#cfe4f7"], cloud: ["#ffffff", "#c8d5e6", 1], glowColor: "#ffd27a", glow: 0, ground: ["#ffffff", 0], mtn: ["#ffffff", 0], stars: 0, moon: 0, night: 0 },
];

/** How wide the photo sees, in degrees, looking north (for placing the sun near the frame). */
export const VIEW_DEGREES = 70;
/** The drawn sky spans east edge to west edge (owner 2026-12-08 "wide sky, keep north"); a sun just past an edge peeks in. */
const SKY_DEGREES = 180;
const PEEK = 115;

export function skyLook(sun: SunPosition): SkyLook {
  const e = Math.min(KEYS[KEYS.length - 1].e, Math.max(KEYS[0].e, sun.elevation));
  const upper = KEYS.findIndex(k => k.e >= e);
  const hi = KEYS[Math.max(upper, 0)];
  const lo = KEYS[Math.max(upper - 1, 0)];
  const t = hi.e === lo.e ? 0 : (e - lo.e) / (hi.e - lo.e);
  const n = (a: number, b: number) => a + (b - a) * t;
  const c = (a: string, b: string) => mixColor(a, b, t);
  // Relative to straight ahead (north): east is to the right.
  const ahead = ((sun.azimuth + 540) % 360) - 180;
  const x = 0.5 + ahead / SKY_DEGREES;
  // A summer sunrise / sunset sits just outside the frame: let it peek in at the edge (half a disc) when it's close.
  // Further round (winter, midday behind you) only the glow shows.
  const sunShows = sun.elevation > -3 && Math.abs(ahead) <= PEEK;
  const drawX = Math.min(1.04, Math.max(-0.04, x));
  return {
    gradient: [c(lo.grad[0], hi.grad[0]), c(lo.grad[1], hi.grad[1]), c(lo.grad[2], hi.grad[2])],
    clouds: { lit: c(lo.cloud[0], hi.cloud[0]), shade: c(lo.cloud[1], hi.cloud[1]), opacity: n(lo.cloud[2], hi.cloud[2]) },
    glow: { side: sun.azimuth < 180 ? "right" : "left", color: c(lo.glowColor, hi.glowColor), strength: n(lo.glow, hi.glow) },
    ground: { color: c(lo.ground[0], hi.ground[0]), opacity: n(lo.ground[1], hi.ground[1]) },
    mountains: { color: c(lo.mtn[0], hi.mtn[0]), opacity: n(lo.mtn[1], hi.mtn[1]) },
    stars: n(lo.stars, hi.stars),
    moon: n(lo.moon, hi.moon),
    sun: sunShows ? { x: drawX, y: Math.min(1.1, Math.max(0.1, 1 - sun.elevation / 25)), opacity: Math.min(1, (sun.elevation + 3) / 4), color: sun.elevation < 6 ? "#ffb257" : "#fff3c4" } : null,
    night: n(lo.night, hi.night),
  };
}

/** Blends two #rrggbb colors: t = 0 → a, 1 → b. */
export function mixColor(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) + ((((pb >> shift) & 255) - ((pa >> shift) & 255)) * t));
  return `#${[16, 8, 0].map(s => ch(s).toString(16).padStart(2, "0")).join("")}`;
}
